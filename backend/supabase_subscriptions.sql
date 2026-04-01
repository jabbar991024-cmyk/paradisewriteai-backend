-- Supabase SQL script to create user_subscriptions table

-- This table will store the subscription details for paid users.
-- Assuming you already have an 'users' table, or this acts as standalone depending on your auth setup.

CREATE TABLE public.user_subscriptions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL, -- Assuming Supabase Auth UUID, change to TEXT if you use custom string IDs
    email TEXT NOT NULL,
    plan_type TEXT NOT NULL CHECK (plan_type IN ('Free', 'Pro', 'Premium')),
    subscription_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    subscription_end_date TIMESTAMP WITH TIME ZONE, -- Optional: calculate based on month/year
    current_status TEXT NOT NULL DEFAULT 'Active' CHECK (current_status IN ('Active', 'Canceled', 'Pending', 'Expired')),
    payment_method TEXT DEFAULT 'PayPal',
    transaction_id TEXT, -- To manually verify PayPal transactions if needed
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add a trigger to automatically update the 'updated_at' timestamp
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_subscriptions_modtime
BEFORE UPDATE ON public.user_subscriptions
FOR EACH ROW
EXECUTE FUNCTION update_modified_column();

-- Optional: Create an index for faster lookups by user_id
CREATE INDEX idx_user_subscriptions_user_id ON public.user_subscriptions(user_id);
CREATE INDEX idx_user_subscriptions_email ON public.user_subscriptions(email);

-- Row Level Security (RLS) setup (Optional but recommended)
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own subscription data
CREATE POLICY "Users can view own subscription" 
ON public.user_subscriptions 
FOR SELECT 
USING (auth.uid() = user_id);

-- Only admins/backend service role should be able to insert/update subscriptions
-- Make sure to use the service_role key when interacting from your Node.js backend
