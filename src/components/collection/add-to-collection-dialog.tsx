'use client';

import { useState, useEffect } from 'react';
import { FolderPlus, Loader2, Check, Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getCurrentUserCollections, addToCollection, createCollection } from '@/actions/collections';
import { toast } from 'sonner';

interface AddToCollectionDialogProps {
  postId: string;
  trigger?: React.ReactNode;
}

type Collection = {
  id: string;
  title: string;
  slug: string;
};

export function AddToCollectionDialog({ postId, trigger }: AddToCollectionDialogProps) {
  const [open, setOpen] = useState(false);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (open) {
      loadCollections();
    }
  }, [open]);

  const loadCollections = async () => {
    setIsLoading(true);
    try {
      const data = await getCurrentUserCollections();
      setCollections(data);
    } catch (error) {
      console.error('Failed to load collections:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddToCollection = async (collectionId: string) => {
    setAddingTo(collectionId);
    try {
      const result = await addToCollection(collectionId, postId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success('Added to collection!');
      setOpen(false);
    } catch (error) {
      toast.error('Failed to add to collection');
    } finally {
      setAddingTo(null);
    }
  };

  const handleCreateAndAdd = async () => {
    if (!newTitle.trim()) {
      toast.error('Collection title is required');
      return;
    }

    setIsCreating(true);
    try {
      const result = await createCollection({ title: newTitle.trim() });
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      // Add post to the new collection
      const addResult = await addToCollection(result.data!.collectionId, postId);
      if (!addResult.success) {
        toast.error(addResult.error);
        return;
      }

      toast.success('Created collection and added nugget!');
      setOpen(false);
      setNewTitle('');
      setShowCreate(false);
    } catch (error) {
      toast.error('Failed to create collection');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <FolderPlus className="h-4 w-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Add to Collection</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {collections.length > 0 && (
              <ScrollArea className="max-h-[200px]">
                <div className="space-y-1">
                  {collections.map((collection) => (
                    <button
                      key={collection.id}
                      onClick={() => handleAddToCollection(collection.id)}
                      disabled={addingTo !== null}
                      className="w-full flex items-center justify-between p-3 rounded-md hover:bg-muted transition-colors text-left disabled:opacity-50"
                    >
                      <span className="font-medium">{collection.title}</span>
                      {addingTo === collection.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4 opacity-0 group-hover:opacity-100" />
                      )}
                    </button>
                  ))}
                </div>
              </ScrollArea>
            )}

            {/* Create New */}
            {showCreate ? (
              <div className="space-y-2 pt-2 border-t">
                <Input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="New collection name"
                  disabled={isCreating}
                />
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowCreate(false);
                      setNewTitle('');
                    }}
                    disabled={isCreating}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleCreateAndAdd}
                    disabled={isCreating || !newTitle.trim()}
                    className="flex-1"
                  >
                    {isCreating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Create & Add'
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                className="w-full gap-2"
                onClick={() => setShowCreate(true)}
              >
                <Plus className="h-4 w-4" />
                Create New Collection
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
