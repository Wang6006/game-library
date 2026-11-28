"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { GameCard } from "@/components/game-card";
import { PageHeading } from "@/components/page-heading";
import { useSelectedFriend } from "@/components/selected-friend-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { deleteGame, listGames } from "@/lib/data";
import type { GameListItem } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

export default function HomePage() {
  const { selectedFriend } = useSelectedFriend();
  const [games, setGames] = React.useState<GameListItem[]>([]);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      setGames(await listGames());
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const filteredGames = React.useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return games;
    return games.filter((game) =>
      game.name.toLocaleLowerCase().includes(normalized),
    );
  }, [games, query]);

  async function handleDelete(game: GameListItem) {
    if (!selectedFriend) {
      toast.error("Select the current friend before deleting a game.");
      return;
    }

    setDeletingId(game.id);
    try {
      await deleteGame(game.id);
      setGames((current) => current.filter((item) => item.id !== game.id));
      toast.success(`${game.name} was deleted.`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <PageHeading
        title="Game library"
        description="Browse shared games, download groups, and played statuses for your group. Unwrap something fun to play this season."
        actions={
          <Button asChild>
            <Link href="/games/new"><Plus /> Add game</Link>
          </Button>
        }
      />

      <div className="relative mb-6 max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
          placeholder="Search games by name…"
          className="pl-9"
        />
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[28rem] rounded-xl" />
          ))}
        </div>
      ) : games.length === 0 ? (
        <EmptyState
          title="No presents under the tree yet"
          description="Add the first game, organize its downloads into sections, and mark who has played it."
          action={<Button asChild><Link href="/games/new"><Plus /> Add first game</Link></Button>}
        />
      ) : filteredGames.length === 0 ? (
        <EmptyState
          title="No matching games"
          description={`No game name contains “${query.trim()}”.`}
          action={<Button variant="outline" onClick={() => setQuery("")}>Clear search</Button>}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredGames.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              deleting={deletingId === game.id}
              onDelete={(item) => void handleDelete(item)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
