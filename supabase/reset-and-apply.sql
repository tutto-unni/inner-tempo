-- ============================================================
-- Inner Tempo — 안전 재실행 스크립트 (IF NOT EXISTS 버전)
-- Supabase SQL Editor에 전체 복사 후 Run 하세요.
-- ============================================================

-- ① 기존 테이블 먼저 제거 (의존성 역순)
DROP TABLE IF EXISTS insight_reactions   CASCADE;
DROP TABLE IF EXISTS insight_bookmarks   CASCADE;
DROP TABLE IF EXISTS insight_contents    CASCADE;
DROP TABLE IF EXISTS session_entries     CASCADE;
DROP TABLE IF EXISTS condition_entries   CASCADE;
DROP TABLE IF EXISTS mood_entries        CASCADE;
DROP TABLE IF EXISTS profiles            CASCADE;

-- ② 기존 ENUM 타입 제거
DROP TYPE IF EXISTS reaction_type     CASCADE;
DROP TYPE IF EXISTS insight_category  CASCADE;
DROP TYPE IF EXISTS insight_type      CASCADE;
DROP TYPE IF EXISTS meal_status       CASCADE;
DROP TYPE IF EXISTS sleep_quality     CASCADE;
DROP TYPE IF EXISTS axis_type         CASCADE;
DROP TYPE IF EXISTS primary_mood      CASCADE;

-- ③ 기존 함수/트리거 제거
DROP TRIGGER IF EXISTS on_auth_user_created  ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user();
DROP FUNCTION IF EXISTS update_updated_at();

-- ============================================================
-- ENUM 타입 재생성
-- ============================================================

CREATE TYPE primary_mood AS ENUM (
  -- 부정/고강도
  'anxious',    -- 불안해요
  'low',        -- 무기력해요
  'sad',        -- 슬퍼요 (NEW)
  'irritated',  -- 예민해요
  'exhausted',  -- 지쳤어요
  'complex',    -- 복잡해요 (NEW)
  -- 중립
  'flat',       -- 담담해요 (NEW)
  'normal',     -- 보통이에요 (NEW)
  -- 긍정
  'okay',       -- 괜찮아요
  'peaceful',   -- 편안해요 (NEW)
  'satisfied',  -- 만족해요 (NEW)
  'happy'       -- 설레요
);

CREATE TYPE axis_type AS ENUM (
  'emotion_regulation', 'thought_reframe', 'body_mind', 'self_compassion'
);

CREATE TYPE sleep_quality AS ENUM ('good', 'moderate', 'restless');
CREATE TYPE meal_status   AS ENUM ('well', 'light', 'skipped');
CREATE TYPE insight_type  AS ENUM ('card', 'blog');

CREATE TYPE insight_category AS ENUM (
  '정서 인식·조절', '생각과 해석', '몸과 마음',
  '자기관계·자기연민', '관계와 경계', '회복과 쉼'
);

CREATE TYPE reaction_type AS ENUM ('helpful', 'revisit');

-- ============================================================
-- 테이블 생성
-- ============================================================

-- profiles (auth.users 와 1:1)
CREATE TABLE profiles (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 신규 가입 / 익명 로그인 시 자동 프로필 생성
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- mood_entries
CREATE TABLE mood_entries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  recorded_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  primary_moods primary_mood[] NOT NULL DEFAULT '{}',
  intensity     SMALLINT NOT NULL CHECK (intensity BETWEEN 0 AND 10),
  journal       TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_mood_entries_user_date ON mood_entries (user_id, recorded_at DESC);

-- condition_entries
CREATE TABLE condition_entries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mood_entry_id UUID REFERENCES mood_entries(id) ON DELETE SET NULL,
  recorded_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  sleep_hours   NUMERIC(3,1) CHECK (sleep_hours BETWEEN 0 AND 24),
  sleep_quality sleep_quality,
  caffeine      SMALLINT CHECK (caffeine BETWEEN 0 AND 10),
  alcohol       SMALLINT CHECK (alcohol BETWEEN 0 AND 10),
  meal          meal_status,
  fatigue           SMALLINT CHECK (fatigue BETWEEN 0 AND 5),
  period            BOOLEAN,
  exercise          BOOLEAN,
  -- 생활 패턴 기타 항목 (NEW)
  sunshine          BOOLEAN,   -- 햇빛 봤어요
  screen_time_long  BOOLEAN,   -- 화면 오래 봤어요
  social_heavy      BOOLEAN,   -- 사람 많이 만났어요
  alone_time        BOOLEAN,   -- 혼자 시간이 있었어요
  sedentary         BOOLEAN,   -- 오래 앉아 있었어요
  late_night        BOOLEAN,   -- 늦게 잤어요
  body_discomfort   BOOLEAN,   -- 몸이 좀 불편해요
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_condition_entries_user_date ON condition_entries (user_id, recorded_at DESC);
CREATE INDEX idx_condition_entries_mood      ON condition_entries (mood_entry_id);

-- session_entries
CREATE TABLE session_entries (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mood_entry_id    UUID NOT NULL REFERENCES mood_entries(id) ON DELETE CASCADE,
  axis             axis_type NOT NULL,
  started_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at     TIMESTAMPTZ,
  is_completed     BOOLEAN NOT NULL DEFAULT false,
  intensity_before SMALLINT NOT NULL CHECK (intensity_before BETWEEN 0 AND 10),
  intensity_after  SMALLINT CHECK (intensity_after BETWEEN 0 AND 10),
  responses        JSONB NOT NULL DEFAULT '[]',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_session_entries_user_date ON session_entries (user_id, started_at DESC);
CREATE INDEX idx_session_entries_mood      ON session_entries (mood_entry_id);
CREATE INDEX idx_session_entries_axis      ON session_entries (axis);

-- insight_contents
CREATE TABLE insight_contents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type          insight_type NOT NULL DEFAULT 'blog',
  category      insight_category NOT NULL,
  axis          axis_type,
  title         TEXT NOT NULL,
  highlight     TEXT NOT NULL,
  body          TEXT NOT NULL DEFAULT '',
  read_time_min SMALLINT NOT NULL DEFAULT 3,
  tags          TEXT[] NOT NULL DEFAULT '{}',
  mood_match    primary_mood[] NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_insight_contents_category ON insight_contents (category);
CREATE INDEX idx_insight_contents_axis     ON insight_contents (axis);

-- insight_bookmarks
CREATE TABLE insight_bookmarks (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  insight_id UUID NOT NULL REFERENCES insight_contents(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, insight_id)
);

-- insight_reactions
CREATE TABLE insight_reactions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  insight_id UUID NOT NULL REFERENCES insight_contents(id) ON DELETE CASCADE,
  reaction   reaction_type NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, insight_id, reaction)
);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================

ALTER TABLE profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE mood_entries        ENABLE ROW LEVEL SECURITY;
ALTER TABLE condition_entries   ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_entries     ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_contents    ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_bookmarks   ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_reactions   ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own"  ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own"  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own"  ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "mood_select_own"  ON mood_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "mood_insert_own"  ON mood_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "mood_update_own"  ON mood_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "mood_delete_own"  ON mood_entries FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "cond_select_own"  ON condition_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "cond_insert_own"  ON condition_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "cond_update_own"  ON condition_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "cond_delete_own"  ON condition_entries FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "session_select_own"  ON session_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "session_insert_own"  ON session_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "session_update_own"  ON session_entries FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "insight_select_all"  ON insight_contents FOR SELECT USING (true);

CREATE POLICY "bookmark_select_own" ON insight_bookmarks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "bookmark_insert_own" ON insight_bookmarks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "bookmark_delete_own" ON insight_bookmarks FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "reaction_select_own" ON insight_reactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "reaction_insert_own" ON insight_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reaction_update_own" ON insight_reactions FOR UPDATE USING (auth.uid() = user_id);

-- ============================================================
-- updated_at 자동 갱신 트리거
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON mood_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON condition_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON insight_contents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
