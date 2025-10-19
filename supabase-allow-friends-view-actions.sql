-- ============================================================================
-- ALLOW FRIENDS TO VIEW CHECKED-IN DAY ACTIONS
-- ============================================================================
-- This allows friends to see the actions from checked-in days
-- ============================================================================

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Friends can view checked-in day actions" ON actions;

-- Create policy to allow friends to see actions from checked-in days
CREATE POLICY "Friends can view checked-in day actions"
  ON actions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM days
      WHERE days.id = actions.day_id
        AND days.state = 'checked_in'
        AND (
          days.user_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM friendships
            WHERE status = 'accepted'
              AND ((a = auth.uid() AND b = days.user_id) OR (b = auth.uid() AND a = days.user_id))
          )
        )
    )
  );

-- Verify the policy
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'actions'
  AND policyname = 'Friends can view checked-in day actions';

-- ============================================================================
-- This allows:
-- 1. Users to see their own actions (any state)
-- 2. Friends to see actions from checked-in days only
-- 
-- After running this:
-- - Friend history calendars will show actions ✅
-- - Modal will display the 3 actions with completion status ✅
-- ============================================================================
