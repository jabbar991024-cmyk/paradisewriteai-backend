-- Supabase SQL script to create the 'users' table

-- This table will store user authentication details for ParadiseWriteAI.
-- Note: Supabase provides a built-in 'auth.users' table, but since we are migrating
-- a custom email/password implementation, we will create our own public 'users' table
-- to match the existing SQLite structure perfectly.

CREATE TABLE public.users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL, -- Storing the bcrypt hashed password
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Optional: Create an index for faster lookups by email during login
CREATE INDEX idx_users_email ON public.users(email);

-- Row Level Security (RLS) setup (Optional but recommended)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own data
CREATE POLICY "Users can view own data" 
ON public.users 
FOR SELECT 
USING (auth.uid() = id);

-- For simple integration via our custom backend, we can allow the backend service key to bypass RLS,
-- or we can use the anon key and create policies allowing inserts/selects for unauthenticated users 
-- (since our backend handles the bcrypt logic and verification).

CREATE POLICY "Allow public insert for signup" ON public.users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public select for login" ON public.users FOR SELECT USING (true);
