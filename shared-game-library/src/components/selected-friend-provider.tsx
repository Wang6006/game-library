"use client";

import * as React from "react";

import { SELECTED_FRIEND_STORAGE_KEY } from "@/lib/constants";
import { getFriendById } from "@/lib/data";
import type { Friend } from "@/lib/types";

interface SelectedFriendContextValue {
  selectedFriend: Friend | null;
  isReady: boolean;
  selectFriend: (friend: Friend) => void;
  clearSelection: () => void;
  refreshSelection: () => Promise<void>;
}

const SelectedFriendContext = React.createContext<SelectedFriendContextValue | null>(null);

function readStoredFriendId() {
  try {
    const raw = window.localStorage.getItem(SELECTED_FRIEND_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { id?: string };
    return parsed.id ?? null;
  } catch {
    return null;
  }
}

export function SelectedFriendProvider({ children }: { children: React.ReactNode }) {
  const [selectedFriend, setSelectedFriend] = React.useState<Friend | null>(null);
  const [isReady, setIsReady] = React.useState(false);

  const clearSelection = React.useCallback(() => {
    window.localStorage.removeItem(SELECTED_FRIEND_STORAGE_KEY);
    setSelectedFriend(null);
  }, []);

  const selectFriend = React.useCallback((friend: Friend) => {
    window.localStorage.setItem(
      SELECTED_FRIEND_STORAGE_KEY,
      JSON.stringify({ id: friend.id, username: friend.username }),
    );
    setSelectedFriend(friend);
  }, []);

  const refreshSelection = React.useCallback(async () => {
    const id = readStoredFriendId();
    if (!id) {
      setSelectedFriend(null);
      setIsReady(true);
      return;
    }

    try {
      const friend = await getFriendById(id);
      if (!friend || friend.status !== "active") {
        clearSelection();
      } else {
        selectFriend(friend);
      }
    } catch {
      setSelectedFriend(null);
    } finally {
      setIsReady(true);
    }
  }, [clearSelection, selectFriend]);

  React.useEffect(() => {
    void refreshSelection();
  }, [refreshSelection]);

  return (
    <SelectedFriendContext.Provider
      value={{
        selectedFriend,
        isReady,
        selectFriend,
        clearSelection,
        refreshSelection,
      }}
    >
      {children}
    </SelectedFriendContext.Provider>
  );
}

export function useSelectedFriend() {
  const context = React.useContext(SelectedFriendContext);
  if (!context) {
    throw new Error("useSelectedFriend must be used within SelectedFriendProvider.");
  }
  return context;
}
