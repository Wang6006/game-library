"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCheck,
  Disc3,
  ExternalLink,
  Plus,
  RotateCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { listGames } from "@/lib/data";
import type { GameListItem } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

const STORAGE_KEY = "shared-game-library:wheel:selected-game-ids";
const CANVAS_SIZE = 720;

function normalizeDegrees(value: number) {
  return ((value % 360) + 360) % 360;
}

function randomIndex(max: number) {
  if (max <= 0) return 0;

  if (typeof window === "undefined" || !window.crypto?.getRandomValues) {
    return Math.floor(Math.random() * max);
  }

  const range = 0x1_0000_0000;
  const limit = Math.floor(range / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;

  do {
    window.crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);

  return value % max;
}

function truncateLabel(value: string, maxLength: number) {
  const trimmed = value.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
}

function readSavedSelection(games: GameListItem[]) {
  const allIds = games.map((game) => game.id);

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === null) return new Set(allIds);

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return new Set(allIds);

    const existingIds = new Set(allIds);
    return new Set(
      parsed.filter(
        (value): value is string =>
          typeof value === "string" && existingIds.has(value),
      ),
    );
  } catch {
    return new Set(allIds);
  }
}

// Christmas wheel colours: holly green, Santa red, gold, fir green, cranberry
const WHEEL_COLORS = ["#165b33", "#c8102e", "#b8860b", "#2e7d4f", "#8f1d2c", "#0f4c3a"];

function sliceColor(index: number, total: number) {
  let color = WHEEL_COLORS[index % WHEEL_COLORS.length];
  // Keep the last slice from matching the first when the wheel wraps around.
  if (total > 1 && index === total - 1 && color === WHEEL_COLORS[0]) {
    color = WHEEL_COLORS[1];
    if (WHEEL_COLORS[(index - 1) % WHEEL_COLORS.length] === color) color = WHEEL_COLORS[2];
  }
  return color;
}

function drawWheel(canvas: HTMLCanvasElement, games: GameListItem[]) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const size = CANVAS_SIZE;
  const center = size / 2;
  const radius = center - 12;

  context.clearRect(0, 0, size, size);

  if (games.length === 0) {
    context.beginPath();
    context.arc(center, center, radius, 0, Math.PI * 2);
    context.fillStyle = "#f3ece0";
    context.fill();
    context.strokeStyle = "#d9c9a8";
    context.lineWidth = 5;
    context.stroke();

    context.fillStyle = "#6b4a3a";
    context.font = "600 28px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("Choose at least two games", center, center);
    return;
  }

  const sliceAngle = (Math.PI * 2) / games.length;
  const labelLength =
    games.length <= 8
      ? 24
      : games.length <= 14
        ? 17
        : games.length <= 24
          ? 11
          : 7;
  const fontSize =
    games.length <= 8
      ? 20
      : games.length <= 14
        ? 16
        : games.length <= 24
          ? 12
          : 10;

  games.forEach((game, index) => {
    const start = -Math.PI / 2 - sliceAngle / 2 + index * sliceAngle;
    const end = start + sliceAngle;
    const color = sliceColor(index, games.length);

    context.beginPath();
    context.moveTo(center, center);
    context.arc(center, center, radius, start, end);
    context.closePath();
    context.fillStyle = color;
    context.fill();
    context.strokeStyle = "rgba(255, 248, 225, 0.9)";
    context.lineWidth = 3;
    context.stroke();
  });

  games.forEach((game, index) => {
    const start = -Math.PI / 2 - sliceAngle / 2 + index * sliceAngle;
    const end = start + sliceAngle;
    const middle = start + sliceAngle / 2;

    context.save();
    context.beginPath();
    context.moveTo(center, center);
    context.arc(center, center, radius - 3, start, end);
    context.closePath();
    context.clip();

    context.translate(center, center);
    context.rotate(middle);
    context.translate(radius * 0.64, 0);

    if (Math.cos(middle) < 0) {
      context.rotate(Math.PI);
    }

    context.fillStyle = "#ffffff";
    context.font = `700 ${fontSize}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.shadowColor = "rgba(0, 0, 0, 0.42)";
    context.shadowBlur = 3;
    context.fillText(
      truncateLabel(game.name, labelLength),
      0,
      0,
      radius * 0.56,
    );
    context.restore();
  });

  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.strokeStyle = "#b8860b";
  context.lineWidth = 8;
  context.stroke();
}

export default function GameWheelPage() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const spinTimerRef = React.useRef<number | null>(null);
  const storageWarningShownRef = React.useRef(false);
  const [games, setGames] = React.useState<GameListItem[]>([]);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [selectionReady, setSelectionReady] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [rotation, setRotation] = React.useState(0);
  const [spinDuration, setSpinDuration] = React.useState(5200);
  const [spinning, setSpinning] = React.useState(false);
  const [winner, setWinner] = React.useState<GameListItem | null>(null);
  const [winnerOpen, setWinnerOpen] = React.useState(false);

  React.useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    void (async () => {
      try {
        const loadedGames = (await listGames()).sort((a, b) =>
          a.name.localeCompare(b.name),
        );
        setGames(loadedGames);
        setSelectedIds(readSavedSelection(loadedGames));
        setSelectionReady(true);
      } catch (error) {
        const message = errorMessage(error);
        setLoadError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  React.useEffect(() => {
    if (!selectionReady) return;

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([...selectedIds]),
      );
    } catch {
      if (!storageWarningShownRef.current) {
        storageWarningShownRef.current = true;
        toast.error("This browser could not save the wheel selection.");
      }
    }
  }, [selectedIds, selectionReady]);

  const selectedGames = React.useMemo(
    () => games.filter((game) => selectedIds.has(game.id)),
    [games, selectedIds],
  );

  const filteredGames = React.useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return games;
    return games.filter((game) =>
      `${game.name} ${game.version}`.toLowerCase().includes(normalizedQuery),
    );
  }, [games, query]);

  React.useEffect(() => {
    if (canvasRef.current) drawWheel(canvasRef.current, selectedGames);
  }, [selectedGames]);

  function toggleGame(gameId: string, checked: boolean) {
    setRotation(0);
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(gameId);
      else next.delete(gameId);
      return next;
    });
  }

  function selectAll() {
    setRotation(0);
    setSelectedIds(new Set(games.map((game) => game.id)));
  }

  function clearAll() {
    setRotation(0);
    setSelectedIds(new Set());
  }

  function removeWinner() {
    if (!winner) return;
    toggleGame(winner.id, false);
    setWinnerOpen(false);
    toast.success(`${winner.name} was removed from this wheel.`);
  }

  function spin() {
    if (spinning) return;

    if (selectedGames.length < 2) {
      toast.error("Choose at least two games before spinning.");
      return;
    }

    const winnerIndex = randomIndex(selectedGames.length);
    const selectedWinner = selectedGames[winnerIndex];
    const segmentDegrees = 360 / selectedGames.length;
    const targetRotation = normalizeDegrees(-winnerIndex * segmentDegrees);
    const currentRotation = normalizeDegrees(rotation);
    const distanceToTarget = normalizeDegrees(targetRotation - currentRotation);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const duration = reducedMotion ? 900 : 5200;
    const fullTurns = reducedMotion ? 2 : 6 + randomIndex(3);
    const nextRotation = rotation + fullTurns * 360 + distanceToTarget;

    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
    }

    setWinnerOpen(false);
    setWinner(null);
    setSpinDuration(duration);
    setSpinning(true);
    setRotation(nextRotation);

    spinTimerRef.current = window.setTimeout(() => {
      setSpinning(false);
      setRotation(normalizeDegrees(nextRotation));
      setWinner(selectedWinner);
      setWinnerOpen(true);
      spinTimerRef.current = null;
    }, duration + 80);
  }

  function spinAgain() {
    setWinnerOpen(false);
    window.setTimeout(spin, 120);
  }

  if (loading) {
    return (
      <div>
        <PageHeading
          title="Game Wheel"
          description="Choose games and let the wheel decide what the group plays next."
        />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.65fr)]">
          <Skeleton className="aspect-square rounded-xl" />
          <Skeleton className="h-[42rem] rounded-xl" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div>
        <PageHeading
          title="Game Wheel"
          description="Choose games and let the wheel decide what the group plays next."
        />
        <EmptyState
          title="Could not load games"
          description={loadError}
          action={
            <Button type="button" onClick={() => window.location.reload()}>
              <RotateCw /> Try again
            </Button>
          }
        />
      </div>
    );
  }

  if (games.length === 0) {
    return (
      <div>
        <PageHeading
          title="Game Wheel"
          description="Choose games and let the wheel decide what the group plays next."
        />
        <EmptyState
          title="No games to put on the wheel"
          description="Add at least two games first. Only the game name is required."
          action={
            <Button asChild>
              <Link href="/games/new">
                <Plus /> Add a game
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeading
        title="Game Wheel"
        description="Choose at least two library games, spin the wheel, and let chance pick the next game. Your wheel selection is saved only in this browser."
        actions={
          <Button asChild variant="outline">
            <Link href="/games/new">
              <Plus /> Add game
            </Link>
          </Button>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.65fr)]">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Spin to choose</CardTitle>
            <CardDescription>
              Every selected game has an equal chance of winning.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="relative mx-auto aspect-square w-full max-w-[38rem] p-4">
              <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 drop-shadow-md">
                <div className="h-0 w-0 border-x-[19px] border-t-[38px] border-x-transparent border-t-[#c8102e] drop-shadow" />
              </div>

              <div className="relative h-full w-full overflow-hidden rounded-full border-8 border-[#165b33] bg-muted shadow-inner ring-4 ring-[#d4a72c]/70">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_SIZE}
                  height={CANVAS_SIZE}
                  className="h-full w-full rounded-full"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: spinning
                      ? `transform ${spinDuration}ms cubic-bezier(0.12, 0.72, 0.04, 1)`
                      : "none",
                  }}
                  role="img"
                  aria-label={`Spinning wheel with ${selectedGames.length} selected games`}
                />
              </div>

              <div className="pointer-events-none absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-8 border-[#f6e7b4] bg-[#c8102e] text-white shadow-lg sm:size-24">
                <Disc3 className={spinning ? "size-8 animate-spin" : "size-8"} />
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 text-center">
              <p className="text-sm text-muted-foreground">
                {selectedGames.length} of {games.length} games selected
              </p>
              <Button
                type="button"
                size="lg"
                className="min-w-48"
                disabled={spinning || selectedGames.length < 2}
                onClick={spin}
              >
                <RotateCw className={spinning ? "animate-spin" : ""} />
                {spinning ? "Spinning…" : "Spin the wheel"}
              </Button>
              {selectedGames.length < 2 ? (
                <p className="text-sm text-destructive">
                  Select at least two games to enable the wheel.
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Games on this wheel</CardTitle>
            <CardDescription>
              Check the games that should be included. This choice is saved in localStorage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search games…"
                className="pl-9 pr-9"
                disabled={spinning}
              />
              {query ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-1/2 -translate-y-1/2"
                  onClick={() => setQuery("")}
                  disabled={spinning}
                  aria-label="Clear search"
                >
                  <X />
                </Button>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={selectAll}
                disabled={spinning || selectedIds.size === games.length}
              >
                <CheckCheck /> Select all
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearAll}
                disabled={spinning || selectedIds.size === 0}
              >
                <Trash2 /> Clear all
              </Button>
            </div>

            <div className="max-h-[34rem] space-y-2 overflow-y-auto pr-1">
              {filteredGames.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  No games match this search.
                </div>
              ) : (
                filteredGames.map((game) => {
                  const checked = selectedIds.has(game.id);
                  const checkboxId = `wheel-game-${game.id}`;

                  return (
                    <div
                      key={game.id}
                      className="flex items-center gap-3 rounded-lg border bg-background p-3"
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={checked}
                        disabled={spinning}
                        onCheckedChange={(value) =>
                          toggleGame(game.id, value === true)
                        }
                      />

                      {game.cover_image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={game.cover_image_url}
                          alt=""
                          className="size-11 shrink-0 rounded-md border object-cover"
                        />
                      ) : (
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                          <Disc3 className="size-5" />
                        </div>
                      )}

                      <Label
                        htmlFor={checkboxId}
                        className="min-w-0 flex-1 cursor-pointer space-y-1"
                      >
                        <span className="block truncate font-medium">
                          {game.name}
                        </span>
                        <span className="block truncate text-xs font-normal text-muted-foreground">
                          {game.version
                            ? `Version ${game.version}`
                            : "Version not added yet"}
                        </span>
                      </Label>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={winnerOpen}
        onOpenChange={(open) => {
          if (!spinning) setWinnerOpen(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>The wheel chose a game</DialogTitle>
            <DialogDescription>
              The selected game remains on the wheel unless you remove it.
            </DialogDescription>
          </DialogHeader>

          {winner ? (
            <div className="space-y-4">
              <div className="aspect-video overflow-hidden rounded-lg border bg-muted">
                {winner.cover_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={winner.cover_image_url}
                    alt={`${winner.name} cover`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <Disc3 className="size-14" />
                  </div>
                )}
              </div>

              <div className="text-center">
                <p className="text-2xl font-bold tracking-tight">{winner.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {winner.version
                    ? `Version ${winner.version}`
                    : "Version not added yet"}
                </p>
              </div>
            </div>
          ) : null}

          <DialogFooter className="sm:flex-wrap">
            <Button type="button" variant="outline" onClick={removeWinner}>
              <Trash2 /> Remove from wheel
            </Button>
            {winner ? (
              <Button asChild variant="outline">
                <Link href={`/games/${winner.id}`}>
                  <ExternalLink /> View game
                </Link>
              </Button>
            ) : null}
            <Button type="button" onClick={spinAgain}>
              <RotateCw /> Spin again
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
