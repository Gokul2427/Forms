-- Create storage bucket for form file uploads
INSERT INTO storage.buckets (id, name, public)
VALUES ('form-uploads', 'form-uploads', true);

-- Create RLS policies for form-uploads bucket
CREATE POLICY "Anyone can view uploaded files"
ON storage.objects FOR SELECT
USING (bucket_id = 'form-uploads');

CREATE POLICY "Authenticated users can upload files"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'form-uploads' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their uploaded files"
ON storage.objects FOR UPDATE
USING (bucket_id = 'form-uploads');

CREATE POLICY "Users can delete their uploaded files"
ON storage.objects FOR DELETE
USING (bucket_id = 'form-uploads');