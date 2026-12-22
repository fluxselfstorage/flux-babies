-- ============================================================================
-- Flux Babies — Reusable Event Operating System Schema (Pass 1 + Pass 2)
-- Target: Supabase PostgreSQL + Realtime + Strict Row-Level Security (RLS)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Core Event & Stage Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT 'Our end-of-year picnic in Ikeja.',
  event_date TIMESTAMPTZ NOT NULL,
  venue_name TEXT NOT NULL,
  venue_address TEXT NOT NULL,
  venue_maps_url TEXT NOT NULL,
  venue_gate_code TEXT NOT NULL,
  park_spot_note TEXT NOT NULL DEFAULT '',
  park_spot_map_url TEXT NOT NULL DEFAULT '',
  bring_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  shared_album_url TEXT NOT NULL DEFAULT '',
  active_stage_key TEXT NOT NULL DEFAULT 'before_arrival',
  check_in_open BOOLEAN NOT NULL DEFAULT FALSE,
  include_spicy_prompts BOOLEAN NOT NULL DEFAULT TRUE,
  leaderboard_visible BOOLEAN NOT NULL DEFAULT TRUE,
  awards_voting_open BOOLEAN NOT NULL DEFAULT FALSE,
  sync_version INT NOT NULL DEFAULT 1,
  screen_down_active BOOLEAN NOT NULL DEFAULT FALSE,
  screen_down_title TEXT NOT NULL DEFAULT 'Put Your Phone Away',
  screen_down_instructions TEXT NOT NULL DEFAULT 'Live the moment with the people right next to you.',
  screen_down_started_at TIMESTAMPTZ,
  playlist_submissions_open BOOLEAN NOT NULL DEFAULT TRUE,
  playlist_voting_open BOOLEAN NOT NULL DEFAULT FALSE,
  max_songs_per_guest INT NOT NULL DEFAULT 3 CHECK (max_songs_per_guest BETWEEN 1 AND 25),
  spotify_playlist_url TEXT NOT NULL DEFAULT '',
  dress_code TEXT NOT NULL DEFAULT 'Earth tones or casual chic — grass & camera friendly',
  contribution_bank_name TEXT NOT NULL DEFAULT '',
  contribution_account_number TEXT NOT NULL DEFAULT '',
  contribution_account_name TEXT NOT NULL DEFAULT '',
  contribution_amount_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.event_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  stage_key TEXT NOT NULL CHECK (
    stage_key IN (
      'before_arrival',
      'check_in',
      'introductions',
      'food',
      'team_reveal',
      'games',
      'awards',
      'closing'
    )
  ),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '',
  scheduled_time TEXT NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE (event_id, stage_key)
);

-- ----------------------------------------------------------------------------
-- 2. Guests, Identities & Private Organiser Fields
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  invite_code TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  rsvp_status TEXT NOT NULL DEFAULT 'pending' CHECK (rsvp_status IN ('pending', 'going', 'maybe', 'not_going')),
  dietary_note TEXT NOT NULL DEFAULT '',
  fun_fact TEXT NOT NULL DEFAULT '',
  contribution_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (contribution_status IN ('unpaid', 'partial', 'paid')),
  contribution_amount INT NOT NULL DEFAULT 0,
  contribution_note TEXT NOT NULL DEFAULT '',
  checked_in_at TIMESTAMPTZ,
  nickname TEXT NOT NULL DEFAULT '',
  nickname_draft TEXT NOT NULL DEFAULT '',
  secret_mission TEXT NOT NULL DEFAULT '',
  secret_mission_draft TEXT NOT NULL DEFAULT '',
  mission_locked BOOLEAN NOT NULL DEFAULT FALSE,
  mission_completed BOOLEAN NOT NULL DEFAULT FALSE,
  session_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, invite_code)
);

CREATE INDEX IF NOT EXISTS idx_event_guests_event ON public.event_guests(event_id);
CREATE INDEX IF NOT EXISTS idx_event_guests_norm_name ON public.event_guests(event_id, normalized_name);

-- ----------------------------------------------------------------------------
-- 3. Live Announcements
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT NOT NULL DEFAULT 'Organiser',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. Randomisation Engine: Teams, Pairings, Pools & History
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#143B2B',
  is_revealed BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES public.event_guests(id) ON DELETE CASCADE,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (event_id, guest_id)
);

CREATE TABLE IF NOT EXISTS public.pairing_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  round_number INT NOT NULL,
  label TEXT NOT NULL,
  group_size INT NOT NULL DEFAULT 2 CHECK (group_size BETWEEN 2 AND 6),
  is_revealed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pairing_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  round_id UUID NOT NULL REFERENCES public.pairing_rounds(id) ON DELETE CASCADE,
  group_index INT NOT NULL,
  guest_id UUID NOT NULL REFERENCES public.event_guests(id) ON DELETE CASCADE,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (round_id, guest_id)
);

CREATE TABLE IF NOT EXISTS public.assignment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  assignment_type TEXT NOT NULL CHECK (assignment_type IN ('teams', 'pairings', 'missions')),
  snapshot JSONB NOT NULL,
  created_by TEXT NOT NULL DEFAULT 'Organiser',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mission_pool (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.nickname_pool (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. Surprise Controller
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.surprises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  prompt TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'icebreaker' CHECK (category IN ('icebreaker', 'swap', 'mystery', 'music', 'challenge')),
  target_type TEXT NOT NULL DEFAULT 'all' CHECK (target_type IN ('all', 'random_guest', 'random_pair')),
  target_guest_ids UUID[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'completed', 'cancelled')),
  scheduled_for TIMESTAMPTZ,
  triggered_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. Pre-Event Playlist & Song Voting
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.song_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES public.event_guests(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  normalized_key TEXT NOT NULL,
  spotify_url TEXT NOT NULL DEFAULT '',
  spotify_track_id TEXT NOT NULL DEFAULT '',
  artwork_url TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('arrival', 'food', 'games', 'throwbacks', 'wind_down')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_song_unique_active
  ON public.song_submissions(event_id, normalized_key)
  WHERE status <> 'rejected';

CREATE TABLE IF NOT EXISTS public.song_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  song_id UUID NOT NULL REFERENCES public.song_submissions(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES public.event_guests(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (song_id, guest_id)
);

-- ----------------------------------------------------------------------------
-- 7. Admin Auth & Audit Logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'organiser',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('admin', 'guest', 'system')),
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7b. Park-Day Upgrades (Idempotent Alters + Overheard Quote Wall)
-- ----------------------------------------------------------------------------
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS park_spot_note TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS park_spot_map_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS bring_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS shared_album_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS include_spicy_prompts BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS leaderboard_visible BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS awards_voting_open BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS sync_version INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS dress_code TEXT NOT NULL DEFAULT 'Earth tones or casual chic — grass & camera friendly',
  ADD COLUMN IF NOT EXISTS contribution_bank_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contribution_account_number TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contribution_account_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contribution_amount_note TEXT NOT NULL DEFAULT '';

ALTER TABLE public.events
  ALTER COLUMN max_songs_per_guest SET DEFAULT 3;

ALTER TABLE public.song_submissions
  ADD COLUMN IF NOT EXISTS spotify_track_id TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS artwork_url TEXT NOT NULL DEFAULT '';

ALTER TABLE public.event_guests
  ADD COLUMN IF NOT EXISTS fun_fact TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.park_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  quote_text TEXT NOT NULL,
  said_by TEXT NOT NULL,
  submitted_by_guest_id UUID NOT NULL REFERENCES public.event_guests(id) ON DELETE CASCADE,
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_park_quotes_event ON public.park_quotes(event_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. Pass 2 Tables (Provisioned Now for Seamless Follow-up)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  slug TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  engine_type TEXT NOT NULL DEFAULT 'offline' CHECK (engine_type IN ('offline', 'digital_assisted')),
  vibe_tag TEXT NOT NULL DEFAULT 'fun' CHECK (vibe_tag IN ('fun', 'connection', 'spicy')),
  description TEXT NOT NULL DEFAULT '',
  format TEXT NOT NULL DEFAULT 'team',
  phone_involvement TEXT NOT NULL DEFAULT 'low',
  participant_count TEXT NOT NULL DEFAULT 'All guests',
  duration_minutes INT NOT NULL DEFAULT 15,
  instructions TEXT NOT NULL DEFAULT '',
  scoring_rules TEXT NOT NULL DEFAULT '',
  required_materials TEXT NOT NULL DEFAULT '',
  prompts JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed')),
  winner_summary TEXT NOT NULL DEFAULT '',
  round_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.game_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES public.event_guests(id) ON DELETE CASCADE,
  points INT NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed', 'cancelled')),
  hide_results_until_closed BOOLEAN NOT NULL DEFAULT TRUE,
  results_revealed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.poll_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  poll_id UUID NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  poll_id UUID NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES public.poll_options(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES public.event_guests(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (poll_id, guest_id)
);

CREATE TABLE IF NOT EXISTS public.awards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  winner_guest_id UUID REFERENCES public.event_guests(id) ON DELETE SET NULL,
  is_revealed BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.award_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  award_id UUID NOT NULL REFERENCES public.awards(id) ON DELETE CASCADE,
  voter_guest_id UUID NOT NULL REFERENCES public.event_guests(id) ON DELETE CASCADE,
  nominee_guest_id UUID NOT NULL REFERENCES public.event_guests(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (award_id, voter_guest_id)
);

ALTER TABLE public.games
  ADD COLUMN IF NOT EXISTS slug TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS engine_type TEXT NOT NULL DEFAULT 'offline',
  ADD COLUMN IF NOT EXISTS vibe_tag TEXT NOT NULL DEFAULT 'fun',
  ADD COLUMN IF NOT EXISTS prompts JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.game_sessions
  ADD COLUMN IF NOT EXISTS round_state JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.polls
  ADD COLUMN IF NOT EXISTS results_revealed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS public.photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES public.event_guests(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. Strict Row-Level Security (RLS)
-- ----------------------------------------------------------------------------
-- Note: Server Route Handlers use the server-only service role after verifying
-- signed HTTP-only cookies or Supabase admin auth. Direct anon/authenticated
-- PostgREST access is tightly restricted so PIN hashes, invite codes, private
-- missions, contributions, and unrevealed drafts NEVER leak via client queries.

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pairing_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pairing_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mission_pool ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nickname_pool ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surprises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.park_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.award_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;

-- Safe public read policies ONLY for non-sensitive Realtime subscriptions
DROP POLICY IF EXISTS "public_read_events" ON public.events;
CREATE POLICY "public_read_events" ON public.events
  FOR SELECT TO anon, authenticated USING (true);

-- Hide sensitive venue_gate_code from anon/authenticated PostgREST queries
REVOKE SELECT ON public.events FROM anon, authenticated;
GRANT SELECT (
  id, slug, name, tagline, event_date, venue_name, venue_address,
  venue_maps_url, park_spot_note, park_spot_map_url, bring_checklist,
  shared_album_url, active_stage_key, check_in_open, include_spicy_prompts,
  leaderboard_visible, awards_voting_open, sync_version, screen_down_active,
  screen_down_title, screen_down_instructions, screen_down_started_at,
  playlist_submissions_open, playlist_voting_open, max_songs_per_guest,
  spotify_playlist_url, dress_code, contribution_bank_name,
  contribution_account_number, contribution_account_name,
  contribution_amount_note, created_at
) ON public.events TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_stages" ON public.event_stages;
CREATE POLICY "public_read_stages" ON public.event_stages
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_announcements" ON public.announcements;
CREATE POLICY "public_read_announcements" ON public.announcements
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_revealed_teams" ON public.teams;
CREATE POLICY "public_read_revealed_teams" ON public.teams
  FOR SELECT TO anon, authenticated USING (is_revealed = true);

DROP POLICY IF EXISTS "public_read_revealed_team_members" ON public.team_members;
CREATE POLICY "public_read_revealed_team_members" ON public.team_members
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.teams t
      WHERE t.id = team_members.team_id AND t.is_revealed = true
    )
  );

DROP POLICY IF EXISTS "public_read_revealed_pairing_rounds" ON public.pairing_rounds;
CREATE POLICY "public_read_revealed_pairing_rounds" ON public.pairing_rounds
  FOR SELECT TO anon, authenticated USING (is_revealed = true);

DROP POLICY IF EXISTS "public_read_revealed_pairing_members" ON public.pairing_members;
CREATE POLICY "public_read_revealed_pairing_members" ON public.pairing_members
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.pairing_rounds r
      WHERE r.id = pairing_members.round_id AND r.is_revealed = true
    )
  );

DROP POLICY IF EXISTS "public_read_active_surprises" ON public.surprises;
CREATE POLICY "public_read_active_surprises" ON public.surprises
  FOR SELECT TO anon, authenticated USING (status = 'active');

DROP POLICY IF EXISTS "public_read_approved_songs" ON public.song_submissions;
CREATE POLICY "public_read_approved_songs" ON public.song_submissions
  FOR SELECT TO anon, authenticated USING (status = 'approved');

DROP POLICY IF EXISTS "public_read_song_votes" ON public.song_votes;
CREATE POLICY "public_read_song_votes" ON public.song_votes
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_visible_park_quotes" ON public.park_quotes;
CREATE POLICY "public_read_visible_park_quotes" ON public.park_quotes
  FOR SELECT TO anon, authenticated USING (is_hidden = false);

DROP POLICY IF EXISTS "public_read_game_scores" ON public.game_scores;
CREATE POLICY "public_read_game_scores" ON public.game_scores
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_open_polls" ON public.polls;
CREATE POLICY "public_read_open_polls" ON public.polls
  FOR SELECT TO anon, authenticated USING (status IN ('open', 'closed'));

DROP POLICY IF EXISTS "public_read_poll_options" ON public.poll_options;
CREATE POLICY "public_read_poll_options" ON public.poll_options
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.polls p
      WHERE p.id = poll_options.poll_id AND p.status IN ('open', 'closed')
    )
  );

DROP POLICY IF EXISTS "public_read_revealed_awards" ON public.awards;
CREATE POLICY "public_read_revealed_awards" ON public.awards
  FOR SELECT TO anon, authenticated USING (is_revealed = true);

-- Explicitly allow authenticated admins to read their own admin_users row
DROP POLICY IF EXISTS "admin_read_self" ON public.admin_users;
CREATE POLICY "admin_read_self" ON public.admin_users
  FOR SELECT TO authenticated USING (id = auth.uid());

-- All other tables (event_guests, assignment_history, mission_pool,
-- nickname_pool, activity_logs, Pass 2 private tables) have RLS enabled with
-- NO public/anon SELECT/INSERT/UPDATE/DELETE policies so every access must go
-- through validated server-side handlers.

-- ----------------------------------------------------------------------------
-- 10. Supabase Realtime Publication (Safe Event Broadcasts)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE
      public.events,
      public.event_stages,
      public.announcements,
      public.teams,
      public.team_members,
      public.pairing_rounds,
      public.pairing_members,
      public.surprises,
      public.song_submissions,
      public.song_votes,
      public.park_quotes,
      public.game_scores,
      public.polls,
      public.poll_options,
      public.awards;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ----------------------------------------------------------------------------
-- 11. Production Clean Seed (Single Flux Babies Event + Stages + Templates)
--     Note: Personal demo crew names/PINs live ONLY in src/lib/data/demo-seed.ts.
--     Add your real invited guests via /admin once deployed.
-- ----------------------------------------------------------------------------
INSERT INTO public.events (
  id,
  slug,
  name,
  tagline,
  event_date,
  venue_name,
  venue_address,
  venue_maps_url,
  venue_gate_code,
  bring_checklist,
  active_stage_key,
  check_in_open,
  playlist_submissions_open,
  playlist_voting_open,
  max_songs_per_guest
)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'flux-babies-2026',
  'Flux Babies',
  'Our end-of-year picnic at Ndubuisi Kanu Park — good food, secret playlist, games, and zero stress.',
  '2026-12-23T12:00:00+01:00',
  'Ndubuisi Kanu Park',
  'Alausa, Ikeja, Lagos',
  'https://maps.google.com/?q=Ndubuisi+Kanu+Park+Ikeja+Lagos',
  'NKPARK-2312',
  '["Picnic mat or foldable chair", "Portable fan / sunglasses", "Power bank (keep phone charged for QR)", "Your best energy — zero work stress"]'::jsonb,
  'before_arrival',
  FALSE,
  TRUE,
  FALSE,
  3
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.event_stages (event_id, stage_key, title, subtitle, instructions, scheduled_time, sort_order)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'before_arrival', 'Before Arrival', 'Pre-picnic prep', 'Confirm your RSVP, drop 1 secret fun fact for games, and add 3 secret songs to the playlist before Dec 23.', 'Before Dec 23', 1),
  ('11111111-1111-4111-8111-111111111111', 'check_in', 'Park Check-In', 'Ndubuisi Kanu Park · 12:00 PM', 'Find the organiser at the picnic spot and scan the Park Gate QR code to unlock your secret mission.', '12:00 PM', 2),
  ('11111111-1111-4111-8111-111111111111', 'introductions', 'Warm-Up & Intros', 'Break the ice', 'Pair up with someone you do not talk to every day. Ask two bold questions, then lock in.', '12:45 PM', 3),
  ('11111111-1111-4111-8111-111111111111', 'food', 'Food & Playlist', 'Chop life', 'Grab your plate, argue peacefully about Jollof vs Fried Rice, and let the playlist run.', '1:30 PM', 4),
  ('11111111-1111-4111-8111-111111111111', 'team_reveal', 'Team Reveal', 'Squad up', 'Check your screen to see your squad, pick a war cry, and meet your teammates.', '2:30 PM', 5),
  ('11111111-1111-4111-8111-111111111111', 'games', 'Games & Challenges', 'Bragging rights on the line', 'Follow the live challenge instructions, then put your phone down and play.', '3:00 PM', 6),
  ('11111111-1111-4111-8111-111111111111', 'awards', 'Awards & Crownings', 'Give flowers', 'Superlatives, secret mission reveals, and official bragging rights.', '4:45 PM', 7),
  ('11111111-1111-4111-8111-111111111111', 'closing', 'Golden Hour Wind-Down', 'Memories locked', 'Group photos, wind-down tunes, and safe journeys home.', '5:30 PM', 8)
ON CONFLICT (event_id, stage_key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 10. Single-Query Guest Bundle RPC (Collapses ~19 PostgREST calls into 1)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_guest_bundle(p_event_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH target_event AS (
    SELECT *
    FROM public.events
    WHERE (p_event_id IS NOT NULL AND id = p_event_id)
       OR p_event_id IS NULL
    ORDER BY created_at ASC
    LIMIT 1
  )
  SELECT jsonb_build_object(
    'event', to_jsonb(e),
    'stages', COALESCE((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.sort_order ASC) FROM public.event_stages s WHERE s.event_id = e.id), '[]'::jsonb),
    'guests', COALESCE((SELECT jsonb_agg(to_jsonb(g)) FROM public.event_guests g WHERE g.event_id = e.id), '[]'::jsonb),
    'announcements', COALESCE((SELECT jsonb_agg(to_jsonb(a)) FROM public.announcements a WHERE a.event_id = e.id), '[]'::jsonb),
    'teams', COALESCE((SELECT jsonb_agg(to_jsonb(t) ORDER BY t.sort_order ASC) FROM public.teams t WHERE t.event_id = e.id), '[]'::jsonb),
    'team_members', COALESCE((SELECT jsonb_agg(to_jsonb(tm)) FROM public.team_members tm WHERE tm.event_id = e.id), '[]'::jsonb),
    'pairing_rounds', COALESCE((SELECT jsonb_agg(to_jsonb(pr)) FROM public.pairing_rounds pr WHERE pr.event_id = e.id), '[]'::jsonb),
    'pairing_members', COALESCE((SELECT jsonb_agg(to_jsonb(pm)) FROM public.pairing_members pm WHERE pm.event_id = e.id), '[]'::jsonb),
    'surprises', COALESCE((SELECT jsonb_agg(to_jsonb(sp)) FROM public.surprises sp WHERE sp.event_id = e.id), '[]'::jsonb),
    'songs', COALESCE((SELECT jsonb_agg(to_jsonb(sg)) FROM public.song_submissions sg WHERE sg.event_id = e.id), '[]'::jsonb),
    'games', COALESCE((SELECT jsonb_agg(to_jsonb(gm)) FROM public.games gm WHERE gm.event_id = e.id), '[]'::jsonb),
    'game_sessions', COALESCE((SELECT jsonb_agg(to_jsonb(gs)) FROM public.game_sessions gs WHERE gs.event_id = e.id AND gs.status = 'active'), '[]'::jsonb),
    'game_scores', COALESCE((SELECT jsonb_agg(to_jsonb(sc)) FROM public.game_scores sc WHERE sc.event_id = e.id), '[]'::jsonb),
    'polls', COALESCE((SELECT jsonb_agg(to_jsonb(pl)) FROM public.polls pl WHERE pl.event_id = e.id), '[]'::jsonb),
    'poll_options', COALESCE((SELECT jsonb_agg(to_jsonb(po)) FROM public.poll_options po WHERE po.event_id = e.id), '[]'::jsonb),
    'votes', COALESCE((SELECT jsonb_agg(to_jsonb(v)) FROM public.votes v WHERE v.event_id = e.id), '[]'::jsonb),
    'awards', COALESCE((SELECT jsonb_agg(to_jsonb(aw) ORDER BY aw.sort_order ASC) FROM public.awards aw WHERE aw.event_id = e.id), '[]'::jsonb),
    'award_votes', COALESCE((SELECT jsonb_agg(to_jsonb(av)) FROM public.award_votes av WHERE av.event_id = e.id), '[]'::jsonb)
  )
  FROM target_event e;
$$;

REVOKE ALL ON FUNCTION public.get_guest_bundle(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_guest_bundle(UUID) TO service_role;
