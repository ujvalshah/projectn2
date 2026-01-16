import { getUser } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCommunities } from '@/actions/communities';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatNumber } from '@/lib/utils';

export const metadata = {
  title: 'Communities',
};

export default async function CommunitiesPage() {
  const user = await getUser();

  if (!user) {
    redirect('/login');
  }

  const communities = await getCommunities();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container max-w-4xl mx-auto px-4 h-14 flex items-center">
          <Link href="/feed" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-brand-primary flex items-center justify-center">
              <span className="text-sm font-bold text-brand-primary-foreground">N</span>
            </div>
            <span className="font-semibold text-lg">Nuggets</span>
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="container max-w-4xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Communities</h1>
          <p className="text-muted-foreground">
            Browse curated collections of nuggets by topic
          </p>
        </div>

        {communities.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">
            No communities yet
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {communities.map((community) => (
              <Link key={community.id} href={`/communities/${community.slug}`}>
                <Card className="h-full hover:shadow-md hover:border-brand-primary/30 transition-all cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{community.name}</CardTitle>
                      {community.isModerated && (
                        <Badge variant="outline" className="text-xs">
                          Moderated
                        </Badge>
                      )}
                    </div>
                    {community.description && (
                      <CardDescription className="line-clamp-2">
                        {community.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {formatNumber(community.postsCount)} nuggets
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
