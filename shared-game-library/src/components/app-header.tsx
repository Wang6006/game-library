"use client";

import Link from "next/link";
import { Disc3, Library, Plus, TreePine, UserRoundCog, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSelectedFriend } from "@/components/selected-friend-provider";

export function AppHeader() {
  const { selectedFriend, isReady } = useSelectedFriend();

  return (
    <header className="sticky top-0 z-40 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="candy-stripe h-1.5 w-full" />
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 font-semibold tracking-tight">
            <span className="relative flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm ring-2 ring-gold/80">
              <TreePine className="size-6" />
              <span aria-hidden="true" className="absolute -right-1 -top-2 text-sm leading-none text-gold drop-shadow">★</span>
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-2xl font-bold text-primary">Shared Game Library</span>
              <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-berry">Holiday Edition</span>
            </span>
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
      <div className="xmas-lights" aria-hidden="true" />
    </header>
  );
}
