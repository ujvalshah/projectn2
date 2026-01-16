import { getUser } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getUserCollections } from '@/actions/collections';
import { getCurrentUserProfile } from '@/actions/users';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Lock, Globe, Eye } from 'lucide-react';
import { CreateCollectionDialog } from '@/components/collection/create-collection-dialog';

export const metadata = {
  title: 'My Collections',
};

export default async function CollectionsPage() {
  const user = await getUser();

  if (!user) {
    redirect('/login');
  }

  const profile = await getCurrentUserProfile();
  const collections = await getUserCollections(user.id);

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
        <div className="container max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/feed" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-brand-primary flex items-center justify-center">
                <span className="text-sm font-bold text-brand-primary-foreground">N</span>
              </div>
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="font-medium">My Collections</span>
          </div>
          <CreateCollectionDialog />
        </div>
      </header>

      {/* Content */}
      <main className="container max-w-4xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">My Collections</h1>
          <p className="text-muted-foreground">Organize your favorite nuggets into collections</p>
        </div>

        {collections.length === 0 ? (
          <div className="text-center py-12 border rounded-lg bg-muted/20">
            <p className="text-muted-foreground mb-4">You haven't created any collections yet</p>
            <CreateCollectionDialog
              trigger={
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Collection
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {collections.map((collection) => (
              <Link
                key={collection.id}
                href={`/collections/${profile?.username}/${collection.slug}`}
              >
                <Card className="h-full hover:shadow-md hover:border-brand-primary/30 transition-all cursor-pointer">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{collection.title}</CardTitle>
                      <Badge variant="outline" className="gap-1 text-xs">
                        {getVisibilityIcon(collection.visibility)}
                        {collection.visibility}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Preview Images */}
                    {collection.previewImages.length > 0 && (
                      <div className="grid grid-cols-4 gap-1 mb-3 rounded-md overflow-hidden">
                        {collection.previewImages.slice(0, 4).map((url, i) => (
                          <div
                            key={i}
                            className="aspect-square bg-muted"
                            style={{
                              backgroundImage: `url(${url})`,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                            }}
                          />
                        ))}
                        {Array.from({ length: Math.max(0, 4 - collection.previewImages.length) }).map(
                          (_, i) => (
                            <div key={`empty-${i}`} className="aspect-square bg-muted" />
                          )
                        )}
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {collection.itemCount} {collection.itemCount === 1 ? 'nugget' : 'nuggets'}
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
