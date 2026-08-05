export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type FriendStatus = "active" | "inactive";

export type Friend = {
  id: string;
  username: string;
  status: FriendStatus;
  created_at: string;
  updated_at: string;
};

export type Game = {
  id: string;
  name: string;
  version: string;
  description: string;
  rating: string;
  cover_image_url: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type DownloadSection = {
  id: string;
  game_id: string;
  name: string;
  version: string;
  size_gb: number | null;
  description: string;
  notes: string;
  sort_order: number;
};

export type DownloadLink = {
  id: string;
  section_id: string;
  label: string;
  url: string;
  sort_order: number;
};

export type GamePlay = {
  game_id: string;
  friend_id: string;
  played: boolean;
  updated_at: string;
};

export type DownloadSectionWithLinks = DownloadSection & {
  links: DownloadLink[];
};

export type GameDetails = Game & {
  sections: DownloadSectionWithLinks[];
  activeFriends: Friend[];
  plays: GamePlay[];
};

export type GameListItem = Game & {
  sectionCount: number;
  playedCount: number;
};

export type DownloadLinkFormValue = {
  label: string;
  url: string;
};

export type DownloadSectionFormValue = {
  name: string;
  version: string;
  size_gb: string;
  description: string;
  notes: string;
  links: DownloadLinkFormValue[];
};

export type GameFormValues = {
  name: string;
  version: string;
  description: string;
  rating: string;
  cover_image_url: string;
  sections: DownloadSectionFormValue[];
  played_friend_ids: string[];
};

export type QuickGameDraft = {
  name: string;
  version: string;
};

export type QuickGameSkip = QuickGameDraft & {
  reason: "duplicate-entry" | "already-exists";
};

export type QuickGameCreateResult = {
  created: Game[];
  skipped: QuickGameSkip[];
};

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
          rating?: string;
          cover_image_url?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          version?: string;
          description?: string;
          rating?: string;
          cover_image_url?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      download_sections: {
        Row: DownloadSection;
        Insert: {
          id?: string;
          game_id: string;
          name: string;
          version?: string;
          size_gb?: number | null;
          description?: string;
          notes?: string;
          sort_order?: number;
        };
        Update: {
          name?: string;
          version?: string;
          size_gb?: number | null;
          description?: string;
          notes?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      download_links: {
        Row: DownloadLink;
        Insert: {
          id?: string;
          section_id: string;
          label: string;
          url: string;
          sort_order?: number;
        };
        Update: {
          label?: string;
          url?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      game_plays: {
        Row: GamePlay;
        Insert: {
          game_id: string;
          friend_id: string;
          played?: boolean;
          updated_at?: string;
        };
        Update: {
          played?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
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
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
