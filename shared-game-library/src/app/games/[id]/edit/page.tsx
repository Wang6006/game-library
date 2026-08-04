"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { GameForm } from "@/components/game-form";
import { PageHeading } from "@/components/page-heading";
import { useSelectedFriend } from "@/components/selected-friend-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { gameDetailsToFormValues, getGameDetails, updateGame } from "@/lib/data";
import type { GameDetails, GameFormValues } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

export default function EditGamePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { selectedFriend, isReady } = useSelectedFriend();
  const [game, setGame] = React.useState<GameDetails | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    void (async () => {
      try {
        setGame(await getGameDetails(params.id));
      } catch (error) {
        toast.error(errorMessage(error));
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  async function submit(values: GameFormValues) {
    if (!selectedFriend || !game) {
      toast.error("Select the current friend before editing a game.");
      return;
    }

    try {
      await updateGame(game.id, values, selectedFriend.username);
      toast.success("Game updated.");
      router.push(`/games/${game.id}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  if (loading) return <Skeleton className="h-[48rem] rounded-xl" />;

  if (!game) {
    return (
      <EmptyState
        title="Game not found"
        description="This game may have been deleted."
        action={<Button asChild><Link href="/">Back to games</Link></Button>}
      />
    );
  }

  return (
    <div>
      <PageHeading title={`Edit ${game.name}`} description="Update game details, replace download groups, and change played statuses." />

      {isReady && !selectedFriend ? (
        <Card className="mb-6 border-primary/25 bg-primary/5">
          <CardContent className="flex flex-col gap-3 pt-0 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">Select the current friend so their username can be stored in <code>updated_by</code>.</p>
            <Button asChild><Link href="/select-friend">Select friend</Link></Button>
          </CardContent>
        </Card>
      ) : null}

      <GameForm
        friends={game.activeFriends}
        initialValues={gameDetailsToFormValues(game)}
        submitLabel="Save changes"
        disabled={!selectedFriend}
        onSubmit={submit}
      />
    </div>
  );
}
