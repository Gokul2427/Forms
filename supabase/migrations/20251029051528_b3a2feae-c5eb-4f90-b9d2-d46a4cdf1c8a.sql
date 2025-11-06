-- Fix RLS policies for form submission

-- Drop existing policies that might be blocking anonymous submissions
DROP POLICY IF EXISTS "Anyone can submit to published forms" ON public.form_responses;
DROP POLICY IF EXISTS "Anyone can insert answers to published forms" ON public.response_answers;

-- Recreate policies to allow anonymous submissions
CREATE POLICY "Anyone can submit to published forms"
ON public.form_responses
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.forms
    WHERE forms.id = form_responses.form_id
    AND forms.is_published = true
    AND forms.is_accepting_responses = true
  )
);

CREATE POLICY "Anyone can insert answers to published forms"
ON public.response_answers
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.form_responses
    JOIN public.forms ON forms.id = form_responses.form_id
    WHERE form_responses.id = response_answers.response_id
    AND forms.is_published = true
    AND forms.is_accepting_responses = true
  )
);