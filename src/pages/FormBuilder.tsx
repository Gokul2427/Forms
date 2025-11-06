import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Plus, Eye } from "lucide-react";
import { toast } from "sonner";
import type { User, Session } from "@supabase/supabase-js";
import { FormFieldEditor } from "@/components/FormFieldEditor";
import { CoverImageUpload } from "@/components/CoverImageUpload";
import { ShareDialog } from "@/components/ShareDialog";
import { FormTemplateSelector } from "@/components/FormTemplateSelector";
import type { FormTemplate } from "@/data/formTemplates";

interface FormField {
  id?: string;
  field_type: string;
  label: string;
  description: string;
  is_required: boolean;
  options: string[] | null;
  position: number;
  file_upload_settings?: any;
  page_number?: number;
}

interface Form {
  id: string;
  title: string;
  description: string | null;
  is_published: boolean;
  header_image: string | null;
  confirmation_message: string;
  allow_multiple_submissions?: boolean;
  allowed_email_domains?: string[] | null;
  theme_color?: string;
}


const FormBuilder = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (!session?.user) {
          navigate("/auth");
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (id && user) {
      loadForm();
      loadFields();
    }
  }, [id, user]);


  const loadForm = async () => {
    const { data, error } = await supabase
      .from("forms")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      toast.error("Error loading form");
      navigate("/dashboard");
    } else if (data) {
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

  const applyTemplate = (template: FormTemplate) => {
    setFields(template.fields.map((field, index) => ({
      ...field,
      position: index,
      page_number: field.page_number || 1
    })));
    setShowTemplateSelector(false);
    toast.success("Template applied! Customize as needed.");
  };

  const updateFormTitle = async (newTitle: string) => {
    setForm(prev => prev ? { ...prev, title: newTitle } : null);
    
    const { error } = await supabase
      .from("forms")
      .update({ title: newTitle })
      .eq("id", id);

    if (error) {
      toast.error("Failed to update title");
      loadForm(); // Reload on error
    }
  };

  const updateFormDescription = async (newDescription: string) => {
    setForm(prev => prev ? { ...prev, description: newDescription } : null);
    
    const { error } = await supabase
      .from("forms")
      .update({ description: newDescription })
      .eq("id", id);

    if (error) {
      toast.error("Failed to update description");
      loadForm(); // Reload on error
    }
  };

  const updateCoverImage = async (imageUrl: string | null) => {
    const { error } = await supabase
      .from("forms")
      .update({ header_image: imageUrl })
      .eq("id", id);

    if (error) {
      toast.error("Failed to update cover image");
    } else {
      toast.success("Cover image updated");
    }
  };

  const handleFormUpdate = async (updates: Partial<Form>) => {
    setForm(prev => prev ? { ...prev, ...updates } : null);
    
    const { error } = await supabase
      .from("forms")
      .update(updates)
      .eq("id", id);

    if (error) {
      toast.error("Failed to update form");
      loadForm();
    }
  };

  const togglePublished = async () => {
    const newStatus = !form?.is_published;
    
    // If publishing, save fields first
    if (newStatus) {
      await saveFields();
    }
    
    const { error } = await supabase
      .from("forms")
      .update({ is_published: newStatus })
      .eq("id", id);

    if (error) {
      toast.error("Failed to update status");
    } else {
      setForm(prev => prev ? { ...prev, is_published: newStatus } : null);
      toast.success(newStatus ? "Form published!" : "Form unpublished");
    }
  };

  const addField = () => {
    // Get the last field's page number or default to 1
    const lastPageNumber = fields.length > 0 ? fields[fields.length - 1].page_number || 1 : 1;
    
    const newField: FormField = {
      field_type: "short_text",
      label: "",
      description: "",
      is_required: false,
      options: null,
      position: fields.length,
      page_number: lastPageNumber,
    };
    setFields([...fields, newField]);
  };

  const updateField = (index: number, updates: Partial<FormField>) => {
    const newFields = [...fields];
    newFields[index] = { ...newFields[index], ...updates };
    
    // If page number changed, update subsequent fields to follow
    if (updates.page_number !== undefined && updates.page_number !== newFields[index].page_number) {
      const newPageNumber = updates.page_number;
      for (let i = index + 1; i < newFields.length; i++) {
        if ((newFields[i].page_number || 1) === (newFields[index].page_number || 1)) {
          newFields[i] = { ...newFields[i], page_number: newPageNumber };
        }
      }
    }
    
    setFields(newFields);
    
    // Auto-save after a short delay
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }
    autoSaveTimeoutRef.current = setTimeout(() => {
      saveFieldsQuietly();
    }, 2000);
  };

  const removeField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (index: number) => {
    if (draggedIndex === null || draggedIndex === index) return;

    const newFields = [...fields];
    const draggedField = newFields[draggedIndex];
    newFields.splice(draggedIndex, 1);
    newFields.splice(index, 0, draggedField);

    // Update positions
    const updatedFields = newFields.map((field, idx) => ({
      ...field,
      position: idx
    }));

    setFields(updatedFields);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const saveFieldsQuietly = async () => {
    // Auto-save without loading state or toast
    await supabase.from("form_fields").delete().eq("form_id", id);

    const fieldsToInsert = fields.map((field, index) => ({
      form_id: id,
      field_type: field.field_type,
      label: field.label,
      description: field.description,
      is_required: field.is_required,
      options: field.options,
      file_upload_settings: field.file_upload_settings || null,
      page_number: field.page_number || 1,
      position: index,
    }));

    await supabase.from("form_fields").insert(fieldsToInsert);
  };

  const saveFields = async () => {
    setLoading(true);

    // Delete existing fields
    await supabase.from("form_fields").delete().eq("form_id", id);

    // Insert new fields
    const fieldsToInsert = fields.map((field, index) => ({
      form_id: id,
      field_type: field.field_type,
      label: field.label,
      description: field.description,
      is_required: field.is_required,
      options: field.options,
      file_upload_settings: field.file_upload_settings || null,
      page_number: field.page_number || 1,
      position: index,
    }));

    const { error } = await supabase
      .from("form_fields")
      .insert(fieldsToInsert);

    setLoading(false);

    if (error) {
      toast.error("Failed to save fields");
    } else {
      toast.success("Form saved successfully!");
      loadFields();
    }
  };

  // Cleanup auto-save timeout
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, []);

  if (loading || !form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/10 to-background">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background overflow-x-hidden">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10 animate-fade-in">
        <div className="container mx-auto px-4 py-4 w-full">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} className="transition-all hover:scale-105">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Label htmlFor="published" className="whitespace-nowrap">Published</Label>
                <Switch
                  id="published"
                  checked={form.is_published}
                  onCheckedChange={togglePublished}
                />
              </div>
              <Button variant="outline" onClick={() => navigate(`/f/${id}`)} className="transition-all hover:scale-105">
                <Eye className="w-4 h-4 mr-2" />
                Preview
              </Button>
              <ShareDialog formId={id!} formTitle={form.title} />
              <Button onClick={saveFields} disabled={loading} className="transition-all hover:scale-105">
                Save Form
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-3xl w-full">
        <Card className="mb-6 animate-fade-in-scale hover-lift">
          <CardHeader className="space-y-4">
            <CoverImageUpload
              currentImage={form.header_image}
              onImageChange={updateCoverImage}
            />
            <Input
              value={form.title}
              onChange={(e) => updateFormTitle(e.target.value)}
              className="text-2xl font-bold border-none p-0 h-auto focus-visible:ring-0 break-words"
              placeholder="Form Title"
            />
            <Input
              value={form.description || ""}
              onChange={(e) => updateFormDescription(e.target.value)}
              className="border-none p-0 focus-visible:ring-0 break-words"
              placeholder="Form description (optional)"
            />
          </CardHeader>
        </Card>

        {/* Fields */}
        <div className="space-y-4 w-full">
          {fields.map((field, index) => (
            <div 
              key={index} 
              className="animate-fade-in relative"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              {draggedIndex !== null && draggedIndex !== index && (
                <div 
                  className={`absolute -top-2 left-0 right-0 h-1 bg-primary/20 rounded transition-opacity ${
                    draggedIndex < index ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
              <FormFieldEditor
                field={field}
                index={index}
                onUpdate={updateField}
                onRemove={removeField}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
              />
            </div>
          ))}

          <Button onClick={addField} variant="outline" className="w-full transition-all hover:scale-[1.02]">
            <Plus className="w-4 h-4 mr-2" />
            Add Question
          </Button>
        </div>

        {/* Form Settings */}
        <Card className="mt-6 animate-fade-in-scale hover-lift">
          <CardHeader>
            <h3 className="text-lg font-semibold">Form Settings</h3>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div>
                <Label htmlFor="confirmation">Confirmation Message</Label>
                <Textarea
                  id="confirmation"
                  value={form.confirmation_message}
                  onChange={(e) => handleFormUpdate({ confirmation_message: e.target.value })}
                  placeholder="Thank you for your submission!"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="multipleSubmissions"
                  checked={form.allow_multiple_submissions ?? true}
                  onCheckedChange={(checked) => handleFormUpdate({ allow_multiple_submissions: checked as boolean })}
                />
                <Label htmlFor="multipleSubmissions" className="cursor-pointer">
                  Allow multiple submissions from same user
                </Label>
              </div>
              <div>
                <Label htmlFor="emailDomains">Restrict to Email Domains (optional)</Label>
                <Input
                  id="emailDomains"
                  placeholder="example.com, company.org (comma separated)"
                  defaultValue={form.allowed_email_domains?.join(', ') || ''}
                  onBlur={(e) => {
                    const domains = e.target.value
                      .split(',')
                      .map(d => d.trim())
                      .filter(d => d.length > 0);
                    handleFormUpdate({ allowed_email_domains: domains.length > 0 ? domains : null } as any);
                  }}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Only allow responses from specific email domains
                </p>
              </div>
              <div>
                <Label htmlFor="themeColor">Form Theme Color</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    id="themeColor"
                    type="color"
                    value={form.theme_color || '#F9423A'}
                    onChange={(e) => handleFormUpdate({ theme_color: e.target.value })}
                    className="w-20 h-10 cursor-pointer"
                  />
                  <Input
                    type="text"
                    value={form.theme_color || '#F9423A'}
                    onChange={(e) => handleFormUpdate({ theme_color: e.target.value })}
                    placeholder="#F9423A"
                    className="flex-1"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Customize the color scheme for your form
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default FormBuilder;
