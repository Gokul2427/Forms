-- Allow anyone to view published forms
DROP POLICY IF EXISTS "Anyone can view published forms" ON public.forms;

CREATE POLICY "Anyone can view published forms"
ON public.forms
FOR SELECT
USING (is_published = true);

-- Drop and recreate the form_responses insert policy to be more explicit
DROP POLICY IF EXISTS "Anyone can submit to published forms" ON public.form_responses;

CREATE POLICY "Anyone can submit to published forms"
ON public.form_responses
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM forms
    WHERE forms.id = form_responses.form_id
    AND forms.is_published = true
    AND forms.is_accepting_responses = true
  )
);