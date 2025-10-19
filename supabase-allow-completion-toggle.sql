-- ============================================================================
-- ALLOW COMPLETION TOGGLING AFTER CHECK-IN
-- ============================================================================
-- This allows users to mark tasks as completed throughout the day,
-- even after they've checked in
-- ============================================================================

-- Step 1: Drop the old trigger that blocks ALL updates when checked in
DROP TRIGGER IF EXISTS prevent_action_updates_on_checked_in ON actions;
DROP FUNCTION IF EXISTS prevent_checked_in_updates();

-- Step 2: Create a new trigger that only blocks TITLE changes when checked in
CREATE OR REPLACE FUNCTION prevent_title_updates_on_checked_in()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Allow completion toggles, but block title changes
  IF (SELECT state FROM days WHERE id = NEW.day_id) = 'checked_in' THEN
    -- If title is being changed, block it
    IF OLD.title IS DISTINCT FROM NEW.title THEN
      RAISE EXCEPTION 'Cannot modify action titles for checked-in days';
    END IF;
    -- If note is being changed, block it
    IF OLD.note IS DISTINCT FROM NEW.note THEN
      RAISE EXCEPTION 'Cannot modify action notes for checked-in days';
    END IF;
    -- Completion changes are allowed - don't raise exception
  END IF;
  RETURN NEW;
END;
$$;

-- Step 3: Create new trigger with better name
CREATE TRIGGER prevent_title_updates_on_checked_in
BEFORE UPDATE ON actions
FOR EACH ROW
EXECUTE FUNCTION prevent_title_updates_on_checked_in();

-- Step 4: Update RLS policy to allow completion updates
-- Drop old policy
DROP POLICY IF EXISTS "Users can update own draft actions" ON actions;

-- Create new policy that allows completion updates even after check-in
CREATE POLICY "Users can update own actions"
  ON actions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM days
      WHERE days.id = actions.day_id
        AND days.user_id = auth.uid()
    )
  );

-- Step 5: Also need to update days RLS to allow score updates
DROP POLICY IF EXISTS "Users can update own draft days" ON days;

CREATE POLICY "Users can update own days"
  ON days FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================================
-- DONE! Now users can:
-- ✅ Toggle completion anytime (before or after check-in)
-- ✅ Score updates in real-time
-- ❌ Can't edit titles after check-in (accountability)
-- ❌ Can't edit notes after check-in
-- ============================================================================
