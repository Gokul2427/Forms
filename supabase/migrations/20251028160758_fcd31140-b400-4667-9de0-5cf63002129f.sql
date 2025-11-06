-- Remove completion_time and device_type from form_responses
ALTER TABLE form_responses 
DROP COLUMN IF EXISTS completion_time,
DROP COLUMN IF EXISTS device_type;