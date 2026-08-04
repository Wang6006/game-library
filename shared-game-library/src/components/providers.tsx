"use client";

import { Toaster } from "sonner";

import { SelectedFriendProvider } from "@/components/selected-friend-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SelectedFriendProvider>
      {children}
      <Toaster richColors position="top-center" closeButton />
    </SelectedFriendProvider>
  );
}
