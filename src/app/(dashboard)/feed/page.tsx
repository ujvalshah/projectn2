import { getUser } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { FeedContainer } from '@/components/feed';
import { CreatePostDialog } from '@/components/post';
import { getCurrentUserProfile } from '@/actions/users';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getInitials } from '@/lib/utils';
import { Users, Library, Search } from 'lucide-react';

export default async function FeedPage() {
  const user = await getUser();

  if (!user) {
    redirect('/login');
  }

  const profile = await getCurrentUserProfile();
  const displayName = profile?.fullName || profile?.username || user.email;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/feed" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-brand-primary flex items-center justify-center">
              <span className="text-sm font-bold text-brand-primary-foreground">N</span>
            </div>
            <span className="font-semibold text-lg">Nuggets</span>
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              href="/search"
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
            </Link>
            <Link
              href="/communities"
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Communities</span>
            </Link>
            <Link
              href="/collections"
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <Library className="h-4 w-4" />
              <span className="hidden sm:inline">Collections</span>
            </Link>
            <CreatePostDialog />
            {profile && (
              <Link
                href={`/profile/${profile.username}`}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={profile.avatarUrl ?? undefined} alt={displayName ?? ''} />
                  <AvatarFallback className="text-xs bg-brand-primary/10 text-brand-primary">
                    {getInitials(displayName)}
                  </AvatarFallback>
                </Avatar>
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container max-w-6xl mx-auto px-4 py-6">
        <FeedContainer />
      </main>
    </div>
  );
}
