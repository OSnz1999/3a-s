-- ============================================================================
-- ADD EMAIL TO PROFILES TABLE
-- ============================================================================
-- This allows searching for friends by email address
-- ============================================================================

-- Add email column to profiles table
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS email TEXT;

-- Update existing profiles with email from auth.users
UPDATE profiles
SET email = auth.users.email
FROM auth.users
WHERE profiles.id = auth.users.id
AND profiles.email IS NULL;

-- Create a trigger to auto-set email on profile creation
CREATE OR REPLACE FUNCTION set_profile_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  NEW.email := (SELECT email FROM auth.users WHERE id = NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_profile_email_trigger ON profiles;

CREATE TRIGGER set_profile_email_trigger
BEFORE INSERT OR UPDATE ON profiles
FOR EACH ROW
EXECUTE FUNCTION set_profile_email();

-- ============================================================================
-- Now friends can be searched by:
-- - display_name
-- - email
-- ============================================================================
