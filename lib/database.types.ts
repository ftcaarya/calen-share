// Handwritten until Supabase is linked. After running
// `npx supabase gen types typescript --linked > lib/database.types.ts`
// this file is replaced with the generated version.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          avatar_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      calendars: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          share_token: string;
          window_start: string;
          window_end: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          share_token?: string;
          window_start: string;
          window_end: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          title?: string;
          share_token?: string;
          window_start?: string;
          window_end?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      calendar_members: {
        Row: {
          calendar_id: string;
          user_id: string;
          joined_at: string;
        };
        Insert: {
          calendar_id: string;
          user_id: string;
          joined_at?: string;
        };
        Update: {
          calendar_id?: string;
          user_id?: string;
          joined_at?: string;
        };
        Relationships: [];
      };
      busy_slots: {
        Row: {
          id: string;
          calendar_id: string;
          user_id: string;
          start_at: string;
          end_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          calendar_id: string;
          user_id: string;
          start_at: string;
          end_at: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          calendar_id?: string;
          user_id?: string;
          start_at?: string;
          end_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      join_calendar_by_token: {
        Args: { token: string };
        Returns: string;
      };
      calendar_preview_by_token: {
        Args: { token: string };
        Returns: Array<{
          id: string;
          title: string;
          window_start: string;
          window_end: string;
          owner_display_name: string;
        }>;
      };
      free_windows: {
        Args: {
          cid: string;
          range_start: string;
          range_end: string;
          member_ids: string[];
        };
        Returns: Array<{ start_at: string; end_at: string }>;
      };
      remove_member: {
        Args: { cid: string; target_user: string };
        Returns: void;
      };
      regenerate_share_token: {
        Args: { cid: string };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
