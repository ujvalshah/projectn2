'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { createCollection } from '@/actions/collections';
import { toast } from 'sonner';

interface CreateCollectionDialogProps {
  trigger?: React.ReactNode;
}

type Visibility = 'public' | 'unlisted' | 'private';

export function CreateCollectionDialog({ trigger }: CreateCollectionDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('public');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error('Collection title is required');
      return;
    }

    setIsLoading(true);

    try {
      const result = await createCollection({
        title: title.trim(),
        visibility,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success('Collection created!');
      setOpen(false);
      setTitle('');
      setVisibility('public');
      router.refresh();
    } catch (error) {
      toast.error('Failed to create collection');
    } finally {
      setIsLoading(false);
    }
  };

  const visibilityOptions: { value: Visibility; label: string; description: string }[] = [
    { value: 'public', label: 'Public', description: 'Anyone can see this collection' },
    { value: 'unlisted', label: 'Unlisted', description: 'Only people with the link can see' },
    { value: 'private', label: 'Private', description: 'Only you can see this collection' },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            New Collection
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Collection</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My Favorite Nuggets"
              maxLength={100}
              disabled={isLoading}
            />
          </div>

          {/* Visibility */}
          <div className="space-y-2">
            <Label>Visibility</Label>
            <div className="flex flex-wrap gap-2">
              {visibilityOptions.map((option) => (
                <Badge
                  key={option.value}
                  variant={visibility === option.value ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => setVisibility(option.value)}
                >
                  {option.label}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {visibilityOptions.find((o) => o.value === visibility)?.description}
            </p>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || !title.trim()}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
