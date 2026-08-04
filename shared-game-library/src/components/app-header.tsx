"use client";

import Link from "next/link";
import { Disc3, Gamepad2, Library, Plus, UserRoundCog, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSelectedFriend } from "@/components/selected-friend-provider";

export function AppHeader() {
  const { selectedFriend, isReady } = useSelectedFriend();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Gamepad2 className="size-5" />
            </span>
            <span>Shared Game Library</span>
          </Link>
          <Button asChild size="sm" variant={selectedFriend ? "secondary" : "outline"} className="lg:hidden">
            <Link href="/select-friend">
              <Users />
              {isReady ? selectedFriend?.username ?? "Select friend" : "Loading…"}
            </Link>
          </Button>
        </div>

        <nav className="flex flex-wrap items-center gap-1">
          <Button asChild variant="ghost" size="sm">
            <Link href="/"><Library /> Games</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/games/new"><Plus /> Add game</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/wheel"><Disc3 /> Game wheel</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/friends"><UserRoundCog /> Friends</Link>
          </Button>
          <Button asChild size="sm" variant={selectedFriend ? "secondary" : "outline"} className="hidden lg:inline-flex">
            <Link href="/select-friend">
              <Users />
              {isReady ? selectedFriend?.username ?? "Select friend" : "Loading…"}
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
