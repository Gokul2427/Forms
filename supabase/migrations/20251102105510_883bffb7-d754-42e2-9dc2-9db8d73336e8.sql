-- Add last_submission_at to forms table
ALTER TABLE public.forms
ADD COLUMN last_submission_at timestamp with time zone;

-- Create trigger to update last_submission_at when a response is submitted
CREATE OR REPLACE FUNCTION public.update_last_submission_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  UPDATE public.forms
  SET last_submission_at = NEW.submitted_at
  WHERE id = NEW.form_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_form_last_submission
AFTER INSERT ON public.form_responses
FOR EACH ROW
EXECUTE FUNCTION public.update_last_submission_at();

-- Add theme_color to forms table (if not exists, handle gracefully)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'forms' 
    AND column_name = 'theme_color'
  ) THEN
    ALTER TABLE public.forms ADD COLUMN theme_color text DEFAULT '#F9423A';
  END IF;
END $$;

-- Add page_number to form_fields for multi-page forms
ALTER TABLE public.form_fields
ADD COLUMN page_number integer DEFAULT 1;