-- Run this in your Supabase SQL Editor to create the candidates table
-- with all the fields required for the employee/candidate storage.

CREATE TABLE IF NOT EXISTS candidates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    location TEXT,
    role TEXT NOT NULL,
    company TEXT,
    experience TEXT,
    education TEXT,
    skills TEXT,
    linkedin_url TEXT,
    match_score INTEGER DEFAULT 0,
    status TEXT DEFAULT 'New',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add columns to existing table if they don't exist already
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS linkedin_url TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS education TEXT;

-- Enable Row Level Security
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

-- Create a policy that allows anyone to read/write for this demo
-- In a production app, you would restrict this to authenticated users
-- Drop an existing policy with the same name (won't error if missing)
DROP POLICY IF EXISTS "Public Access" ON candidates;
CREATE POLICY "Public Access" ON candidates FOR ALL USING (true) WITH CHECK (true);

-- Jobs table for posting new job opportunities
CREATE TABLE IF NOT EXISTS jobs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    department TEXT,
    location TEXT,
    employment_type TEXT,
    salary_min TEXT,
    salary_max TEXT,
    description TEXT,
    status TEXT DEFAULT 'Published',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security for jobs
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
-- ensure policy can be recreated without conflict
DROP POLICY IF EXISTS "Public Access" ON jobs;
CREATE POLICY "Public Access" ON jobs FOR ALL USING (true) WITH CHECK (true);

-- Helpful index for jobs
CREATE INDEX IF NOT EXISTS idx_jobs_title ON jobs (title);
