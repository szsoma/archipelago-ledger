CREATE TABLE public.save_states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  slot text NOT NULL DEFAULT 'autosave',
  revision integer NOT NULL,
  snapshot jsonb NOT NULL,
  checksum text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, slot)
);

ALTER TABLE public.save_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own save states"
ON public.save_states
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_save_states_user_slot ON public.save_states(user_id, slot);
CREATE INDEX idx_save_states_created_at ON public.save_states(user_id, created_at DESC);
