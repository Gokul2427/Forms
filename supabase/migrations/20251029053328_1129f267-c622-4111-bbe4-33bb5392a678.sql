-- Add submission control to forms table
ALTER TABLE public.forms
ADD COLUMN allow_multiple_submissions boolean DEFAULT true;

-- Drop existing policies for form_responses
DROP POLICY IF EXISTS "Anyone can submit to published forms" ON public.form_responses;
DROP POLICY IF EXISTS "Anyone can insert answers to published forms" ON public.response_answers;

-- Create new policies that require authentication
CREATE POLICY "Authenticated users can submit to published forms"
ON public.form_responses
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.forms
    WHERE forms.id = form_responses.form_id
    AND forms.is_published = true
    AND forms.is_accepting_responses = true
    AND (
      forms.allow_multiple_submissions = true
      OR NOT EXISTS (
        SELECT 1 FROM public.form_responses fr
        WHERE fr.form_id = form_responses.form_id
        AND fr.respondent_email = form_responses.respondent_email
      )
    )
  )
);

CREATE POLICY "Authenticated users can insert answers to published forms"
ON public.response_answers
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM form_responses
    JOIN forms ON forms.id = form_responses.form_id
    WHERE form_responses.id = response_answers.response_id
    AND forms.is_published = true
    AND forms.is_accepting_responses = true
  )
);