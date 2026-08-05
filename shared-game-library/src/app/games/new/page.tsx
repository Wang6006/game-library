"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FilePenLine, ListPlus, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { GameForm } from "@/components/game-form";
import { PageHeading } from "@/components/page-heading";
import { useSelectedFriend } from "@/components/selected-friend-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { createGame, createQuickGames, listFriends } from "@/lib/data";
import type { Friend, GameFormValues, QuickGameDraft } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

type AddMode = "quick" | "detailed";
type QuickRow = QuickGameDraft & { id: string };

function newQuickRow(id: string): QuickRow {
  return { id, name: "", version: "" };
}

export default function AddGamePage() {
  const router = useRouter();
  const { selectedFriend, isReady } = useSelectedFriend();
  const [friends, setFriends] = React.useState<Friend[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [mode, setMode] = React.useState<AddMode>("quick");
  const [rows, setRows] = React.useState<QuickRow[]>([newQuickRow("row-1")]);
  const [quickSaving, setQuickSaving] = React.useState(false);
  const nextRowNumber = React.useRef(2);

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

  function addRow() {
    const id = `row-${nextRowNumber.current}`;
    nextRowNumber.current += 1;
    setRows((current) => [...current, newQuickRow(id)]);
  }

  function updateRow(id: string, field: "name" | "version", value: string) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  }

  function removeRow(id: string) {
    setRows((current) => {
      const next = current.filter((row) => row.id !== id);
      return next.length > 0 ? next : [newQuickRow(`row-${nextRowNumber.current++}`)];
    });
  }

  async function submitDetailed(values: GameFormValues) {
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

  async function submitQuickGames() {
    if (!selectedFriend) {
      toast.error("Select the current friend before adding games.");
      return;
    }

    const incompleteRow = rows.find((row) => !row.name.trim() && row.version.trim());
    if (incompleteRow) {
      toast.error("Every row with a version also needs a game name.");
      return;
    }

    const drafts = rows
      .filter((row) => row.name.trim() || row.version.trim())
      .map(({ name, version }) => ({ name, version }));

    if (drafts.length === 0) {
      toast.error("Enter at least one game name.");
      return;
    }

    setQuickSaving(true);
    try {
      const result = await createQuickGames(drafts, selectedFriend.username);

      if (result.created.length > 0) {
        toast.success(`${result.created.length} game${result.created.length === 1 ? "" : "s"} added.`);
      }

      if (result.skipped.length > 0) {
        const names = result.skipped.map((item) => item.name).join(", ");
        toast.warning(`${result.skipped.length} skipped because the name was duplicated or already existed: ${names}`);
      }

      if (result.created.length > 0) router.push("/");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setQuickSaving(false);
    }
  }

  return (
    <div>
      <PageHeading
        title="Add games"
        description="Quickly create several games with a name and optional version, or open the detailed form for one complete entry."
      />

      {isReady && !selectedFriend ? (
        <Card className="mb-6 border-primary/25 bg-primary/5">
          <CardContent className="flex flex-col gap-3 pt-0 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">Select the friend currently using the app. Their username will be saved in <code>created_by</code> and <code>updated_by</code>.</p>
            <Button asChild><Link href="/select-friend">Select friend</Link></Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="mb-6 flex flex-wrap gap-2">
        <Button type="button" variant={mode === "quick" ? "default" : "outline"} onClick={() => setMode("quick")}>
          <ListPlus /> Quick add table
        </Button>
        <Button type="button" variant={mode === "detailed" ? "default" : "outline"} onClick={() => setMode("detailed")}>
          <FilePenLine /> Detailed game form
        </Button>
      </div>

      {mode === "quick" ? (
        <Card>
          <CardHeader>
            <CardTitle>Quick add games</CardTitle>
            <CardDescription>Add one row for each game. Game name is required and version is optional. All other information can be added later.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[42rem] text-left text-sm">
                <thead className="border-b bg-muted/60">
                  <tr>
                    <th className="w-14 px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Game name</th>
                    <th className="w-56 px-4 py-3 font-medium">Version (optional)</th>
                    <th className="w-24 px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={row.id} className="border-b last:border-b-0">
                      <td className="px-4 py-3 text-muted-foreground">{index + 1}</td>
                      <td className="px-4 py-3">
                        <Label htmlFor={`${row.id}-name`} className="sr-only">Game name for row {index + 1}</Label>
                        <Input
                          id={`${row.id}-name`}
                          value={row.name}
                          onChange={(event) => updateRow(row.id, "name", event.target.value)}
                          placeholder="Elden Ring"
                          maxLength={150}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Label htmlFor={`${row.id}-version`} className="sr-only">Version for row {index + 1}</Label>
                        <Input
                          id={`${row.id}-version`}
                          value={row.version}
                          onChange={(event) => updateRow(row.id, "version", event.target.value)}
                          placeholder="1.16"
                          maxLength={60}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeRow(row.id)} aria-label={`Remove row ${index + 1}`}>
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button type="button" variant="outline" onClick={addRow}>
                <Plus /> Add game row
              </Button>
              <Button type="button" size="lg" disabled={!selectedFriend || quickSaving} onClick={() => void submitQuickGames()}>
                <Save /> {quickSaving ? "Adding games…" : "Add games"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : loading ? (
        <Skeleton className="h-[42rem] rounded-xl" />
      ) : (
        <GameForm friends={friends} submitLabel="Add game" disabled={!selectedFriend} onSubmit={submitDetailed} />
      )}
    </div>
  );
}
