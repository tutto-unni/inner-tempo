/**
 * Supabase Database 타입 정의
 * 실제 운영 시 `supabase gen types typescript` 로 자동 생성한 타입으로 교체 권장.
 *
 * ⚠ Supabase JS 클라이언트가 Insert/Update 타입을 올바르게 추론하려면
 *   각 테이블에 Relationships 배열이 반드시 있어야 합니다.
 */

// ── ENUM 값 별칭 (내부 참조용) ──────────────────────────────
type DbPrimaryMood =
  | "anxious" | "low" | "sad" | "irritated" | "exhausted" | "complex"
  | "flat" | "normal"
  | "okay" | "peaceful" | "satisfied" | "happy";
type DbAxisType    = "emotion_regulation" | "thought_reframe" | "body_mind" | "self_compassion";
type DbSleepQuality = "good" | "moderate" | "restless";
type DbMealStatus   = "well" | "light" | "skipped";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
        };
        Update: {
          display_name?: string | null;
          avatar_url?: string | null;
        };
        Relationships: [];
      };

      mood_entries: {
        Row: {
          id: string;
          user_id: string;
          recorded_at: string;
          primary_moods: DbPrimaryMood[];
          intensity: number;
          journal: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          recorded_at?: string;
          primary_moods: DbPrimaryMood[];
          intensity: number;
          journal?: string | null;
        };
        Update: {
          primary_moods?: DbPrimaryMood[];
          intensity?: number;
          journal?: string | null;
        };
        Relationships: [];
      };

      condition_entries: {
        Row: {
          id: string;
          user_id: string;
          mood_entry_id: string | null;
          recorded_at: string;
          sleep_hours: number | null;
          sleep_quality: DbSleepQuality | null;
          caffeine: number | null;
          alcohol: number | null;
          meal: DbMealStatus | null;
          fatigue: number | null;
          period: boolean | null;
          exercise: boolean | null;
          sunshine: boolean | null;
          screen_time_long: boolean | null;
          social_heavy: boolean | null;
          alone_time: boolean | null;
          sedentary: boolean | null;
          late_night: boolean | null;
          body_discomfort: boolean | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          mood_entry_id?: string | null;
          recorded_at?: string;
          sleep_hours?: number | null;
          sleep_quality?: DbSleepQuality | null;
          caffeine?: number | null;
          alcohol?: number | null;
          meal?: DbMealStatus | null;
          fatigue?: number | null;
          period?: boolean | null;
          exercise?: boolean | null;
          sunshine?: boolean | null;
          screen_time_long?: boolean | null;
          social_heavy?: boolean | null;
          alone_time?: boolean | null;
          sedentary?: boolean | null;
          late_night?: boolean | null;
          body_discomfort?: boolean | null;
        };
        Update: {
          sleep_hours?: number | null;
          sleep_quality?: DbSleepQuality | null;
          caffeine?: number | null;
          alcohol?: number | null;
          meal?: DbMealStatus | null;
          fatigue?: number | null;
          period?: boolean | null;
          exercise?: boolean | null;
        };
        Relationships: [];
      };

      session_entries: {
        Row: {
          id: string;
          user_id: string;
          mood_entry_id: string;
          axis: DbAxisType;
          started_at: string;
          completed_at: string | null;
          is_completed: boolean;
          intensity_before: number;
          intensity_after: number | null;
          responses: SessionStepResponseJson[];
          created_at: string;
        };
        Insert: {
          user_id: string;
          mood_entry_id: string;
          axis: DbAxisType;
          intensity_before: number;
          responses?: SessionStepResponseJson[];
        };
        Update: {
          completed_at?: string | null;
          is_completed?: boolean;
          intensity_after?: number | null;
          responses?: SessionStepResponseJson[];
        };
        Relationships: [];
      };

      insight_contents: {
        Row: {
          id: string;
          type: string;
          category: string;
          axis: DbAxisType | null;
          title: string;
          highlight: string;
          body: string;
          read_time_min: number;
          tags: string[];
          mood_match: DbPrimaryMood[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          type: string;
          category: string;
          axis?: DbAxisType | null;
          title: string;
          highlight: string;
          body: string;
          read_time_min: number;
          tags?: string[];
          mood_match?: DbPrimaryMood[];
        };
        Update: {
          type?: string;
          category?: string;
          axis?: DbAxisType | null;
          title?: string;
          highlight?: string;
          body?: string;
          read_time_min?: number;
          tags?: string[];
          mood_match?: DbPrimaryMood[];
        };
        Relationships: [];
      };

      insight_bookmarks: {
        Row: {
          id: string;
          user_id: string;
          insight_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          insight_id: string;
        };
        Update: {
          user_id?: string;
          insight_id?: string;
        };
        Relationships: [];
      };

      insight_reactions: {
        Row: {
          id: string;
          user_id: string;
          insight_id: string;
          reaction: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          insight_id: string;
          reaction: string;
        };
        Update: {
          reaction?: string;
        };
        Relationships: [];
      };
    };

    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      primary_mood: DbPrimaryMood;
      axis_type: DbAxisType;
      sleep_quality: DbSleepQuality;
      meal_status: DbMealStatus;
      insight_type: "card" | "blog";
      insight_category:
        | "정서 인식·조절"
        | "생각과 해석"
        | "몸과 마음"
        | "자기관계·자기연민"
        | "관계와 경계"
        | "회복과 쉼";
      reaction_type: "helpful" | "revisit";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

/** session_entries.responses JSONB 행 구조 */
export interface SessionStepResponseJson {
  step_number: number;
  response_type: "text" | "number" | "selection";
  value: string;
  responded_at: string;
}
