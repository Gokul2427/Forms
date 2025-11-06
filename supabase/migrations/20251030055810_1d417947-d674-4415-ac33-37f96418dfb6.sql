-- Fix infinite recursion in form_responses RLS policy
-- Drop the problematic policy
DROP POLICY IF EXISTS "Authenticated users can submit to published forms" ON public.form_responses;

-- Create a simpler, non-recursive policy
-- Users can insert responses if the form is published and accepting responses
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