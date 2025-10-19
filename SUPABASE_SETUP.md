# Supabase Setup Guide

This guide provides the complete SQL schema for setting up the 3A MVP application.

## Prerequisites

1. Create a Supabase project at https://supabase.com
2. Copy your project URL and anon key
3. Create a `.env` file in the root directory (copy from `.env.example`)

## Database Schema

Run the following SQL in your Supabase SQL Editor (in order):

### 1. Enable UUID Extension

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

### 2. Create Tables

```sql
-- Profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  photo_url TEXT,
  tz TEXT NOT NULL DEFAULT 'UTC',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Days table
CREATE TABLE days (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  local_date DATE NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('draft', 'checked_in')) DEFAULT 'draft',
  completed_count INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  checked_in_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, local_date)
);

-- Actions table
CREATE TABLE actions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  day_id UUID NOT NULL REFERENCES days(id) ON DELETE CASCADE,
  idx INTEGER NOT NULL CHECK (idx >= 1 AND idx <= 3),
  title TEXT NOT NULL DEFAULT '',
  note TEXT,
  completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(day_id, idx)
);

-- Friendships table
CREATE TABLE friendships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  a UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  b UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'blocked')) DEFAULT 'pending',
  since TIMESTAMPTZ DEFAULT NOW(),
  CHECK (a < b),
  UNIQUE(a, b)
);

-- Public day mirror table
CREATE TABLE public_day_mirror (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  local_date DATE NOT NULL,
  score INTEGER NOT NULL,
  completed_count INTEGER NOT NULL,
  display_name TEXT NOT NULL,
  photo_url TEXT,
  tz TEXT NOT NULL,
  checked_in_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 3. Create Indexes

```sql
-- Indexes for better query performance
CREATE INDEX idx_days_user_date ON days(user_id, local_date);
CREATE INDEX idx_days_state ON days(state);
CREATE INDEX idx_actions_day ON actions(day_id);
CREATE INDEX idx_friendships_a ON friendships(a);
CREATE INDEX idx_friendships_b ON friendships(b);
CREATE INDEX idx_friendships_status ON friendships(status);
CREATE INDEX idx_public_day_mirror_user_date ON public_day_mirror(user_id, local_date);
CREATE INDEX idx_public_day_mirror_date ON public_day_mirror(local_date);
```

### 4. Row Level Security (RLS) Policies

```sql
-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE days ENABLE ROW LEVEL SECURITY;
ALTER TABLE actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public_day_mirror ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read their own profile and minimal public fields of others
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Authenticated users can view public profiles"
  ON profiles FOR SELECT
  USING (auth.role() = 'authenticated');

-- Days: Users can read/write their own draft days; friends can read checked-in days
CREATE POLICY "Users can view own days"
  ON days FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own days"
  ON days FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own draft days"
  ON days FOR UPDATE
  USING (auth.uid() = user_id AND state = 'draft');

CREATE POLICY "Friends can view checked-in days"
  ON days FOR SELECT
  USING (
    state = 'checked_in' AND
    EXISTS (
      SELECT 1 FROM friendships
      WHERE status = 'accepted'
        AND ((a = auth.uid() AND b = user_id) OR (b = auth.uid() AND a = user_id))
    )
  );

-- Actions: Users can read/write actions for their own days
CREATE POLICY "Users can view own actions"
  ON actions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM days
      WHERE days.id = actions.day_id
        AND days.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own actions"
  ON actions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM days
      WHERE days.id = actions.day_id
        AND days.user_id = auth.uid()
        AND days.state = 'draft'
    )
  );

CREATE POLICY "Users can update own draft actions"
  ON actions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM days
      WHERE days.id = actions.day_id
        AND days.user_id = auth.uid()
        AND days.state = 'draft'
    )
  );

-- Friendships: Users can view and manage their own friendships
CREATE POLICY "Users can view own friendships"
  ON friendships FOR SELECT
  USING (auth.uid() = a OR auth.uid() = b);

CREATE POLICY "Users can create friendships"
  ON friendships FOR INSERT
  WITH CHECK (auth.uid() = a OR auth.uid() = b);

CREATE POLICY "Users can update own friendships"
  ON friendships FOR UPDATE
  USING (auth.uid() = a OR auth.uid() = b);

-- Public day mirror: Authenticated users can read; writes only via RPC
CREATE POLICY "Authenticated users can view public days"
  ON public_day_mirror FOR SELECT
  USING (auth.role() = 'authenticated');
```

### 5. Check-In RPC Function

```sql
CREATE OR REPLACE FUNCTION check_in(
  p_user_id UUID,
  p_local_date DATE
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_day_id UUID;
  v_completed_count INTEGER;
  v_score INTEGER;
  v_action_count INTEGER;
  v_display_name TEXT;
  v_photo_url TEXT;
  v_tz TEXT;
  v_now TIMESTAMPTZ := NOW();
  v_mirror_id TEXT;
BEGIN
  -- Verify caller is the owner
  IF auth.uid() != p_user_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Get day
  SELECT id INTO v_day_id
  FROM days
  WHERE user_id = p_user_id
    AND local_date = p_local_date
    AND state = 'draft';

  IF v_day_id IS NULL THEN
    RAISE EXCEPTION 'Day not found or already checked in';
  END IF;

  -- Validate three actions exist with titles
  SELECT COUNT(*) INTO v_action_count
  FROM actions
  WHERE day_id = v_day_id
    AND title IS NOT NULL
    AND title != '';

  IF v_action_count != 3 THEN
    RAISE EXCEPTION 'All three actions must have titles';
  END IF;

  -- Calculate completed count
  SELECT COUNT(*) INTO v_completed_count
  FROM actions
  WHERE day_id = v_day_id
    AND completed = true;

  -- Calculate score
  v_score := ROUND((v_completed_count::NUMERIC / 3) * 100);

  -- Update day
  UPDATE days
  SET state = 'checked_in',
      completed_count = v_completed_count,
      score = v_score,
      checked_in_at = v_now
  WHERE id = v_day_id;

  -- Get profile info
  SELECT display_name, photo_url, tz INTO v_display_name, v_photo_url, v_tz
  FROM profiles
  WHERE id = p_user_id;

  -- Upsert to public_day_mirror
  v_mirror_id := p_user_id::TEXT || '_' || p_local_date::TEXT;
  
  INSERT INTO public_day_mirror (
    id, user_id, local_date, score, completed_count,
    display_name, photo_url, tz, checked_in_at
  )
  VALUES (
    v_mirror_id, p_user_id, p_local_date, v_score, v_completed_count,
    v_display_name, v_photo_url, v_tz, v_now
  )
  ON CONFLICT (id) DO UPDATE
  SET score = EXCLUDED.score,
      completed_count = EXCLUDED.completed_count,
      checked_in_at = EXCLUDED.checked_in_at;

  RETURN json_build_object(
    'success', true,
    'score', v_score,
    'completed_count', v_completed_count
  );
END;
$$;
```

### 6. Trigger to Prevent Updates to Checked-In Days

```sql
-- Function to block updates on checked-in days
CREATE OR REPLACE FUNCTION prevent_checked_in_updates()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (SELECT state FROM days WHERE id = NEW.day_id) = 'checked_in' THEN
    RAISE EXCEPTION 'Cannot modify actions for checked-in days';
  END IF;
  RETURN NEW;
END;
$$;

-- Trigger on actions table
CREATE TRIGGER prevent_action_updates_on_checked_in
BEFORE UPDATE ON actions
FOR EACH ROW
EXECUTE FUNCTION prevent_checked_in_updates();
```

## Environment Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Fill in your Supabase credentials:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

## Testing the Setup

1. Sign up with a new account
2. The app should create your profile automatically
3. Navigate to `/today` to create your first day
4. Add three actions and check in
5. Test friend requests and the feed in `/friends` and `/profile`

## Notes

- **Timezones**: The app uses the user's timezone to determine "today"
- **RLS**: All data access is protected by Row Level Security
- **Check-In**: Once a day is checked in, it cannot be modified
- **Friendships**: The `a < b` constraint ensures no duplicate friendships
- **Public Mirror**: Only checked-in days appear in the friends feed
