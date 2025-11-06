import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, CheckCircle2, LogIn, Star, Loader2, RefreshCw, Upload, X, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Form {
  id: string;
  title: string;
  description: string | null;
  confirmation_message: string;
  is_published: boolean;
  is_accepting_responses: boolean;
  header_image: string | null;
  allow_multiple_submissions: boolean;
  allowed_email_domains: string[] | null;
  theme_color?: string;
}

interface FormField {
  id: string;
  field_type: string;
  label: string;
  description: string;
  is_required: boolean;
  options: string[] | null;
  position: number;
  page_number?: number;
  file_upload_settings?: {
    allowedTypes?: string[];
    maxSize?: number;
    maxFiles?: number;
  };
}

const PublicForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<Form | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<Record<string, boolean>>({});
  const [uploadedFileNames, setUploadedFileNames] = useState<Record<string, string[]>>({});
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(...fields.map(f => f.page_number || 1), 1);
  const currentPageFields = fields.filter(f => (f.page_number || 1) === currentPage);
  const themeColor = form?.theme_color || '#F9423A';

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (id) {
      loadForm();
      loadFields();
      if (user) {
        checkPreviousSubmission();
      }
    }
  }, [id, user]);

  const loadForm = async () => {
    const { data, error } = await supabase
      .from("forms")
      .select("*")
      .eq("id", id)
      .eq("is_published", true)
      .maybeSingle();

    if (error) {
      console.error("Error loading form:", error);
      toast.error("Error loading form");
    } else if (!data) {
      toast.error("Form not found or not published");
    } else {
      setForm(data);
    }
    setLoading(false);
  };

  const loadFields = async () => {
    const { data, error } = await supabase
      .from("form_fields")
      .select("*")
      .eq("form_id", id)
      .order("position");

    if (!error && data) {
      setFields(data.map(field => ({
        ...field,
        options: field.options as string[] | null,
        file_upload_settings: field.file_upload_settings as any,
        page_number: field.page_number || 1
      })));
    }
  };

  const handleFileUpload = async (fieldId: string, file: File, settings: any) => {
    try {
      // Validate file type
      if (settings?.allowedTypes?.length > 0) {
        const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
        if (!settings.allowedTypes.includes(fileExt)) {
          toast.error(`File type not allowed. Allowed: ${settings.allowedTypes.join(', ')}`);
          return;
        }
      }

      // Validate file size (settings.maxSize is in MB)
      if (settings?.maxSize && file.size > settings.maxSize * 1024 * 1024) {
        toast.error(`File size exceeds ${settings.maxSize}MB limit`);
        return;
      }

      // Check max files limit
      const currentFileNames = uploadedFileNames[fieldId] || [];
      const maxFiles = settings?.maxFiles || 1;
      
      if (currentFileNames.length >= maxFiles) {
        toast.error(`Maximum ${maxFiles} file${maxFiles > 1 ? 's' : ''} allowed`);
        return;
      }

      setUploadingFiles(prev => ({ ...prev, [fieldId]: true }));

      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('form-uploads')
        .upload(filePath, file);

      if (uploadError) {
        toast.error("Failed to upload file");
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('form-uploads')
        .getPublicUrl(filePath);

      // Store file URL and name in arrays to support multiple files
      const currentFiles = answers[fieldId] ? (Array.isArray(answers[fieldId]) ? answers[fieldId] : [answers[fieldId]]) : [];
      
      if (maxFiles > 1) {
        setAnswers(prev => ({ ...prev, [fieldId]: [...currentFiles, publicUrl] }));
        setUploadedFileNames(prev => ({ ...prev, [fieldId]: [...currentFileNames, file.name] }));
      } else {
        setAnswers(prev => ({ ...prev, [fieldId]: publicUrl }));
        setUploadedFileNames(prev => ({ ...prev, [fieldId]: [file.name] }));
      }
      
      toast.success("File uploaded successfully");
    } catch (error) {
      toast.error("Error uploading file");
    } finally {
      setUploadingFiles(prev => ({ ...prev, [fieldId]: false }));
    }
  };

  const handleRemoveFile = (fieldId: string, fileIndex?: number) => {
    if (fileIndex !== undefined) {
      // Remove specific file from array
      setAnswers(prev => {
        const currentFiles = Array.isArray(prev[fieldId]) ? prev[fieldId] : [prev[fieldId]];
        const newFiles = currentFiles.filter((_: any, idx: number) => idx !== fileIndex);
        return { ...prev, [fieldId]: newFiles.length > 0 ? newFiles : undefined };
      });
      setUploadedFileNames(prev => {
        const currentNames = prev[fieldId] || [];
        const newNames = currentNames.filter((_: string, idx: number) => idx !== fileIndex);
        return { ...prev, [fieldId]: newNames.length > 0 ? newNames : [] };
      });
    } else {
      // Remove all files
      setAnswers(prev => {
        const newAnswers = { ...prev };
        delete newAnswers[fieldId];
        return newAnswers;
      });
      setUploadedFileNames(prev => {
        const newNames = { ...prev };
        delete newNames[fieldId];
        return newNames;
      });
    }
  };

  const checkPreviousSubmission = async () => {
    if (!user?.email) return;

    const { data } = await supabase
      .from("form_responses")
      .select("id")
      .eq("form_id", id)
      .eq("respondent_email", user.email)
      .maybeSingle();

    setAlreadySubmitted(!!data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error("Please login to submit this form");
      return;
    }

    // Check email domain restriction if set
    if (form?.allowed_email_domains && form.allowed_email_domains.length > 0) {
      const userDomain = user.email?.split('@')[1];
      if (!userDomain || !form.allowed_email_domains.includes(userDomain)) {
        toast.error(`This form only accepts responses from: ${form.allowed_email_domains.join(', ')}`);
        return;
      }
    }
    
    // Validate required fields
    const missingFields = fields
      .filter(field => field.is_required && !answers[field.id])
      .map(field => field.label);

    if (missingFields.length > 0) {
      toast.error(`Please fill in: ${missingFields.join(", ")}`);
      return;
    }

    setSubmitting(true);

    // Create response
    const { data: response, error: responseError } = await supabase
      .from("form_responses")
      .insert({
        form_id: id,
        respondent_email: user.email,
      })
      .select()
      .single();

    if (responseError) {
      console.error("Response error:", responseError.message || responseError);
      toast.error(`Failed to submit form: ${responseError.message || 'Please try again'}`);
      setSubmitting(false);
      return;
    }

    if (!response) {
      toast.error("Failed to create response");
      setSubmitting(false);
      return;
    }

    // Create answers - filter out empty values
    const answersToInsert = Object.entries(answers)
      .filter(([_, answer]) => answer !== null && answer !== undefined && answer !== '')
      .map(([fieldId, answer]) => {
        const field = fields.find(f => f.id === fieldId);
        return {
          response_id: response.id,
          field_id: fieldId,
          answer_text: field?.field_type === 'file_upload' ? null : (typeof answer === "string" ? answer : JSON.stringify(answer)),
          answer_file: field?.field_type === 'file_upload' ? answer : null,
        };
      });

    // Only insert if there are answers
    let answersError = null;
    if (answersToInsert.length > 0) {
      const result = await supabase
        .from("response_answers")
        .insert(answersToInsert);
      answersError = result.error;
    }

    setSubmitting(false);

    if (answersError) {
      console.error("Answers error:", answersError.message || answersError);
      toast.error(`Failed to save answers: ${answersError.message || 'Please try again'}`);
    } else {
      setSubmitted(true);
    }
  };

  const renderField = (field: FormField) => {
    const value = answers[field.id];

    switch (field.field_type) {
      case "short_text":
      case "email":
      case "number":
        return (
          <Input
            type={field.field_type === "email" ? "email" : field.field_type === "number" ? "number" : "text"}
            value={value || ""}
            onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
            required={field.is_required}
          />
        );

      case "long_text":
        return (
          <Textarea
            value={value || ""}
            onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
            required={field.is_required}
            rows={4}
          />
        );

      case "multiple_choice":
        return (
          <RadioGroup
            value={value || ""}
            onValueChange={(val) => setAnswers({ ...answers, [field.id]: val })}
            required={field.is_required}
          >
            {field.options?.map((option, idx) => (
              <div key={idx} className="flex items-center space-x-3 py-2">
                <RadioGroupItem value={option} id={`${field.id}-${idx}`} />
                <Label htmlFor={`${field.id}-${idx}`} className="cursor-pointer">{option}</Label>
              </div>
            ))}
          </RadioGroup>
        );

      case "checkbox":
        const selectedOptions = Array.isArray(value) ? value : [];
        return (
          <div className="space-y-3">
            {field.options?.map((option, idx) => (
              <div key={idx} className="flex items-center space-x-3 py-2">
                <Checkbox
                  id={`${field.id}-${idx}`}
                  checked={selectedOptions.includes(option)}
                  onCheckedChange={(checked) => {
                    const currentOptions = Array.isArray(answers[field.id]) ? answers[field.id] : [];
                    const newOptions = checked
                      ? [...currentOptions, option]
                      : currentOptions.filter((o: string) => o !== option);
                    setAnswers({ ...answers, [field.id]: newOptions });
                  }}
                />
                <Label htmlFor={`${field.id}-${idx}`} className="cursor-pointer">{option}</Label>
              </div>
            ))}
          </div>
        );

      case "dropdown":
        return (
          <Select
            value={value || ""}
            onValueChange={(val) => setAnswers({ ...answers, [field.id]: val })}
            required={field.is_required}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select an option" />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option, idx) => (
                <SelectItem key={idx} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "date":
        return (
          <Input
            type="date"
            value={value || ""}
            onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
            required={field.is_required}
          />
        );

      case "rating":
        const rating = value || 0;
        return (
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setAnswers({ ...answers, [field.id]: star })}
                className="transition-all hover:scale-110"
              >
                <Star 
                  className={cn(
                    "w-8 h-8 transition-colors",
                    star <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                  )} 
                />
              </button>
            ))}
          </div>
        );

      case "file_upload":
        const uploadSettings = field.file_upload_settings;
        const maxFiles = uploadSettings?.maxFiles || 1;
        const currentFileNames = uploadedFileNames[field.id] || [];
        const currentFileCount = currentFileNames.length;
        const canAddMore = currentFileCount < maxFiles;
        
        return (
          <div className="space-y-3">
            {/* Display uploaded files */}
            {currentFileNames.map((fileName, index) => (
              <div key={index} className="flex items-center gap-2 p-3 border rounded-lg bg-muted/30 shadow-sm">
                <FileText className="w-5 h-5 text-primary shrink-0" />
                <span className="flex-1 text-sm truncate">{fileName}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveFile(field.id, index)}
                  className="h-8 w-8 p-0 shrink-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
            
            {/* Show upload button if can add more files */}
            {canAddMore && (
              <>
                <input
                  type="file"
                  id={field.id}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleFileUpload(field.id, file, uploadSettings);
                      e.target.value = ''; // Reset input
                    }
                  }}
                  accept={uploadSettings?.allowedTypes?.join(',')}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full shadow-sm hover:shadow-md transition-shadow"
                  onClick={() => document.getElementById(field.id)?.click()}
                  disabled={uploadingFiles[field.id]}
                >
                  {uploadingFiles[field.id] ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      {currentFileCount > 0 ? `Add Another File (${currentFileCount}/${maxFiles})` : 'Upload File'}
                    </>
                  )}
                </Button>
              </>
            )}
            
            {uploadSettings && (
              <div className="text-xs text-muted-foreground space-y-1">
                {uploadSettings.allowedTypes && (
                  <p>Allowed: {uploadSettings.allowedTypes.join(', ')}</p>
                )}
                {uploadSettings.maxSize && (
                  <p>Max size: {uploadSettings.maxSize}MB</p>
                )}
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/10 to-background">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading form...</p>
        </div>
      </div>
    );
  }

  if (!form || !form.is_accepting_responses) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/10 to-background p-4">
        <Card className="max-w-md w-full text-center">
          <CardContent className="pt-6">
            <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Form Not Available</h2>
            <p className="text-muted-foreground">
              This form is not currently accepting responses.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/10 to-background p-4">
        <Card className="max-w-md w-full text-center">
          <CardContent className="pt-6">
            <LogIn className="w-16 h-16 text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Login Required</h2>
            <p className="text-muted-foreground mb-4">
              Please login to submit this form
            </p>
            <Button onClick={() => navigate('/auth')} size="lg">
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (alreadySubmitted && !form.allow_multiple_submissions) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/10 to-background p-4">
        <Card className="max-w-md w-full text-center">
          <CardContent className="pt-6">
            <CheckCircle2 className="w-16 h-16 text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Already Submitted</h2>
            <p className="text-muted-foreground">
              You have already submitted a response to this form.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/10 to-background p-4">
        <Card className="max-w-md w-full text-center">
          <CardContent className="pt-6">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Thank You!</h2>
            <p className="text-muted-foreground mb-4">
              {form.confirmation_message}
            </p>
            <div className="flex flex-col gap-2">
              {form.allow_multiple_submissions && (
                <Button 
                  onClick={() => {
                    setSubmitted(false);
                    setAnswers({});
                    setCurrentPage(1);
                    setUploadedFileNames({});
                    window.scrollTo(0, 0);
                  }} 
                  variant="default"
                  className="gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Retake Form
                </Button>
              )}
              <Button 
                onClick={() => navigate('/')} 
                variant="link" 
                className="text-blue-500 hover:underline"
              >
                Return to home page
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 py-12">
      <div className="max-w-2xl mx-auto w-full px-2 sm:px-0">
        <Card 
          className="mb-6 border-t-4 overflow-hidden w-full" 
          style={{ borderTopColor: themeColor }}
        >
          {form.header_image && (
            <div className="w-full h-48 overflow-hidden">
              <img 
                src={form.header_image} 
                alt="Form cover" 
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <CardHeader className="px-4 sm:px-6">
            <CardTitle className="text-2xl sm:text-3xl break-words overflow-wrap-anywhere">{form.title}</CardTitle>
            {form.description && (
              <CardDescription className="text-sm sm:text-base break-words overflow-wrap-anywhere">{form.description}</CardDescription>
            )}
            {user?.email && (
              <div className="flex items-center justify-between gap-2 pt-2 flex-wrap">
                <p className="text-xs sm:text-sm text-muted-foreground break-words overflow-wrap-anywhere">
                  Submitting as <span className="font-semibold text-foreground break-all">{user.email}</span>
                </p>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => {
                    supabase.auth.signOut();
                    navigate('/auth');
                  }}
                  className="text-xs"
                >
                  Switch account
                </Button>
              </div>
            )}
          </CardHeader>
        </Card>

        <form onSubmit={handleSubmit} className="space-y-8 w-full">
          {totalPages > 1 && (
            <Card className="w-full">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Page {currentPage} of {totalPages}</span>
                  <span className="text-xs text-muted-foreground">{Math.round((currentPage / totalPages) * 100)}% Complete</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${(currentPage / totalPages) * 100}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {currentPageFields.map((field) => (
            <Card key={field.id} className="w-full animate-fade-in overflow-hidden">
              <CardContent className="pt-6 px-4 sm:px-6">
                <div className="space-y-6">
                  <div>
                    <Label className="text-sm sm:text-base font-semibold break-words overflow-wrap-anywhere">
                      {field.label}
                      {field.is_required && <span className="text-primary ml-1">*</span>}
                    </Label>
                    {field.description && (
                      <p className="text-xs sm:text-sm text-muted-foreground mt-2 break-words overflow-wrap-anywhere">{field.description}</p>
                    )}
                  </div>
                  {renderField(field)}
                </div>
              </CardContent>
            </Card>
          ))}

          <div className="flex gap-4 flex-wrap">
          {currentPage > 1 && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setCurrentPage(p => p - 1)}
                className="flex-1 min-w-[120px]"
                style={{ borderColor: themeColor, color: themeColor }}
              >
                <span className="flex items-center gap-2">
                  <ChevronLeft className="w-4 h-4" /> Previous
                </span>
              </Button>
            )}
          {currentPage < totalPages ? (
              <Button 
                type="button" 
                onClick={() => {
                  const requiredFields = currentPageFields.filter(f => f.is_required);
                  const missingFields = requiredFields.filter(f => !answers[f.id]);
                  if (missingFields.length > 0) {
                    toast.error(`Please fill in required fields on this page`);
                    return;
                  }
                  setCurrentPage(p => p + 1);
                  window.scrollTo(0, 0);
                }}
                className="flex-1 min-w-[120px]"
                style={{ backgroundColor: themeColor, color: 'white' }}
              >
                <span className="flex items-center gap-2">
                  Next <ChevronRight className="w-4 h-4" />
                </span>
              </Button>
            ) : (
              <Button 
                type="submit" 
                size="lg" 
                className="flex-1 min-w-[120px] transition-all hover:scale-[1.02]" 
                style={{ backgroundColor: themeColor, color: 'white' }}
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit"}
              </Button>
            )}
          </div>
        </form>

        <div className="text-center mt-8 px-2">
          <p className="text-xs text-muted-foreground break-words">
            Powered by <span className="font-semibold text-primary">Eduvanca Forms</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default PublicForm;
