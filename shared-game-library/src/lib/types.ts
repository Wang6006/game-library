export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type FriendStatus = "active" | "inactive";

export interface Friend {
  id: string;
  username: string;
  status: FriendStatus;
  created_at: string;
  updated_at: string;
}

export interface Game {
  id: string;
  name: string;
  version: string;
  description: string;
  cover_image_url: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DownloadSection {
  id: string;
  game_id: string;
  name: string;
  version: string;
  description: string;
  notes: string;
  sort_order: number;
}

export interface DownloadLink {
  id: string;
  section_id: string;
  label: string;
  url: string;
  sort_order: number;
}

export interface GamePlay {
  game_id: string;
  friend_id: string;
  played: boolean;
  updated_at: string;
}

export interface DownloadSectionWithLinks extends DownloadSection {
  links: DownloadLink[];
}

export interface GameDetails extends Game {
  sections: DownloadSectionWithLinks[];
  activeFriends: Friend[];
  plays: GamePlay[];
}

export interface GameListItem extends Game {
  sectionCount: number;
  playedCount: number;
}

export interface DownloadLinkFormValue {
  label: string;
  url: string;
}

export interface DownloadSectionFormValue {
  name: string;
  version: string;
  description: string;
  notes: string;
  links: DownloadLinkFormValue[];
}

export interface GameFormValues {
  name: string;
  version: string;
  description: string;
  cover_image_url: string;
  sections: DownloadSectionFormValue[];
  played_friend_ids: string[];
}

export type Database = {
  public: {
    Tables: {
      friends: {
        Row: Friend;
        Insert: {
          id?: string;
          username: string;
          status?: FriendStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          username?: string;
          status?: FriendStatus;
          updated_at?: string;
        };
        Relationships: [];
      };
      games: {
        Row: Game;
        Insert: {
          id?: string;
          name: string;
          version?: string;
          description?: string;
          cover_image_url?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Game, "id" | "created_at">>;
        Relationships: [];
      };
      download_sections: {
        Row: DownloadSection;
        Insert: Omit<DownloadSection, "id"> & { id?: string };
        Update: Partial<Omit<DownloadSection, "id" | "game_id">>;
        Relationships: [];
      };
      download_links: {
        Row: DownloadLink;
        Insert: Omit<DownloadLink, "id"> & { id?: string };
        Update: Partial<Omit<DownloadLink, "id" | "section_id">>;
        Relationships: [];
      };
      game_plays: {
        Row: GamePlay;
        Insert: GamePlay;
        Update: Pick<GamePlay, "played" | "updated_at">;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_game_with_relations: {
        Args: { payload: Json; actor_username: string };
        Returns: string;
      };
      update_game_with_relations: {
        Args: {
          target_game_id: string;
          payload: Json;
          actor_username: string;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
