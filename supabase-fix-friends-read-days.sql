-- ============================================================================
-- PROPER FIX: Let Friends read checked-in days directly
-- ============================================================================
-- Instead of using the mirror table, let friends read from days table directly
-- This ensures data is always up-to-date (single source of truth)
-- ============================================================================

-- The "Friends can view checked-in days" policy should already exist
-- But let's verify and recreate it to be sure

-- Drop if exists
DROP POLICY IF EXISTS "Friends can view checked-in days" ON days;

-- Recreate the policy to allow friends to read checked-in days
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

-- Verify the policy exists
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'days'
  AND policyname = 'Friends can view checked-in days';

-- ============================================================================
-- EXPLANATION:
-- 
-- Before: Friends page read from public_day_mirror (stale/cached)
-- After: Friends page reads from days table (always current)
-- 
-- Why this is better:
-- 1. Single source of truth (days table)
-- 2. No sync issues
-- 3. Real-time updates
-- 4. Simpler architecture
-- 
-- The public_day_mirror table can now be deprecated or used only for
-- analytics/reporting purposes, not for the live feed.
-- ============================================================================
