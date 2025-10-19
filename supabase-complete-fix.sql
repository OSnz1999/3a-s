-- ============================================================================
-- COMPLETE FIX: Auto-create profiles on signup with email confirmation
-- ============================================================================
-- This ensures profiles are created automatically when users confirm email
-- ============================================================================

-- Step 1: Drop existing trigger and function if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Step 2: Create improved function with better error handling
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insert profile for new user
  INSERT INTO public.profiles (id, display_name, tz, photo_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'tz', 'UTC'),
    NULL
  )
  ON CONFLICT (id) DO UPDATE
  SET 
    display_name = COALESCE(EXCLUDED.display_name, profiles.display_name),
    tz = COALESCE(EXCLUDED.tz, profiles.tz);
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the user creation
    RAISE WARNING 'Error creating profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Step 3: Create trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Step 4: Also handle email confirmation (if user was created but not confirmed)
CREATE OR REPLACE FUNCTION public.handle_user_confirmed()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Check if profile exists, if not create it
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = NEW.id) THEN
    INSERT INTO public.profiles (id, display_name, tz, photo_url)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'display_name', 'User'),
      COALESCE(NEW.raw_user_meta_data->>'tz', 'UTC'),
      NULL
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Error in handle_user_confirmed for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Create trigger for email confirmation
DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.handle_user_confirmed();

-- Step 5: Fix existing users who don't have profiles
-- This will create profiles for any users that exist in auth.users but not in profiles
INSERT INTO public.profiles (id, display_name, tz)
SELECT 
  u.id,
  COALESCE(u.raw_user_meta_data->>'display_name', 'User'),
  COALESCE(u.raw_user_meta_data->>'tz', 'UTC')
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Step 6: Verify setup
SELECT 
  'Trigger created: ' || trigger_name as status
FROM information_schema.triggers
WHERE trigger_name IN ('on_auth_user_created', 'on_auth_user_confirmed');

SELECT 
  'Users without profiles: ' || COUNT(*)::text as status
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
WHERE p.id IS NULL;

-- ============================================================================
-- DONE! This will:
-- 1. Create profiles automatically on signup
-- 2. Create profiles when email is confirmed (fallback)
-- 3. Fix any existing users without profiles
-- ============================================================================
