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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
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
  correct_answer?: string | string[] | null;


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
  is_quiz?: boolean;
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
  const [showWarning, setShowWarning] = useState(false);
const [confirmAction, setConfirmAction] = useState<() => void>(() => () => {});
const [responseCount, setResponseCount] = useState(0);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [showDeleteWarning, setShowDeleteWarning] = useState(false);
const [fieldToDelete, setFieldToDelete] = useState<number | null>(null);
const [isLoaded, setIsLoaded] = useState(false);
// Detect Mobile/Desktop for theme background behavior
const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

useEffect(() => {
  const handleResize = () => setIsMobile(window.innerWidth < 768);
  window.addEventListener("resize", handleResize);
  return () => window.removeEventListener("resize", handleResize);
}, []);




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
    checkResponseCount();
  }
}, [id, user]);

useEffect(() => {
  if (!isLoaded || !fields || fields.length === 0) return;
  if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);

  autoSaveTimeoutRef.current = setTimeout(() => {
    console.log("🔄 Auto-saving updated fields...");
    saveFieldsQuietly();
  }, 1500);
}, [fields, isLoaded]);



const checkResponseCount = async () => {
  const { count, error } = await supabase
    .from("form_responses")
    .select("id", { count: "exact", head: true })
    .eq("form_id", id);

  if (!error) setResponseCount(count ?? 0);
};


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

  if (error) {
    console.error("Error loading fields:", error);
    toast.error("Failed to load fields");
    return;
  }

  if (!data || data.length === 0) {
    console.warn("No fields found for this form.");
    setFields([]);
    return;
  }

  const normalizedFields = data.map((field: any) => ({
    ...field,
    options: Array.isArray(field.options)
      ? field.options
      : field.options
      ? typeof field.options === "string"
        ? JSON.parse(field.options)
        : field.options
      : [],
    correct_answer: field.correct_answer ?? null, // ✅ direct from JSONB
    file_upload_settings:
      typeof field.file_upload_settings === "string"
        ? JSON.parse(field.file_upload_settings)
        : field.file_upload_settings || null,
    page_number: field.page_number || 1,
  }));

  setFields(normalizedFields);
  console.log("✅ Loaded fields:", normalizedFields);

  setFields(normalizedFields);
setIsLoaded(true); // ✅ Added here — signals that fields finished loading
console.log("✅ Loaded fields:", normalizedFields);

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
    if (!imageUrl) return; // don’t trigger updates when file input resets
  // Immediately update local UI
  setForm(prev => prev ? { ...prev, header_image: imageUrl } : null);

  // Save to database
  const { error } = await supabase
    .from("forms")
    .update({ header_image: imageUrl })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    toast.error("Failed to update cover image");
  } else {
    toast.success("Cover image updated");
    // Refresh form data from Supabase to ensure full sync
    await loadForm();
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
  // Keep last page number
  const lastPageNumber = fields.length > 0 ? fields[fields.length - 1].page_number || 1 : 1;

  const newField: FormField = {
    id: crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
    field_type: "short_text",
    label: "",
    description: "",
    is_required: false,
    options: null,
    position: fields.length,
    page_number: lastPageNumber,
    correct_answer: null,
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
  //  autoSaveTimeoutRef.current = setTimeout(() => {
    //  saveFieldsQuietly();
  //  }, 2000);
  };

  const removeField = (index: number) => {
  if (responseCount > 0) {
    setFieldToDelete(index);
    setShowDeleteWarning(true);
  } else {
    setFields(fields.filter((_, i) => i !== index));
  }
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
  const payload = fields.map((field, index) => ({
    id: field.id,
    form_id: id,
    field_type: field.field_type,
    label: field.label,
    description: field.description,
    is_required: field.is_required,
    options: Array.isArray(field.options) ? field.options : field.options || [],
    file_upload_settings: field.file_upload_settings || null,
    page_number: field.page_number || 1,
    position: index,
    correct_answer: field.correct_answer ?? null, // ✅ jsonb compatible
  }));

  // ✅ Upsert: preserve IDs
  const { error: upsertError } = await supabase
    .from("form_fields")
    .upsert(payload, { onConflict: "id" });

  if (upsertError) {
    console.error("Quiet upsert error:", upsertError);
    return;
  }

  // ✅ Clean deleted fields
// ✅ Delete removed fields only
const existingIds = payload.map(p => p.id).filter(Boolean) as string[];

if (existingIds.length > 0) {
  const { data: allFieldIds, error: fetchError } = await supabase
    .from("form_fields")
    .select("id")
    .eq("form_id", id);

  if (!fetchError && allFieldIds) {
    const toDelete = allFieldIds
      .map((f) => f.id)
      .filter((fid: string) => !existingIds.includes(fid));

    if (toDelete.length > 0) {
      console.log("🗑️ Deleting fields:", toDelete);
      const { error: deleteError } = await supabase
        .from("form_fields")
        .delete()
        .in("id", toDelete);

      if (deleteError) {
        console.error("Delete error:", deleteError);
      }
    }
  }
}



};



const saveFields = async () => {
  setLoading(true);

  const payload = fields.map((field, index) => ({
    id: field.id,
    form_id: id,
    field_type: field.field_type,
    label: field.label,
    description: field.description,
    is_required: field.is_required,
    options: Array.isArray(field.options) ? field.options : field.options || [],
    file_upload_settings: field.file_upload_settings || null,
    page_number: field.page_number || 1,
    position: index,
    correct_answer: field.correct_answer ?? null, // ✅ works with jsonb
  }));

  // ✅ Upsert ensures fields are updated or inserted without breaking IDs
  const { error: upsertError } = await supabase
    .from("form_fields")
    .upsert(payload, { onConflict: "id" });

  if (upsertError) {
    console.error("Save upsert error:", upsertError);
    toast.error("Failed to save fields");
    setLoading(false);
    return;
  }

  // ✅ Delete removed fields only
// ✅ Delete removed fields only
const existingIds = payload.map(p => p.id).filter(Boolean) as string[];

if (existingIds.length > 0) {
  const { data: allFieldIds, error: fetchError } = await supabase
    .from("form_fields")
    .select("id")
    .eq("form_id", id);

  if (!fetchError && allFieldIds) {
    const toDelete = allFieldIds
      .map((f) => f.id)
      .filter((fid: string) => !existingIds.includes(fid));

    if (toDelete.length > 0) {
      console.log("🗑️ Deleting fields:", toDelete);
      const { error: deleteError } = await supabase
        .from("form_fields")
        .delete()
        .in("id", toDelete);

      if (deleteError) {
        console.error("Delete error:", deleteError);
      }
    }
  }
}



  setLoading(false);
  toast.success("Form saved successfully!");
  await loadFields();
};


  // Cleanup auto-save timeout
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, []);

  const enforceSingleSubmission = async (formId: string) => {
  try {
    const { data: responses, error } = await supabase
      .from("form_responses")
      .select("id, respondent_email, submitted_at")
      .eq("form_id", formId)
      .order("submitted_at", { ascending: false });

    if (error) throw error;
    if (!responses?.length) return;

    // Keep only the latest response per user
    const seenEmails = new Set<string>();
    const idsToDelete: string[] = [];

    for (const r of responses) {
      if (seenEmails.has(r.respondent_email)) {
        idsToDelete.push(r.id);
      } else {
        seenEmails.add(r.respondent_email);
      }
    }

    if (idsToDelete.length > 0) {
      const { error: deleteError } = await supabase
        .from("form_responses")
        .delete()
        .in("id", idsToDelete);
      if (deleteError) throw deleteError;
    }

    toast.success("Duplicates removed successfully. Single submission enforced!");
  } catch (err) {
    console.error(err);
    toast.error("Failed to enforce single submissions.");
  }
};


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

  const themeColor = form?.theme_color || "#F9423A";

return (
  <div
    className="min-h-screen overflow-x-hidden transition-colors duration-500"
    style={{
      background: isMobile
        ? `${themeColor}40` // mobile: full soft tint
        : `linear-gradient(to bottom, ${themeColor}25, #ffffff)` // desktop: gradient
    }}
  >

      {/* Header */}
      <header className="fixed top-0 left-0 w-full z-50 border-b border-border bg-card/80 backdrop-blur-lg shadow-sm animate-fade-in">
  <div className="container mx-auto px-4 py-4 w-full flex items-center justify-between flex-wrap gap-2">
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
      <Button onClick={saveFields} disabled={loading} className="transition-all hover:scale-105 bg-red-500 hover:bg-red-600 text-white">
        Save Form
      </Button>
    </div>
  </div>
</header>


      {/* Main Content */}
      {/* Main Content */}
<main className="container mx-auto px-4 pt-[7.5rem] md:pt-[6.5rem] pb-8 max-w-3xl w-full">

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
            
            {/* === MODIFIED SECTION === */}
            {/* Added the Quiz Form toggle here as requested */}
            <div className="flex items-center space-x-2 pt-2">
              <Switch
                id="is_quiz"
                checked={form.is_quiz || false}
                onCheckedChange={(val) => handleFormUpdate({ is_quiz: val })}
              />
              <Label htmlFor="is_quiz" className="cursor-pointer">Quiz Form</Label>
            </div>
            {/* === END MODIFIED SECTION === */}
            
          </CardHeader>
        </Card>

        {/* NOTE: The old "Enable Quiz Mode" div that was here has been removed 
          to avoid duplication with the new one added above.
        */}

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
                form={form}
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
  onCheckedChange={(checked) => {
    const value = checked as boolean;

    // 🧠 If unchecking and form already has responses → show warning
    if (!value && responseCount > 0) {
      setConfirmAction(() => () => enforceSingleSubmission(form.id));
      setShowWarning(true);
    } else {
      handleFormUpdate({ allow_multiple_submissions: value });
    }
  }}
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
      <Dialog open={showWarning} onOpenChange={setShowWarning}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>⚠️ Important: This form already has responses</DialogTitle>
      <p className="text-sm text-muted-foreground mt-2">
        Turning off <b>“Allow multiple submissions”</b> will enforce one response per user.
        Duplicate responses will be deleted, keeping the latest submission per user.
      </p>
    </DialogHeader>
    <DialogFooter className="mt-4">
      <Button variant="outline" onClick={() => setShowWarning(false)}>
        Cancel
      </Button>
      <Button
        onClick={() => {
          setShowWarning(false);
          confirmAction();
          handleFormUpdate({ allow_multiple_submissions: false });
        }}
        className="bg-red-500 hover:bg-red-600 text-white"
      >
        Yes, enforce single submission
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>

<Dialog open={showDeleteWarning} onOpenChange={setShowDeleteWarning}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>⚠️ Warning: Existing Responses Found</DialogTitle>
      <p className="text-sm text-muted-foreground mt-2">
        This form already has responses. Deleting this question will remove its
        data from existing submissions.
      </p>
    </DialogHeader>
    <DialogFooter className="mt-4">
      <Button variant="outline" onClick={() => setShowDeleteWarning(false)}>
        Cancel
      </Button>
      <Button
        className="bg-red-500 hover:bg-red-600 text-white"
        onClick={() => {
          if (fieldToDelete !== null) {
            setFields(fields.filter((_, i) => i !== fieldToDelete));
            setFieldToDelete(null);
          }
          setShowDeleteWarning(false);
        }}
      >
        Yes, Delete Question
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>


    </div>
  );
};

export default FormBuilder;