CREATE TABLE public.study_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_key text NOT NULL CHECK (char_length(activity_key) BETWEEN 1 AND 200),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  course text NOT NULL CHECK (char_length(course) BETWEEN 1 AND 120),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 120),
  resume_path text NOT NULL CHECK (char_length(resume_path) BETWEEN 1 AND 1000 AND resume_path LIKE '/%'),
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  last_accessed_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (user_id, activity_key)
);

CREATE INDEX study_history_user_last_accessed_idx
  ON public.study_history (user_id, last_accessed_at DESC);

ALTER TABLE public.study_history ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.study_history TO authenticated;

CREATE POLICY "Users can read their own study history"
  ON public.study_history FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can create their own study history"
  ON public.study_history FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can update their own study history"
  ON public.study_history FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
