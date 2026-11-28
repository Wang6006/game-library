"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Gift, Pencil, Trash2, Users } from "lucide-react";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { GameListItem } from "@/lib/types";
import { shortDescription } from "@/lib/utils";

export function GameCard({ game, deleting, onDelete }: { game: GameListItem; deleting: boolean; onDelete: (game: GameListItem) => void }) {
  const router = useRouter();

  function openGame() {
    router.push(`/games/${game.id}`);
  }

  return (
    <Card
      role="link"
      tabIndex={0}
      className="cursor-pointer gap-6 overflow-hidden border-primary/15 py-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-gold hover:shadow-lg hover:shadow-berry/10"
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (!target.closest("a, button, [role='button']")) openGame();
      }}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          openGame();
        }
      }}
    >
      <div aria-hidden="true" className="candy-stripe -mb-6 h-1.5 shrink-0" />
      <div className="aspect-[16/9] overflow-hidden bg-muted">
        {game.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={game.cover_image_url} alt={`${game.name} cover`} className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-accent via-secondary to-muted text-muted-foreground">
            <Gift className="size-8 text-berry/70" />
            <span className="text-sm font-medium">No cover image</span>
          </div>
        )}
      </div>

      <CardHeader className="pt-5">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-2xl leading-tight text-primary">{game.name}</CardTitle>
          {game.version ? <Badge variant="secondary" className="gold-shimmer border-gold/50 text-secondary-foreground">v{game.version}</Badge> : null}
        </div>
        <p className="min-h-10 text-sm leading-6 text-muted-foreground">
          {game.description ? shortDescription(game.description) : "No description provided."}
        </p>
      </CardHeader>

      <CardContent className="flex flex-wrap gap-2 pb-5">
        <Badge variant="outline"><Download /> {game.sectionCount} sections</Badge>
        <Badge variant="outline"><Users /> {game.playedCount} played</Badge>
      </CardContent>

      <CardFooter className="grid grid-cols-2 gap-2 border-t bg-muted/25 py-4">
        <Button asChild size="sm" variant="outline">
          <Link href={`/games/${game.id}/edit`} onClick={(event) => event.stopPropagation()}>
            <Pencil /> Edit
          </Link>
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="destructive" disabled={deleting} onClick={(event) => event.stopPropagation()}>
              <Trash2 /> {deleting ? "Deleting..." : "Delete"}
            </Button>
          </AlertDialogTrigger>

          <AlertDialogContent onClick={(event) => event.stopPropagation()}>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {game.name}?</AlertDialogTitle>
              <AlertDialogDescription>This permanently deletes the game, all download sections and links, and all played statuses.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => onDelete(game)}>
                Delete game
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardFooter>
    </Card>
  );
}