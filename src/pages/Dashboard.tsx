import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, FileText, LogOut, Edit, BarChart3, Trash2 } from "lucide-react";
import { ShareDialog } from "@/components/ShareDialog";
import { FormTemplateSelector } from "@/components/FormTemplateSelector";
import { ProfileSetupDialog } from "@/components/ProfileSetupDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Info, Lightbulb } from "lucide-react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import type { FormTemplate } from "@/data/formTemplates";
import { toast } from "sonner";
import type { User, Session } from "@supabase/supabase-js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Form {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  submission_count: number;
  is_published: boolean;
  last_submission_at: string | null;
  is_quiz?: boolean; // ✅ add this line
}

interface Profile {
  full_name?: string | null;
  phone_number?: string | null;
  date_of_birth?: string | null;
  has_seen_onboarding?: boolean | null;
}


const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteFormId, setDeleteFormId] = useState<string | null>(null);
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const [showCreateGuidelines, setShowCreateGuidelines] = useState(false);




  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (!session?.user) {
          navigate("/");
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
  let hasRun = false;
  if (user && !hasRun) {
    hasRun = true;
    checkProfileSetup();
    loadForms();
  }
}, [user]);



  
const checkProfileSetup = async () => {
  if (!user) return;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, phone_number, date_of_birth, has_seen_onboarding")
    .eq("id", user.id)
    .single<Profile>();

  if (error) {
    console.error("Error fetching profile:", error);
    return;
  }

  if (!profile?.full_name || !profile?.phone_number || !profile?.date_of_birth) {
    // Show profile form dialog
    setShowProfileSetup(true);
  } else if (!profile?.has_seen_onboarding) {
    // If user already has profile filled but never saw confetti
    await supabase
      .from("profiles")
      .update({ has_seen_onboarding: true })
      .eq("id", user.id);

    dualConfettiBurst();
  }
};




  const loadForms = async () => {
    if (!user) return;
    
    setLoading(true);
    const { data, error } = await supabase
      .from("forms")
      .select("id, title, description, created_at, updated_at, is_published, submission_count, last_submission_at, is_quiz")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) {
      toast.error("Failed to load forms");
      console.error(error);
    } else {
      setForms(data || []);
    }
    setLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const dualConfettiBurst = () => {
  // Left burst
  confetti({
    particleCount: 80,
    spread: 60,
    origin: { x: 0, y: 0.8 }
  });

  // Right burst
  setTimeout(() => {
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { x: 1, y: 0.8 }
    });
  }, 150);

  // Top shower
  setTimeout(() => {
    confetti({
      particleCount: 120,
      spread: 90,
      origin: { x: 0.5, y: 0 }
    });
  }, 300);
};


  const handleCreateForm = async () => {
    const { data, error } = await supabase
      .from("forms")
      .insert({
        title: "Untitled Form",
        user_id: user?.id,
      })
      .select()
      .single();

    if (error) {
      toast.error("Failed to create form");
      console.error(error);
    } else {
      navigate(`/builder/${data.id}`);
    }
  };

  const handleTemplateSelect = async (template: FormTemplate) => {
    // Create form
    const { data: newForm, error: formError } = await supabase
      .from("forms")
      .insert({
        title: template.title,
        description: template.description,
        user_id: user?.id,
      })
      .select()
      .single();

    if (formError || !newForm) {
      toast.error("Failed to create form from template");
      return;
    }

    // Create fields from template
    const fieldsToInsert = template.fields.map(field => ({
      form_id: newForm.id,
      field_type: field.field_type,
      label: field.label,
      description: field.description,
      is_required: field.is_required,
      options: field.options,
      position: field.position,
      page_number: field.page_number || 1,
      file_upload_settings: field.file_upload_settings || null,
    }));

    const { error: fieldsError } = await supabase
      .from("form_fields")
      .insert(fieldsToInsert);

    if (fieldsError) {
      toast.error("Failed to create form fields");
      return;
    }

    toast.success("Form created from template!");
    navigate(`/builder/${newForm.id}`);
  };

  const confirmDeleteForm = async () => {
    if (!deleteFormId) return;

    const { error } = await supabase.from("forms").delete().eq("id", deleteFormId);

    if (error) {
      toast.error("Failed to delete form");
    } else {
      toast.success("Form deleted");
      loadForms();
    }
    setDeleteFormId(null);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background overflow-x-hidden">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-md sticky top-0 z-50 shadow-sm animate-fade-in">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-lg sm:text-2xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent break-words">Eduvanca Forms</h1>
            </div>
            <div className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
              <Button
  variant="ghost"
  size="icon"
  onClick={() => navigate("/profile")}
  className="action-button p-1"
>


                <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shadow-md hover:shadow-lg transition-shadow">
                  <span className="text-sm font-semibold text-white">
                    {user?.email?.charAt(0).toUpperCase()}
                  </span>
                </div>
              </Button>
              <Button variant="outline" size="sm" onClick={handleSignOut} className="action-button text-xs sm:text-sm h-9 px-3 sm:px-4">
                <LogOut className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 w-full">
        {/* My Forms Header with Actions */}
        <div className="enterprise-card p-6 mb-8 animate-fade-in-scale">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-primary to-primary-hover bg-clip-text text-transparent mb-2 break-words">My Forms</h2>
              <p className="text-muted-foreground text-sm sm:text-base break-words">Create, manage, and analyze your forms with enterprise-grade tools</p>
            </div>
            <Button
  onClick={() => setShowCreateGuidelines(true)}

  size="lg"
  className="action-button bg-gradient-to-r from-primary to-primary-hover hover:from-primary-hover hover:to-primary"
>
  <Plus className="w-5 h-5 mr-2" />
  Create New Form
</Button>


          </div>
        </div>

        {/* Template Selector */}
        <FormTemplateSelector onSelectTemplate={handleTemplateSelect} />



        {/* Eduvanca Banner */}
        <div className="mb-8 mt-6 animate-fade-in-scale overflow-hidden">
          <div className="relative bg-gradient-to-r from-primary via-primary/80 to-primary/60 rounded-2xl p-6 sm:p-8 shadow-xl overflow-hidden">
            <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]"></div>
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 animate-pulse"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2 animate-pulse" style={{ animationDelay: '1s' }}></div>
            
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex-1">
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-3 break-words">
                  Eduvanca: Build Your Business Like a Pro — Without a Big Team
                </h2>
                <p className="text-white/90 text-base sm:text-lg mb-4 max-w-3xl break-words">
                  Collect data, track leads, send invoices, and stay organized. Eduvanca gives you the tools big companies use
                </p>
                <div className="flex gap-2 sm:gap-3 flex-wrap">
                  <div className="bg-white/10 backdrop-blur-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg">
                    <span className="text-white font-semibold text-xs sm:text-sm">Cloud-Based</span>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg">
                    <span className="text-white font-semibold text-xs sm:text-sm">Easy to Use</span>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg">
                    <span className="text-white font-semibold text-xs sm:text-sm">Enterprise Ready</span>
                  </div>
                </div>
              </div>
              <Button 
                variant="secondary" 
                size="lg"
                className="bg-white text-primary hover:bg-white/90 font-semibold whitespace-nowrap self-start sm:self-auto"
                onClick={() => window.open('https://eduvanca.com', '_blank')}
              >
                Learn More
              </Button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-muted rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-4 bg-muted rounded w-full"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : forms.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No forms yet</h3>
              <p className="text-muted-foreground mb-6">
                Get started by creating your first form
              </p>
              <Button onClick={handleCreateForm}>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Form
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            {forms.map((form, index) => (
              <Card 
                key={form.id} 
                className="enterprise-card hover-lift animate-fade-in w-full border-border/30"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <CardHeader>
                  <CardTitle className="flex items-start justify-between gap-2">
  <span className="line-clamp-1 break-words">{form.title}</span>

  <div className="flex flex-col items-end gap-1 shrink-0">
    {form.is_published && (
      <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
        Published
      </span>
    )}

    {form.is_quiz && (
      <span className="text-[11px] font-medium text-green-700 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">
        Quiz Form
      </span>
    )}
  </div>
</CardTitle>

                  <CardDescription className="line-clamp-2 break-words">
                    {form.description || "No description"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                    <div>
                      <span className="font-medium">{form.submission_count}</span> responses
                    </div>
                    <div className="break-words">Updated {formatDate(form.updated_at)}</div>
                    {form.last_submission_at && (
                      <div className="text-xs text-primary/70">
                        Last filled: {new Date(form.last_submission_at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="flex gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/builder/${form.id}`)}
                    className="transition-all hover:scale-105"
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/responses/${form.id}`)}
                    className="transition-all hover:scale-105"
                  >
                    <BarChart3 className="w-4 h-4 mr-1" />
                    Responses
                  </Button>
                  <ShareDialog formId={form.id} formTitle={form.title} />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteFormId(form.id)}
                    className="transition-all hover:scale-105"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
        <Dialog open={showCreateGuidelines} onOpenChange={setShowCreateGuidelines}>
  <DialogContent className="max-w-md p-6 rounded-2xl">
    <DialogHeader className="flex items-center gap-2">
      <Lightbulb className="w-5 h-5 text-yellow-500" />
      <DialogTitle className="text-lg font-semibold">
        Before You Create a New Form
      </DialogTitle>
    </DialogHeader>

    <div className="text-sm space-y-2.5 mt-4 text-muted-foreground">
  {[
    {
      text: (
        <>
          Give your form a <b>clear title</b> and short description.
        </>
      ),
    },
    {
      text: (
        <>
          Enable <b>Quiz Form</b> only if you want scoring and correct answers.
        </>
      ),
    },
    {
      text: (
        <>
          Use <b>Required</b> fields only where needed — don’t overload respondents.
        </>
      ),
    },
    {
      text: (
        <>You can add pages to create a multi-step form flow.</>
      ),
    },
    {
      text: (
        <>Preview your form anytime before publishing.</>
      ),
    },
  ].map((item, i) => (
    <div key={i} className="flex items-center gap-2 leading-relaxed">
      <Info className="w-4 h-4 text-primary shrink-0" />
      <span>{item.text}</span>
    </div>
  ))}
</div>


    <DialogFooter className="mt-6 flex justify-end gap-2">
      <Button
        variant="outline"
        onClick={() => setShowCreateGuidelines(false)}
      >
        Cancel
      </Button>
      <Button
        onClick={() => {
          setShowCreateGuidelines(false);
          toast.success("Form creation started!");
          handleCreateForm(); // ✅ Triggers your existing logic
        }}
        className="bg-primary text-white hover:opacity-90"
      >
        Got it, Create Form
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>

      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteFormId} onOpenChange={(open) => !open && setDeleteFormId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Form</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this form? This action cannot be undone and all responses will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteForm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Profile Setup Dialog */}
      {user && (
        <ProfileSetupDialog 
          isOpen={showProfileSetup} 
          onClose={() => setShowProfileSetup(false)}
          userId={user.id}
        />
      )}
      



    </div>
  );
};

export default Dashboard;
