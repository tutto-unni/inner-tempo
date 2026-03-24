-- ============================================
-- Inner Tempo — Supabase Schema
-- 4대 핵심 축(정서, 생각, 몸, 회복력)과 감정 데이터를 위한 테이블 구조
-- ============================================

-- ==================
-- 1. ENUM 타입 정의
-- ==================

-- 1차 감정 선택지
CREATE TYPE primary_mood AS ENUM (
  'anxious',    -- 불안해요
  'low',        -- 무기력해요
  'sad',        -- 슬퍼요
  'irritated',  -- 예민해요
  'exhausted',  -- 지쳤어요
  'complex',    -- 복잡해요
  'flat',       -- 담담해요
  'normal',     -- 보통이에요
  'okay',       -- 괜찮아요
  'peaceful',   -- 편안해요
  'satisfied',  -- 만족해요
  'happy'       -- 설레요
);

-- 4대 핵심 축
CREATE TYPE axis_type AS ENUM (
  'emotion_regulation',  -- ① 정서 인식·조절
  'thought_reframe',     -- ② 생각–해석–현실
  'body_mind',           -- ③ 몸–마음–트라우마
  'self_compassion'      -- ④ 자기관계·자기연민·주도성
);

-- 수면의 질
CREATE TYPE sleep_quality AS ENUM ('good', 'moderate', 'restless');

-- 식사 상태
CREATE TYPE meal_status AS ENUM ('well', 'light', 'skipped');

-- 인사이트 콘텐츠 타입
CREATE TYPE insight_type AS ENUM ('card', 'blog');

-- 인사이트 카테고리
CREATE TYPE insight_category AS ENUM (
  '정서 인식·조절',
  '생각과 해석',
  '몸과 마음',
  '자기관계·자기연민',
  '관계와 경계',
  '회복과 쉼'
);

-- 인사이트 반응 타입
CREATE TYPE reaction_type AS ENUM ('helpful', 'revisit');


-- ==================
-- 2. 사용자 프로필
-- ==================

CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 신규 가입 시 자동 프로필 생성
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();


-- ==================
-- 3. 감정 기록
-- ==================

CREATE TABLE mood_entries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  recorded_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- 복수 감정 선택 가능 (예: ['anxious', 'exhausted'])
  primary_moods primary_mood[] NOT NULL DEFAULT '{}',

  -- 감정 강도 0~10
  intensity     SMALLINT NOT NULL CHECK (intensity BETWEEN 0 AND 10),

  -- 한 줄 감정 기록
  journal       TEXT,

  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_mood_entries_user_date
  ON mood_entries (user_id, recorded_at DESC);


-- ==================
-- 4. 컨디션 기록
-- ==================

CREATE TABLE condition_entries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- 감정 기록과 1:1 연결 (선택사항)
  mood_entry_id UUID REFERENCES mood_entries(id) ON DELETE SET NULL,

  recorded_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- 수면
  sleep_hours   NUMERIC(3,1) CHECK (sleep_hours BETWEEN 0 AND 24),
  sleep_quality sleep_quality,

  -- 섭취
  caffeine      SMALLINT CHECK (caffeine BETWEEN 0 AND 10),
  alcohol       SMALLINT CHECK (alcohol BETWEEN 0 AND 10),
  meal          meal_status,

  -- 신체 상태
  fatigue       SMALLINT CHECK (fatigue BETWEEN 0 AND 5),
  period            BOOLEAN,
  exercise          BOOLEAN,
  -- 생활 패턴 기타 항목
  sunshine          BOOLEAN,
  screen_time_long  BOOLEAN,
  social_heavy      BOOLEAN,
  alone_time        BOOLEAN,
  sedentary         BOOLEAN,
  late_night        BOOLEAN,
  body_discomfort   BOOLEAN,

  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_condition_entries_user_date
  ON condition_entries (user_id, recorded_at DESC);

CREATE INDEX idx_condition_entries_mood
  ON condition_entries (mood_entry_id);


-- ==================
-- 5. AI 가이드 세션
-- ==================

CREATE TABLE session_entries (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,

  -- 어떤 감정 기록에서 시작된 세션인지
  mood_entry_id    UUID NOT NULL REFERENCES mood_entries(id) ON DELETE CASCADE,

  -- 라우팅된 축
  axis             axis_type NOT NULL,

  started_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at     TIMESTAMPTZ,
  is_completed     BOOLEAN NOT NULL DEFAULT false,

  -- 세션 전/후 감정 강도 비교
  intensity_before SMALLINT NOT NULL CHECK (intensity_before BETWEEN 0 AND 10),
  intensity_after  SMALLINT CHECK (intensity_after BETWEEN 0 AND 10),

  -- 스텝별 응답 (JSONB 배열)
  -- [{ step_number, response_type, value, responded_at }]
  responses        JSONB NOT NULL DEFAULT '[]',

  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_session_entries_user_date
  ON session_entries (user_id, started_at DESC);

CREATE INDEX idx_session_entries_mood
  ON session_entries (mood_entry_id);

CREATE INDEX idx_session_entries_axis
  ON session_entries (axis);


-- ==================
-- 6. 인사이트 콘텐츠
-- ==================

CREATE TABLE insight_contents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type          insight_type NOT NULL DEFAULT 'blog',
  category      insight_category NOT NULL,

  -- 4대 축과의 연결 (관계와 경계, 회복과 쉼은 null)
  axis          axis_type,

  title         TEXT NOT NULL,

  -- 카드에 표시되는 핵심 글귀
  highlight     TEXT NOT NULL,

  -- Markdown 본문
  body          TEXT NOT NULL DEFAULT '',

  read_time_min SMALLINT NOT NULL DEFAULT 3,

  -- 감정 태그 (한글: 불안, 자책, 무기력 등)
  tags          TEXT[] NOT NULL DEFAULT '{}',

  -- 사용자 감정 상태와 자동 매칭용
  mood_match    primary_mood[] NOT NULL DEFAULT '{}',

  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_insight_contents_category
  ON insight_contents (category);

CREATE INDEX idx_insight_contents_axis
  ON insight_contents (axis);


-- ==================
-- 7. 인사이트 북마크
-- ==================

CREATE TABLE insight_bookmarks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  insight_id  UUID NOT NULL REFERENCES insight_contents(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (user_id, insight_id)
);


-- ==================
-- 8. 인사이트 반응
-- ==================

CREATE TABLE insight_reactions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  insight_id  UUID NOT NULL REFERENCES insight_contents(id) ON DELETE CASCADE,
  reaction    reaction_type NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (user_id, insight_id, reaction)
);


-- ==================
-- 9. Row Level Security (RLS)
-- ==================

ALTER TABLE profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE mood_entries        ENABLE ROW LEVEL SECURITY;
ALTER TABLE condition_entries   ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_entries     ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_contents    ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_bookmarks   ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_reactions   ENABLE ROW LEVEL SECURITY;

-- profiles: 본인만 조회·수정
CREATE POLICY "profiles_select_own"  ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own"  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own"  ON profiles FOR UPDATE USING (auth.uid() = id);

-- mood_entries: 본인 CRUD
CREATE POLICY "mood_select_own"  ON mood_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "mood_insert_own"  ON mood_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "mood_update_own"  ON mood_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "mood_delete_own"  ON mood_entries FOR DELETE USING (auth.uid() = user_id);

-- condition_entries: 본인 CRUD
CREATE POLICY "cond_select_own"  ON condition_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "cond_insert_own"  ON condition_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "cond_update_own"  ON condition_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "cond_delete_own"  ON condition_entries FOR DELETE USING (auth.uid() = user_id);

-- session_entries: 본인 CRUD
CREATE POLICY "session_select_own"  ON session_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "session_insert_own"  ON session_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "session_update_own"  ON session_entries FOR UPDATE USING (auth.uid() = user_id);

-- insight_contents: 모든 인증 사용자 읽기 가능
CREATE POLICY "insight_select_all"  ON insight_contents FOR SELECT USING (auth.role() = 'authenticated');

-- insight_bookmarks: 본인 CRUD
CREATE POLICY "bookmark_select_own" ON insight_bookmarks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "bookmark_insert_own" ON insight_bookmarks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "bookmark_delete_own" ON insight_bookmarks FOR DELETE USING (auth.uid() = user_id);

-- insight_reactions: 본인 CRUD
CREATE POLICY "reaction_select_own" ON insight_reactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "reaction_insert_own" ON insight_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reaction_update_own" ON insight_reactions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "reaction_delete_own" ON insight_reactions FOR DELETE USING (auth.uid() = user_id);


-- ==================
-- 10. updated_at 자동 갱신 트리거
-- ==================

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
