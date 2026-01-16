import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getCommunityBySlug } from '@/actions/communities';
import { Badge } from '@/components/ui/badge';
import { formatNumber } from '@/lib/utils';
import { CommunityPosts } from './community-posts';

interface CommunityPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CommunityPage({ params }: CommunityPageProps) {
  const { slug } = await params;
  const community = await getCommunityBySlug(slug);

  if (!community) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container max-w-4xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link href="/feed" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-brand-primary flex items-center justify-center">
              <span className="text-sm font-bold text-brand-primary-foreground">N</span>
            </div>
          </Link>
          <span className="text-muted-foreground">/</span>
          <Link href="/communities" className="text-muted-foreground hover:text-foreground">
            Communities
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="container max-w-4xl mx-auto px-4 py-6">
        {/* Community Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-2">
            <h1 className="text-2xl font-bold">{community.name}</h1>
            {community.isModerated && (
              <Badge variant="outline">Moderated</Badge>
            )}
          </div>
          {community.description && (
            <p className="text-muted-foreground mb-4">{community.description}</p>
          )}
          <p className="text-sm text-muted-foreground">
            {formatNumber(community.postsCount)} nuggets
          </p>
        </div>

        {/* Posts */}
        <CommunityPosts communityId={community.id} />
      </main>
    </div>
  );
}

export async function generateMetadata({ params }: CommunityPageProps) {
  const { slug } = await params;
  const community = await getCommunityBySlug(slug);

  if (!community) {
    return { title: 'Community Not Found' };
  }

  return {
    title: community.name,
    description: community.description || `Explore nuggets in the ${community.name} community`,
  };
}
