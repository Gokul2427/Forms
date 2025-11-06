-- Create profiles table for user information
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create forms table
CREATE TABLE public.forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Untitled Form',
  description TEXT,
  header_image TEXT,
  theme_color TEXT DEFAULT '#F9423A',
  is_published BOOLEAN DEFAULT false,
  is_accepting_responses BOOLEAN DEFAULT true,
  confirmation_message TEXT DEFAULT 'Thank you for your submission!',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submission_count INTEGER DEFAULT 0
);

-- Create form_fields table for questions
CREATE TABLE public.form_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES public.forms(id) ON DELETE CASCADE,
  field_type TEXT NOT NULL, -- 'short_text', 'long_text', 'multiple_choice', 'checkbox', 'dropdown', 'email', 'number', 'date', 'time', 'rating', 'file'
  label TEXT NOT NULL,
  description TEXT,
  is_required BOOLEAN DEFAULT false,
  options JSONB, -- For multiple choice, checkbox, dropdown options
  validation JSONB, -- For validation rules
  position INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create form_responses table for submissions
CREATE TABLE public.form_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES public.forms(id) ON DELETE CASCADE,
  respondent_email TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  device_type TEXT,
  completion_time INTEGER -- in seconds
);

-- Create response_answers table for individual answers
CREATE TABLE public.response_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  response_id UUID NOT NULL REFERENCES public.form_responses(id) ON DELETE CASCADE,
  field_id UUID NOT NULL REFERENCES public.form_fields(id) ON DELETE CASCADE,
  answer_text TEXT,
  answer_file TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.response_answers ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Forms policies
CREATE POLICY "Users can view own forms"
  ON public.forms FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own forms"
  ON public.forms FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own forms"
  ON public.forms FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own forms"
  ON public.forms FOR DELETE
  USING (auth.uid() = user_id);

-- Form fields policies
CREATE POLICY "Users can view fields of own forms"
  ON public.form_fields FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.forms
    WHERE forms.id = form_fields.form_id
    AND forms.user_id = auth.uid()
  ));

CREATE POLICY "Anyone can view fields of published forms"
  ON public.form_fields FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.forms
    WHERE forms.id = form_fields.form_id
    AND forms.is_published = true
  ));

CREATE POLICY "Users can manage fields of own forms"
  ON public.form_fields FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.forms
    WHERE forms.id = form_fields.form_id
    AND forms.user_id = auth.uid()
  ));

-- Form responses policies (users can view responses to their forms)
CREATE POLICY "Users can view responses to own forms"
  ON public.form_responses FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.forms
    WHERE forms.id = form_responses.form_id
    AND forms.user_id = auth.uid()
  ));

CREATE POLICY "Anyone can submit to published forms"
  ON public.form_responses FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.forms
    WHERE forms.id = form_responses.form_id
    AND forms.is_published = true
    AND forms.is_accepting_responses = true
  ));

-- Response answers policies
CREATE POLICY "Users can view answers to own form responses"
  ON public.response_answers FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.form_responses
    JOIN public.forms ON forms.id = form_responses.form_id
    WHERE form_responses.id = response_answers.response_id
    AND forms.user_id = auth.uid()
  ));

CREATE POLICY "Anyone can insert answers to published forms"
  ON public.response_answers FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.form_responses
    JOIN public.forms ON forms.id = form_responses.form_id
    WHERE form_responses.id = response_answers.response_id
    AND forms.is_published = true
    AND forms.is_accepting_responses = true
  ));

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name'
  );
  RETURN new;
END;
$$;

-- Trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update form submission count
CREATE OR REPLACE FUNCTION public.increment_submission_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.forms
  SET submission_count = submission_count + 1
  WHERE id = NEW.form_id;
  RETURN NEW;
END;
$$;

-- Trigger to increment submission count
CREATE TRIGGER on_response_submitted
  AFTER INSERT ON public.form_responses
  FOR EACH ROW EXECUTE FUNCTION public.increment_submission_count();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_forms_updated_at
  BEFORE UPDATE ON public.forms
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();