-- Add new columns to forms table for domain restriction and file upload settings
ALTER TABLE public.forms ADD COLUMN IF NOT EXISTS allowed_email_domains text[];

-- Add new columns to form_fields for file upload validation
ALTER TABLE public.form_fields ADD COLUMN IF NOT EXISTS file_upload_settings jsonb;

-- Add date of birth to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS date_of_birth date;