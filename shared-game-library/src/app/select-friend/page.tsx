"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, UserRound, X } from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { PageHeading } from "@/components/page-heading";
import { useSelectedFriend } from "@/components/selected-friend-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listFriends } from "@/lib/data";
import type { Friend } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

export default function SelectFriendPage() {
  const router = useRouter();
  const { selectedFriend, selectFriend, clearSelection } = useSelectedFriend();
  const [friends, setFriends] = React.useState<Friend[]>([]);
  const [loading, setLoading] = React.useState(true);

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

  function choose(friend: Friend) {
    selectFriend(friend);
    toast.success(`Now using the library as ${friend.username}.`);
    router.push("/");
  }

  function clear() {
    clearSelection();
    toast.success("Current friend selection cleared.");
  }

  return (
    <div>
      <PageHeading
        title="Select current friend"
        description="This is not a login. The selected friend's ID and username are stored only in this browser's localStorage."
        actions={selectedFriend ? <Button variant="outline" onClick={clear}><X /> Clear selection</Button> : undefined}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-36 rounded-xl" />)}</div>
      ) : friends.length === 0 ? (
        <EmptyState title="No active friends" description="Add a friend or mark an existing friend active on the Friends page." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {friends.map((friend) => {
            const selected = selectedFriend?.id === friend.id;
            return (
              <Card key={friend.id} className={selected ? "border-primary ring-2 ring-primary/20" : ""}>
                <CardContent className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-full bg-secondary"><UserRound /></div>
                    <div>
                      <p className="font-semibold">{friend.username}</p>
                      {selected ? <Badge className="mt-1"><Check /> Selected</Badge> : <p className="text-xs text-muted-foreground">Active friend</p>}
                    </div>
                  </div>
                  <Button onClick={() => choose(friend)} variant={selected ? "secondary" : "default"}>{selected ? "Use again" : "Select"}</Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
