"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { GameForm } from "@/components/game-form";
import { PageHeading } from "@/components/page-heading";
import { useSelectedFriend } from "@/components/selected-friend-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { createGame, listFriends } from "@/lib/data";
import type { Friend, GameFormValues } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

export default function AddGamePage() {
  const router = useRouter();
  const { selectedFriend, isReady } = useSelectedFriend();
  const [friends, setFriends] = React.useState<Friend[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    void (async () => {
      try {
        setFriends(await listFriends("active"));
      } catch (error) {
        toast.error(errorMessage(error));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function submit(values: GameFormValues) {
    if (!selectedFriend) {
      toast.error("Select the current friend before adding a game.");
      return;
    }

    try {
      const id = await createGame(values, selectedFriend.username);
      toast.success("Game added.");
      router.push(`/games/${id}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <div>
      <PageHeading title="Add game" description="Add a game now with only its name, then fill in version, cover, downloads, and played statuses whenever you are ready." />

      {isReady && !selectedFriend ? (
        <Card className="mb-6 border-primary/25 bg-primary/5">
          <CardContent className="flex flex-col gap-3 pt-0 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">Select the friend currently using the app. Their username will be saved in <code>created_by</code> and <code>updated_by</code>.</p>
            <Button asChild><Link href="/select-friend">Select friend</Link></Button>
          </CardContent>
        </Card>
      ) : null}

      {loading ? (
        <Skeleton className="h-[42rem] rounded-xl" />
      ) : (
        <GameForm
          friends={friends}
          submitLabel="Add game"
          disabled={!selectedFriend}
          onSubmit={submit}
        />
      )}
    </div>
  );
}
