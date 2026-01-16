'use client';

import Link from 'next/link';
import { Calendar, MapPin, Link as LinkIcon, Settings } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getInitials, formatFullDate, formatNumber } from '@/lib/utils';
import type { UserProfile } from '@/lib/types';

interface ProfileHeaderProps {
  profile: UserProfile;
  isOwnProfile: boolean;
}

export function ProfileHeader({ profile, isOwnProfile }: ProfileHeaderProps) {
  const displayName = profile.fullName || profile.username;

  return (
    <div className="space-y-4">
      {/* Avatar and Edit Button */}
      <div className="flex items-start justify-between">
        <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
          <AvatarImage src={profile.avatarUrl ?? undefined} alt={displayName} />
          <AvatarFallback className="text-2xl bg-brand-primary/10 text-brand-primary">
            {getInitials(displayName)}
          </AvatarFallback>
        </Avatar>

        {isOwnProfile && (
          <Link href="/settings">
            <Button variant="outline" size="sm" className="gap-2">
              <Settings className="h-4 w-4" />
              Edit Profile
            </Button>
          </Link>
        )}
      </div>

      {/* Name and Username */}
      <div>
        <h1 className="text-2xl font-bold">{displayName}</h1>
        <p className="text-muted-foreground">@{profile.username}</p>
      </div>

      {/* Bio */}
      {profile.bio && (
        <p className="text-sm leading-relaxed">{profile.bio}</p>
      )}

      {/* Meta Info */}
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-1">
          <Calendar className="h-4 w-4" />
          <span>Joined {formatFullDate(profile.createdAt)}</span>
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-6 pt-2">
        <div>
          <span className="font-semibold">{formatNumber(profile.stats.postsCount)}</span>
          <span className="text-muted-foreground ml-1">Nuggets</span>
        </div>
        <div>
          <span className="font-semibold">{formatNumber(profile.stats.followersCount)}</span>
          <span className="text-muted-foreground ml-1">Followers</span>
        </div>
        <div>
          <span className="font-semibold">{formatNumber(profile.stats.followingCount)}</span>
          <span className="text-muted-foreground ml-1">Following</span>
        </div>
      </div>
    </div>
  );
}
