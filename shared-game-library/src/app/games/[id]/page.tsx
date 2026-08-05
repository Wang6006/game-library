"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Download, ExternalLink, HardDrive, Pencil, Save, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { PageHeading } from "@/components/page-heading";
import { PlayedStatusEditor } from "@/components/played-status-editor";
import { useSelectedFriend } from "@/components/selected-friend-provider";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { deleteGame, getGameDetails, updateGameRating } from "@/lib/data";
import type { GameDetails } from "@/lib/types";
import { errorMessage, formatDate } from "@/lib/utils";

export default function GameDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { selectedFriend } = useSelectedFriend();
  const [game, setGame] = React.useState<GameDetails | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [deleting, setDeleting] = React.useState(false);
  const [ratingDraft, setRatingDraft] = React.useState("");
  const [ratingSaving, setRatingSaving] = React.useState(false);

  React.useEffect(() => {
    void (async () => {
      try {
        const loadedGame = await getGameDetails(params.id);
        setGame(loadedGame);
        setRatingDraft(loadedGame?.rating ?? "");
      } catch (error) {
        toast.error(errorMessage(error));
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  async function handleDelete() {
    if (!selectedFriend || !game) {
      toast.error("Select the current friend before deleting a game.");
      return;
    }

    setDeleting(true);
    try {
      await deleteGame(game.id);
      toast.success(`${game.name} was deleted.`);
      router.push("/");
    } catch (error) {
      toast.error(errorMessage(error));
      setDeleting(false);
    }
  }

  async function handleRatingSave() {
    if (!selectedFriend || !game) {
      toast.error("Select the current friend before updating the rating.");
      return;
    }

    setRatingSaving(true);
    try {
      const updatedGame = await updateGameRating(game.id, ratingDraft, selectedFriend.username);
      setGame((current) => (current ? { ...current, ...updatedGame } : current));
      setRatingDraft(updatedGame.rating);
      toast.success("Community rating updated.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setRatingSaving(false);
    }
  }

  if (loading) return <Skeleton className="h-[42rem] rounded-xl" />;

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
      <PageHeading
        title={game.name}
        description={game.version ? `Version ${game.version}` : "Game details"}
        actions={
          <>
            <Button asChild variant="outline"><Link href={`/games/${game.id}/edit`}><Pencil /> Edit</Link></Button>
            <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="destructive" disabled={deleting}><Trash2 /> Delete</Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {game.name}?</AlertDialogTitle>
                  <AlertDialogDescription>This action permanently deletes all nested download sections, links, and played statuses.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => void handleDelete()}>Delete game</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[21rem_1fr]">
        <div className="space-y-6">
          <Card className="overflow-hidden py-0">
            <div className="aspect-[3/4] bg-muted">
              {game.cover_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={game.cover_image_url} alt={`${game.name} cover`} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No cover image</div>
              )}
            </div>
            <CardContent className="space-y-3 py-5">
              <div className="flex flex-wrap gap-2">
                {game.version ? <Badge>Version {game.version}</Badge> : null}
                <Badge variant="outline"><Download /> {game.sections.length} sections</Badge>
              </div>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p>Created {formatDate(game.created_at)}{game.created_by ? ` by ${game.created_by}` : ""}</p>
                <p>Updated {formatDate(game.updated_at)}{game.updated_by ? ` by ${game.updated_by}` : ""}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Description</CardTitle></CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap leading-7 text-muted-foreground">{game.description || "No description provided."}</p>
            </CardContent>
          </Card>


          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Star className="size-5" /> Community rating</CardTitle>
              <p className="text-sm text-muted-foreground">This is one shared text box. Any friend using the site can update it.</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                value={ratingDraft}
                onChange={(event) => setRatingDraft(event.target.value)}
                className="min-h-28"
                maxLength={5000}
                placeholder="9/10 — Great combat and exploration."
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  {selectedFriend ? `Saving as ${selectedFriend.username}` : "Select the current friend to save changes."}
                </p>
                <Button type="button" onClick={() => void handleRatingSave()} disabled={!selectedFriend || ratingSaving || ratingDraft.trim() === game.rating}>
                  <Save /> {ratingSaving ? "Saving…" : "Save rating"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Downloads</CardTitle>
              <p className="text-sm text-muted-foreground">Links open in a new browser tab.</p>
            </CardHeader>
            <CardContent>
              {game.sections.length === 0 ? (
                <p className="text-sm text-muted-foreground">No download sections have been added.</p>
              ) : (
                <Accordion type="multiple" defaultValue={game.sections.map((section) => section.id)}>
                  {game.sections.map((section) => (
                    <AccordionItem key={section.id} value={section.id}>
                      <AccordionTrigger>
                        <span className="flex flex-wrap items-center gap-2">
                          <span>{section.name}</span>
                          {section.version ? <Badge variant="secondary">v{section.version}</Badge> : null}
                          {section.size_gb !== null ? <Badge variant="secondary"><HardDrive /> {section.size_gb.toLocaleString()} GB</Badge> : null}
                          <Badge variant="outline">{section.links.length} links</Badge>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="space-y-4">
                        {section.description ? <p className="whitespace-pre-wrap text-muted-foreground">{section.description}</p> : null}
                        {section.notes ? (
                          <div className="rounded-lg bg-muted p-3">
                            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</p>
                            <p className="whitespace-pre-wrap">{section.notes}</p>
                          </div>
                        ) : null}
                        {(section.description || section.notes) && section.links.length > 0 ? <Separator /> : null}
                        <div className="grid gap-2 sm:grid-cols-2">
                          {section.links.map((link) => (
                            <Button key={link.id} asChild variant="outline" className="h-auto justify-between py-3 text-left">
                              <a href={link.url} target="_blank" rel="noreferrer noopener">
                                <span className="truncate">{link.label}</span>
                                <ExternalLink className="shrink-0" />
                              </a>
                            </Button>
                          ))}
                        </div>
                        {section.links.length === 0 ? <p className="text-sm text-muted-foreground">No links in this section.</p> : null}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Played by</CardTitle>
              <p className="text-sm text-muted-foreground">Only active friends appear here. Select the current friend before changing a checkbox.</p>
            </CardHeader>
            <CardContent>
              <PlayedStatusEditor gameId={game.id} friends={game.activeFriends} plays={game.plays} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
