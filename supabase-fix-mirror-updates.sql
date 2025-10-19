-- ============================================================================
-- FIX: Allow users to update their own mirror entries
-- ============================================================================
-- The public_day_mirror table needs an UPDATE policy
-- Currently it only has SELECT policy, blocking updates from client
-- ============================================================================

-- Drop existing policies on public_day_mirror
DROP POLICY IF EXISTS "Authenticated users can view public days" ON public_day_mirror;

-- Recreate SELECT policy
CREATE POLICY "Authenticated users can view public days"
  ON public_day_mirror FOR SELECT
  USING (auth.role() = 'authenticated');

-- Add UPDATE policy so users can update their own mirror entries
CREATE POLICY "Users can update own mirror entries"
  ON public_day_mirror FOR UPDATE
  USING (auth.uid() = user_id);

-- Verify policies
SELECT 
  schemaname, 
  tablename, 
  policyname, 
  cmd
FROM pg_policies
WHERE tablename = 'public_day_mirror';

-- ============================================================================
-- This fixes the issue where:
-- 1. User toggles completion after check-in
-- 2. days table updates ✅
-- 3. public_day_mirror update fails ❌ (no policy)
-- 4. Friends see stale data
-- 
-- After this fix:
-- 1. User toggles completion after check-in
-- 2. days table updates ✅
-- 3. public_day_mirror updates ✅ (policy allows it)
-- 4. Friends see current data ✅
-- ============================================================================
