import { notFound } from 'next/navigation';
import { getUserProfile } from '@/actions/users';
import { getUser } from '@/lib/supabase/server';
import { ProfileHeader } from './profile-header';
import { ProfilePosts } from './profile-posts';

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  const [profile, currentUser] = await Promise.all([
    getUserProfile(username),
    getUser(),
  ]);

  if (!profile) {
    notFound();
  }

  const isOwnProfile = currentUser?.id === profile.id;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container max-w-4xl mx-auto px-4 h-14 flex items-center">
          <a href="/feed" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-brand-primary flex items-center justify-center">
              <span className="text-sm font-bold text-brand-primary-foreground">N</span>
            </div>
            <span className="font-semibold text-lg">Nuggets</span>
          </a>
        </div>
      </header>

      {/* Profile Content */}
      <main className="container max-w-4xl mx-auto px-4 py-6">
        <ProfileHeader profile={profile} isOwnProfile={isOwnProfile} />
        <div className="mt-8">
          <h2 className="text-lg font-semibold mb-4">Nuggets</h2>
          <ProfilePosts userId={profile.id} />
        </div>
      </main>
    </div>
  );
}

export async function generateMetadata({ params }: ProfilePageProps) {
  const { username } = await params;
  const profile = await getUserProfile(username);

  if (!profile) {
    return { title: 'User Not Found' };
  }

  return {
    title: profile.fullName || `@${profile.username}`,
    description: profile.bio || `Check out ${profile.fullName || profile.username}'s nuggets`,
  };
}
