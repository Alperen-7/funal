-- Arkadaşlık & Market Paylaşımı için Supabase tablo/kolon migrasyonu
CREATE TABLE IF NOT EXISTS public.mt_friendships (
  id TEXT PRIMARY KEY,
  requester TEXT NOT NULL,
  recipient TEXT NOT NULL,
  requester_friend_id TEXT,
  recipient_friend_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mt_friendships_requester ON public.mt_friendships (requester);
CREATE INDEX IF NOT EXISTS idx_mt_friendships_recipient ON public.mt_friendships (recipient);

ALTER TABLE public.mt_products ADD COLUMN IF NOT EXISTS brand TEXT;
ALTER TABLE public.mt_products ADD COLUMN IF NOT EXISTS weight TEXT;
ALTER TABLE public.mt_users ADD COLUMN IF NOT EXISTS friend_id TEXT;
ALTER TABLE public.mt_users ADD COLUMN IF NOT EXISTS allow_friend_requests BOOLEAN DEFAULT true;
ALTER TABLE public.mt_users ADD COLUMN IF NOT EXISTS display_name TEXT;
ALTER TABLE public.mt_friendships ADD COLUMN IF NOT EXISTS blocked_by TEXT;
ALTER TABLE public.mt_friendships ADD COLUMN IF NOT EXISTS removed_by TEXT;
ALTER TABLE public.mt_friendships ADD COLUMN IF NOT EXISTS requester_display_name TEXT;
ALTER TABLE public.mt_friendships ADD COLUMN IF NOT EXISTS recipient_display_name TEXT;

ALTER TABLE public.mt_friendships ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'mt_friendships' AND policyname = 'allow_all_mt_friendships'
  ) THEN
    CREATE POLICY allow_all_mt_friendships ON public.mt_friendships
      FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;
