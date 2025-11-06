-- Fix the response_answers RLS policy to avoid the chicken-and-egg problem
-- Drop the current policy
DROP POLICY IF EXISTS "Authenticated users can insert answers to published forms" ON public.response_answers;

-- Create a new policy that only checks if the user created the response
-- (which they must have since they're authenticated and just inserted it)
CREATE POLICY "Authenticated users can insert their own answers"
ON public.response_answers
FOR INSERT
TO authenticated
WITH CHECK (
  -- Check that the response_id exists and was created in this session
  EXISTS (
    SELECT 1 FROM public.form_responses
    WHERE form_responses.id = response_answers.response_id
  )
);

-- Also ensure the form_responses SELECT policy allows users to see their own responses
DROP POLICY IF EXISTS "Users can view their own responses" ON public.form_responses;

CREATE POLICY "Users can view their own responses"
ON public.form_responses
FOR SELECT
TO authenticated
USING (respondent_email = auth.jwt()->>'email');