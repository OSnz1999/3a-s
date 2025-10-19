-- ============================================================================
-- DIAGNOSTIC: Check public_day_mirror status
-- ============================================================================
-- Run these queries to see what's in the mirror table
-- ============================================================================

-- Query 1: Check all data in public_day_mirror
SELECT uld now see the updated score
  id,
  display_name,
  local_date,
  score,
  completed_count,
  checked_in_at,
  created_at
FROM public_day_mirror
ORDER BY checked_in_at DESC;

-- Query 2: Check if days are checked in but NOT in mirror
SELECT 
  d.id as day_id,
  d.user_id,
  p.display_name,
  d.local_date,
  d.state,
  d.score,
  d.completed_count,
  d.checked_in_at,
  CASE 
    WHEN pdm.id IS NULL THEN '❌ NOT IN MIRROR'
    ELSE '✅ IN MIRROR'
  END as mirror_status
FROM days d
LEFT JOIN profiles p ON d.user_id = p.id
LEFT JOIN public_day_mirror pdm ON pdm.user_id = d.user_id AND pdm.local_date = d.local_date
WHERE d.state = 'checked_in'
ORDER BY d.checked_in_at DESC;

-- Query 3: Check if RPC function exists
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_name = 'check_in'
  AND routine_schema = 'public';

-- Query 4: Get today's date for your timezone
-- Replace 'America/New_York' with your actual timezone
SELECT 
  NOW() as current_time_utc,
  NOW() AT TIME ZONE 'Pacific/Auckland' as current_time_your_tz,
  (NOW() AT TIME ZONE 'Pacific/Auckland')::date as local_date;

-- ============================================================================
-- INTERPRETATION:
-- 
-- Query 1: Shows what's actually in the mirror
--   - If empty, check_in isn't populating it
--
-- Query 2: Shows checked-in days and if they're in mirror
--   - If "❌ NOT IN MIRROR", the RPC isn't working
--
-- Query 3: Checks if check_in function exists
--   - If no results, need to run supabase-schema.sql
--
-- Query 4: Helps verify timezone and date matching
--   - Make sure local_date matches what the app uses
-- ============================================================================
