"use client";

import * as React from "react";
import { Pencil, Plus, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";

import { PageHeading } from "@/components/page-heading";
import { useSelectedFriend } from "@/components/selected-friend-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { addFriend, listFriends, updateFriend } from "@/lib/data";
import type { Friend } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { friendSchema } from "@/lib/validation";

export default function FriendsPage() {
  const { selectedFriend, refreshSelection } = useSelectedFriend();
  const [friends, setFriends] = React.useState<Friend[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [adding, setAdding] = React.useState(false);
  const [username, setUsername] = React.useState("");
  const [editing, setEditing] = React.useState<Friend | null>(null);
  const [editUsername, setEditUsername] = React.useState("");
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [changingId, setChangingId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      setFriends(await listFriends());
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    const parsed = friendSchema.safeParse({ username });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid username.");
      return;
    }

    setAdding(true);
    try {
      const friend = await addFriend(parsed.data.username);
      setFriends((current) => [...current, friend].sort((a, b) => a.username.localeCompare(b.username)));
      setUsername("");
      toast.success(`${friend.username} was added.`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setAdding(false);
    }
  }

  function openEdit(friend: Friend) {
    setEditing(friend);
    setEditUsername(friend.username);
  }

  async function handleEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const parsed = friendSchema.safeParse({ username: editUsername });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid username.");
      return;
    }

    setSavingEdit(true);
    try {
      const updated = await updateFriend(editing.id, { username: parsed.data.username });
      setFriends((current) => current.map((friend) => friend.id === updated.id ? updated : friend).sort((a, b) => a.username.localeCompare(b.username)));
      setEditing(null);
      await refreshSelection();
      toast.success("Username updated.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSavingEdit(false);
    }
  }

  async function toggleStatus(friend: Friend) {
    const nextStatus = friend.status === "active" ? "inactive" : "active";
    setChangingId(friend.id);
    try {
      const updated = await updateFriend(friend.id, { status: nextStatus });
      setFriends((current) => current.map((item) => item.id === updated.id ? updated : item));
      await refreshSelection();
      toast.success(`${updated.username} is now ${updated.status}.`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setChangingId(null);
    }
  }

  return (
    <div>
      <PageHeading title="Friends" description="Add friends, rename them, and control who appears in the current-friend selector and played checklists." />

      <Card className="mb-6">
        <CardHeader><CardTitle>Add friend</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="new-username">Username</Label>
              <Input id="new-username" value={username} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setUsername(event.target.value)} placeholder="Minh" />
            </div>
            <Button type="submit" disabled={adding}><Plus /> {adding ? "Adding…" : "Add friend"}</Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-20 rounded-xl" />)}</div>
      ) : friends.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">No friends have been added.</div>
      ) : (
        <div className="space-y-3">
          {friends.map((friend) => (
            <Card key={friend.id} className="py-4">
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-secondary font-semibold">{friend.username.slice(0, 1).toUpperCase()}</div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{friend.username}</p>
                      <Badge variant={friend.status === "active" ? "default" : "secondary"}>{friend.status}</Badge>
                      {selectedFriend?.id === friend.id ? <Badge variant="outline">currently selected</Badge> : null}
                    </div>
                    <p className="text-xs text-muted-foreground">Only active friends appear in selectors.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => openEdit(friend)}><Pencil /> Rename</Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={friend.status === "active" ? "secondary" : "default"}
                    disabled={changingId === friend.id}
                    onClick={() => void toggleStatus(friend)}
                  >
                    {friend.status === "active" ? <UserX /> : <UserCheck />}
                    {friend.status === "active" ? "Set inactive" : "Set active"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open: boolean) => !open && setEditing(null)}>
        <DialogContent>
          <form onSubmit={handleEdit}>
            <DialogHeader>
              <DialogTitle>Edit username</DialogTitle>
              <DialogDescription>Renaming a friend also updates the username saved in this browser when that friend is selected.</DialogDescription>
            </DialogHeader>
            <div className="my-5 space-y-2">
              <Label htmlFor="edit-username">Username</Label>
              <Input id="edit-username" value={editUsername} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setEditUsername(event.target.value)} autoFocus />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" disabled={savingEdit}>{savingEdit ? "Saving…" : "Save username"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
