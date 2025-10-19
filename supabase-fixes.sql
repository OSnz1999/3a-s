-- ============================================================================
-- FIXES FOR AUTHENTICATION AND PROFILE ISSUES
-- ============================================================================
-- Run this SQL to fix sign-in and profile creation issues
-- ============================================================================

-- Fix 1: Allow users to insert their own profile (fallback if trigger doesn't work)
-- This policy was missing from the original schema
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Fix 2: Ensure the trigger exists and works correctly
-- Create the function to auto-create profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, tz)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'tz', 'UTC')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop and recreate the trigger to ensure it works
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Fix 3: Disable email confirmation for easier testing (OPTIONAL)
-- Uncomment the line below if you want to disable email confirmation
-- This allows users to sign in immediately without confirming their email
-- You can enable it later in Supabase Dashboard > Authentication > Settings

-- Note: This is a dashboard setting, not SQL. To disable email confirmation:
-- 1. Go to Supabase Dashboard
-- 2. Navigate to Authentication > Settings
-- 3. Under "Email Auth" section
-- 4. Toggle OFF "Enable email confirmations"

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check if the trigger exists
SELECT 
  trigger_name, 
  event_manipulation, 
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- Check profiles table policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'profiles';

-- ============================================================================
-- After running this:
-- 1. Restart your dev server
-- 2. Try signing up with a NEW email
-- 3. If you have old accounts without profiles, they will auto-create on sign-in
-- ============================================================================
