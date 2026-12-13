-- Only the Peace Conference Edge Function may access these rooms.
CREATE TABLE IF NOT EXISTS public.peace_conference_rooms (
  id uuid PRIMARY KEY,
  revision integer NOT NULL DEFAULT 0,
  host text NOT NULL,
  invite text NOT NULL,
  teams jsonb NOT NULL DEFAULT '{"members":{},"pending":{},"invites":{}}'::jsonb,
  state jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT peace_conference_revision_nonnegative CHECK (revision >= 0)
);
ALTER TABLE public.peace_conference_rooms ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.peace_conference_rooms FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.peace_conference_rooms TO service_role;
