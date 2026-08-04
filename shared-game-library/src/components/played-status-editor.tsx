"use client";

import * as React from "react";
import { toast } from "sonner";

import { Checkbox } from "@/components/ui/checkbox";
import { useSelectedFriend } from "@/components/selected-friend-provider";
import { setPlayedStatus } from "@/lib/data";
import type { Friend, GamePlay } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

export function PlayedStatusEditor({
  gameId,
  friends,
  plays,
}: {
  gameId: string;
  friends: Friend[];
  plays: GamePlay[];
}) {
  const { selectedFriend } = useSelectedFriend();
  const [status, setStatus] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(plays.map((play) => [play.friend_id, play.played])),
  );
  const [saving, setSaving] = React.useState<string | null>(null);

  async function toggle(friend: Friend, played: boolean) {
    if (!selectedFriend) {
      toast.error("Select the current friend before changing played statuses.");
      return;
    }

    const previous = Boolean(status[friend.id]);
    setStatus((current) => ({ ...current, [friend.id]: played }));
    setSaving(friend.id);
    try {
      await setPlayedStatus(gameId, friend.id, played);
      toast.success(`${friend.username} marked ${played ? "played" : "not played"}.`);
    } catch (error) {
      setStatus((current) => ({ ...current, [friend.id]: previous }));
      toast.error(errorMessage(error));
    } finally {
      setSaving(null);
    }
  }

  if (friends.length === 0) {
    return <p className="text-sm text-muted-foreground">No active friends are available.</p>;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {friends.map((friend) => (
        <label key={friend.id} className="flex items-center gap-3 rounded-lg border bg-background p-3 text-sm font-medium">
          <Checkbox
            checked={Boolean(status[friend.id])}
            disabled={saving === friend.id}
            onCheckedChange={(checked: boolean | "indeterminate") => void toggle(friend, checked === true)}
          />
          <span>{friend.username}</span>
        </label>
      ))}
    </div>
  );
}
