import type {
  DownloadLink,
  DownloadSection,
  Friend,
  FriendStatus,
  Game,
  GameDetails,
  GameFormValues,
  GameListItem,
  Json,
} from "@/lib/types";
import { getSupabase } from "@/lib/supabase";

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function listFriends(status?: FriendStatus) {
  let query = getSupabase()
    .from("friends")
    .select("*")
    .order("username", { ascending: true });

  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  throwIfError(error);
  return data ?? [];
}

export async function getFriendById(id: string) {
  const { data, error } = await getSupabase()
    .from("friends")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  throwIfError(error);
  return data;
}

export async function addFriend(username: string): Promise<Friend> {
  const { data, error } = await getSupabase()
    .from("friends")
    .insert({ username: username.trim(), status: "active", })
    .select("*")
    .single();

  throwIfError(error);

  if (!data) {
    throw new Error("Supabase did not return the newly created friend.");
  }

  return data;
}

export async function updateFriend(
  id: string,
  values: {
    username?: string;
    status?: FriendStatus;
  },
): Promise<Friend> {
  const update = {
    ...values,
    ...(values.username
      ? { username: values.username.trim() }
      : {}),
  };

  const { data, error } = await getSupabase()
    .from("friends")
    .update(update)
    .eq("id", id)
    .select("*")
    .single();

  throwIfError(error);

  if (!data) {
    throw new Error("Supabase did not return the updated friend.");
  }

  return data;
}

export async function listGames(): Promise<GameListItem[]> {
  const supabase = getSupabase();
  const [gamesResult, sectionsResult, playsResult, friendsResult] =
    await Promise.all([
      supabase.from("games").select("*").order("updated_at", {
        ascending: false,
      }),
      supabase.from("download_sections").select("id, game_id"),
      supabase.from("game_plays").select("game_id, friend_id, played"),
      supabase.from("friends").select("id").eq("status", "active"),
    ]);

  throwIfError(gamesResult.error);
  throwIfError(sectionsResult.error);
  throwIfError(playsResult.error);
  throwIfError(friendsResult.error);

  const activeFriendIds = new Set(
    (friendsResult.data ?? []).map((friend: Pick<Friend, "id">) => friend.id),
  );

  const sectionCounts = new Map<string, number>();
  for (const section of sectionsResult.data ?? []) {
    sectionCounts.set(
      section.game_id,
      (sectionCounts.get(section.game_id) ?? 0) + 1,
    );
  }

  const playedCounts = new Map<string, number>();
  for (const play of playsResult.data ?? []) {
    if (play.played && activeFriendIds.has(play.friend_id)) {
      playedCounts.set(
        play.game_id,
        (playedCounts.get(play.game_id) ?? 0) + 1,
      );
    }
  }

  return (gamesResult.data ?? []).map((game: Game) => ({
    ...game,
    sectionCount: sectionCounts.get(game.id) ?? 0,
    playedCount: playedCounts.get(game.id) ?? 0,
  }));
}

export async function getGameDetails(id: string): Promise<GameDetails | null> {
  const supabase = getSupabase();
  const [gameResult, sectionsResult, friendsResult, playsResult] =
    await Promise.all([
      supabase.from("games").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("download_sections")
        .select("*")
        .eq("game_id", id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("friends")
        .select("*")
        .eq("status", "active")
        .order("username", { ascending: true }),
      supabase.from("game_plays").select("*").eq("game_id", id),
    ]);

  throwIfError(gameResult.error);
  throwIfError(sectionsResult.error);
  throwIfError(friendsResult.error);
  throwIfError(playsResult.error);

  if (!gameResult.data) return null;

  const sections = sectionsResult.data ?? [];
  const sectionIds = sections.map((section: DownloadSection) => section.id);
  let links: Array<{
    id: string;
    section_id: string;
    label: string;
    url: string;
    sort_order: number;
  }> = [];

  if (sectionIds.length > 0) {
    const linksResult = await supabase
      .from("download_links")
      .select("*")
      .in("section_id", sectionIds)
      .order("sort_order", { ascending: true });
    throwIfError(linksResult.error);
    links = linksResult.data ?? [];
  }

  return {
    ...gameResult.data,
    sections: sections.map((section: DownloadSection) => ({
      ...section,
      links: links.filter((link: DownloadLink) => link.section_id === section.id),
    })),
    activeFriends: friendsResult.data ?? [],
    plays: playsResult.data ?? [],
  };
}

function toRpcPayload(values: GameFormValues): Json {
  return {
    name: values.name.trim(),
    version: values.version.trim(),
    description: values.description.trim(),
    cover_image_url: values.cover_image_url.trim(),
    played_friend_ids: values.played_friend_ids,
    sections: values.sections.map((section, sectionIndex) => ({
      name: section.name.trim(),
      version: section.version.trim(),
      description: section.description.trim(),
      notes: section.notes.trim(),
      sort_order: sectionIndex,
      links: section.links.map((link, linkIndex) => ({
        label: link.label.trim(),
        url: link.url.trim(),
        sort_order: linkIndex,
      })),
    })),
  };
}

export async function createGame(values: GameFormValues, actor: string) {
  const { data, error } = await getSupabase().rpc(
    "create_game_with_relations",
    {
      payload: toRpcPayload(values),
      actor_username: actor,
    },
  );
  throwIfError(error);
  if (!data) throw new Error("Supabase did not return the new game ID.");
  return data;
}

export async function updateGame(
  id: string,
  values: GameFormValues,
  actor: string,
) {
  const { data, error } = await getSupabase().rpc(
    "update_game_with_relations",
    {
      target_game_id: id,
      payload: toRpcPayload(values),
      actor_username: actor,
    },
  );
  throwIfError(error);
  if (!data) throw new Error("Supabase did not return the updated game ID.");
  return data;
}

export async function deleteGame(id: string) {
  const { error } = await getSupabase().from("games").delete().eq("id", id);
  throwIfError(error);
}

export async function setPlayedStatus(
  gameId: string,
  friendId: string,
  played: boolean,
) {
  const { error } = await getSupabase().from("game_plays").upsert(
    {
      game_id: gameId,
      friend_id: friendId,
      played,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "game_id,friend_id" },
  );
  throwIfError(error);
}

export function gameDetailsToFormValues(game: GameDetails): GameFormValues {
  const playedFriendIds = new Set(
    game.plays.filter((play) => play.played).map((play) => play.friend_id),
  );

  return {
    name: game.name,
    version: game.version,
    description: game.description,
    cover_image_url: game.cover_image_url ?? "",
    sections: game.sections.map((section) => ({
      name: section.name,
      version: section.version,
      description: section.description,
      notes: section.notes,
      links: section.links.map((link) => ({
        label: link.label,
        url: link.url,
      })),
    })),
    played_friend_ids: game.activeFriends
      .filter((friend) => playedFriendIds.has(friend.id))
      .map((friend) => friend.id),
  };
}

export function isFriendActive(friend: Friend | null): friend is Friend {
  return Boolean(friend && friend.status === "active");
}
