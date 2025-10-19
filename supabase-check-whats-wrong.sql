-- ============================================================================
-- CHECK WHAT'S WRONG WITH THE DATA
-- ============================================================================
-- Run these queries to see the actual values
-- ============================================================================

-- Query 1: Check what's in public_day_mirror RIGHT NOW
SELECT 
  display_name,
  local_date,
  score,
  completed_count,
  checked_in_at
FROM public_day_mirror
WHERE local_date = CURRENT_DATE
ORDER BY checked_in_at DESC;

-- Query 2: Check what's in the days table (should have correct values)
SELECT 
  p.display_name,
  d.local_date,
  d.state,
  d.score,
  d.completed_count,
  d.checked_in_at
FROM days d
INNER JOIN profiles p ON d.user_id = p.id
WHERE d.local_date = CURRENT_DATE
ORDER BY d.checked_in_at DESC;

-- Query 3: Check what's in actions table (completed status)
SELECT 
  p.display_name,
  d.local_date,
  a.idx,
  a.title,
  a.completed
FROM actions a
INNER JOIN days d ON a.day_id = d.id
INNER JOIN profiles p ON d.user_id = p.id
WHERE d.local_date = CURRENT_DATE
ORDER BY p.display_name, a.idx;

-- ============================================================================
-- INTERPRETATION:
-- 
-- If Query 1 shows score=0, completed_count=0 BUT
-- Query 2 shows score=100, completed_count=3 AND
-- Query 3 shows completed=true for all actions
-- 
-- THEN: The mirror is out of sync with the actual data
-- 
-- FIX: Run the update below
-- ============================================================================

-- FIX: Update mirror with actual values from days table
UPDATE public_day_mirror pdm
SET 
  score = d.score,
  completed_count = d.completed_count
FROM days d
WHERE pdm.user_id = d.user_id
  AND pdm.local_date = d.local_date
  AND d.local_date = CURRENT_DATE;

-- Verify the fix
SELECT 
  display_name,
  local_date,
  score,
  completed_count
FROM public_day_mirror
WHERE local_date = CURRENT_DATE;
