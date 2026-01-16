import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getCollectionBySlug } from '@/actions/collections';
import { Badge } from '@/components/ui/badge';
import { Lock, Globe, Eye } from 'lucide-react';
import { CollectionPosts } from './collection-posts';

interface CollectionPageProps {
  params: Promise<{ username: string; slug: string }>;
}

export default async function CollectionPage({ params }: CollectionPageProps) {
  const { username, slug } = await params;
  const collection = await getCollectionBySlug(username, slug);

  if (!collection) {
    notFound();
  }

  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case 'private':
        return <Lock className="h-3 w-3" />;
      case 'unlisted':
        return <Eye className="h-3 w-3" />;
      default:
        return <Globe className="h-3 w-3" />;
    }
  };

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
          <Link href={`/profile/${username}`} className="text-muted-foreground hover:text-foreground">
            {username}
          </Link>
          <span className="text-muted-foreground">/</span>
          <Link href="/collections" className="text-muted-foreground hover:text-foreground">
            Collections
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="container max-w-4xl mx-auto px-4 py-6">
        {/* Collection Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-2">
            <h1 className="text-2xl font-bold">{collection.title}</h1>
            <Badge variant="outline" className="gap-1">
              {getVisibilityIcon(collection.visibility)}
              {collection.visibility}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            {collection.itemCount} {collection.itemCount === 1 ? 'nugget' : 'nuggets'} by{' '}
            <Link href={`/profile/${username}`} className="text-brand-primary hover:underline">
              @{username}
            </Link>
          </p>
        </div>

        {/* Posts */}
        <CollectionPosts collectionId={collection.id} />
      </main>
    </div>
  );
}

export async function generateMetadata({ params }: CollectionPageProps) {
  const { username, slug } = await params;
  const collection = await getCollectionBySlug(username, slug);

  if (!collection) {
    return { title: 'Collection Not Found' };
  }

  return {
    title: `${collection.title} - @${username}'s Collection`,
    description: `A collection of ${collection.itemCount} nuggets curated by @${username}`,
  };
}
