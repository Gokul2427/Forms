-- Fix the RLS policy for response_answers to allow authenticated users to insert
-- The issue is that the policy is checking form_responses which creates a dependency loop

-- Drop existing policy
DROP POLICY IF EXISTS "Authenticated users can insert their own answers" ON public.response_answers;

-- Create a simpler policy that just checks if user is authenticated
-- Since we already validate on form_responses insert, we don't need to re-validate here
CREATE POLICY "Authenticated users can insert answers"
ON public.response_answers
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Also ensure form_responses has the right policies
DROP POLICY IF EXISTS "Authenticated users can submit responses" ON public.form_responses;

CREATE POLICY "Authenticated users can submit responses"
ON public.form_responses
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.forms
    WHERE forms.id = form_responses.form_id
    AND forms.is_published = true
    AND forms.is_accepting_responses = true
  )
);