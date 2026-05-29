-- SQL commands to setup the database tables and permissions in Supabase.
-- Copy and paste this entirely into the Supabase SQL Editor and click "RUN".

-- 1. Create the system_settings table to store the global app state
CREATE TABLE IF NOT EXISTS public.system_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Grant general permissions to standard roles
GRANT ALL ON TABLE public.system_settings TO anon, authenticated, service_role;

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- 4. Remove any existing overlapping policies
DROP POLICY IF EXISTS "Allow all access to system_settings" ON public.system_settings;

-- 5. Create a permissive policy that allows read/write for all users 
-- (Since this is the settings panel, and we haven't implemented full Auth yet)
CREATE POLICY "Allow all access to system_settings"
ON public.system_settings
FOR ALL
TO public, anon, authenticated
USING (true)
WITH CHECK (true);
