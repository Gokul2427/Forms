import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Download, LayoutList, HelpCircle, User, FileText, Eye, Star } from "lucide-react";
import { toast } from "sonner";
import { ShareDialog } from "@/components/ShareDialog";
import type { User as SupabaseUser, Session } from "@supabase/supabase-js";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileViewDialog } from "@/components/FileViewDialog";

interface Form {
  id: string;
  title: string;
}

interface Response {
  id: string;
  submitted_at: string;
}

interface Answer {
  field_id: string;
  answer_text: string;
  answer_file?: string;
}

interface Field {
  id: string;
  label: string;
  position: number;
  field_type: string;
  options: string[] | null;
}

const Responses = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [activeView, setActiveView] = useState<"summary" | "questions" | "individual">("summary");
  const [session, setSession] = useState<Session | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [fields, setFields] = useState<Field[]>([]);
  const [responses, setResponses] = useState<Response[]>([]);
  const [answers, setAnswers] = useState<Record<string, Answer[]>>({});
  const [loading, setLoading] = useState(true);
  const [selectedQuestion, setSelectedQuestion] = useState<string>("");
  const [selectedResponseIndex, setSelectedResponseIndex] = useState<number>(0);
  const [fileViewDialog, setFileViewDialog] = useState<{ isOpen: boolean; fileUrl: string; fileName: string }>({
    isOpen: false,
    fileUrl: "",
    fileName: ""
  });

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
    if (id && user) {
      loadData();
    }
  }, [id, user]);

  const loadData = async () => {
    setLoading(true);

    // Load form
    const { data: formData } = await supabase
      .from("forms")
      .select("id, title")
      .eq("id", id)
      .single();

    if (formData) {
      setForm(formData);
    }

    // Load fields
    const { data: fieldsData } = await supabase
      .from("form_fields")
      .select("id, label, position, field_type, options")
      .eq("form_id", id)
      .order("position");

    if (fieldsData) {
      setFields(fieldsData.map(f => ({
        ...f,
        options: f.options as string[] | null
      })));
    }

    // Load responses
    const { data: responsesData } = await supabase
      .from("form_responses")
      .select("*")
      .eq("form_id", id)
      .order("submitted_at", { ascending: false });

    if (responsesData) {
      setResponses(responsesData);

      // Load answers for each response
      const answersMap: Record<string, Answer[]> = {};
      for (const response of responsesData) {
        const { data: answersData } = await supabase
          .from("response_answers")
          .select("field_id, answer_text, answer_file")
          .eq("response_id", response.id);

        if (answersData) {
          answersMap[response.id] = answersData;
        }
      }
      setAnswers(answersMap);
    }

    setLoading(false);
  };

  const exportToCSV = () => {
    if (responses.length === 0) {
      toast.error("No responses to export");
      return;
    }

    // Sort fields by position to maintain correct column order
    const sortedFields = [...fields].sort((a, b) => a.position - b.position);
    
    // Create CSV headers
    const headers = ["Submission Date", ...sortedFields.map(f => f.label)];
    
    // Create CSV rows
    const rows = responses.map(response => {
      const responseAnswers = answers[response.id] || [];
      const answerMap = new Map(responseAnswers.map(a => [a.field_id, a]));
      
      return [
        new Date(response.submitted_at).toLocaleString(),
        ...sortedFields.map(f => {
          const answer = answerMap.get(f.id);
          if (!answer) return "";
          
          // Handle file upload fields
          if (f.field_type === "file_upload" && answer.answer_file) {
            return answer.answer_file.split('/').pop() || answer.answer_file;
          }
          
          return answer.answer_text || "";
        })
      ];
    });

    // Combine headers and rows
    const csv = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    ].join("\n");

    // Download CSV with UTF-8 BOM for proper encoding
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${form?.title || "form"}-responses.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast.success("Responses exported!");
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-md sticky top-0 z-50 shadow-md">
        <div className="container mx-auto px-4 py-5">
          <div className="flex items-center justify-between gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} className="font-medium">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            <div className="flex items-center gap-2 flex-wrap">
              <ShareDialog formId={id!} formTitle={form?.title || "Form"} />
              <Button variant="outline" onClick={exportToCSV} disabled={responses.length === 0} size="sm" className="action-button font-medium">
                <Download className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Export CSV</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 pt-2">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">{form?.title}</h2>
          <p className="text-muted-foreground text-lg">
            {responses.length} {responses.length === 1 ? "response" : "responses"}
          </p>
        </div>

        {/* View Tabs */}
        <Tabs value={activeView} onValueChange={(v) => setActiveView(v as any)} className="mb-6">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="summary">
              <LayoutList className="w-4 h-4 mr-2" />
              Summary
            </TabsTrigger>
            <TabsTrigger value="questions">
              <HelpCircle className="w-4 h-4 mr-2" />
              Questions
            </TabsTrigger>
            <TabsTrigger value="individual">
              <User className="w-4 h-4 mr-2" />
              Individual
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Content based on view */}
        {responses.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <LayoutList className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No responses yet</h3>
              <p className="text-muted-foreground">
                Share your form to start collecting responses
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {activeView === "summary" && (
              <div className="space-y-6 max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
                {fields.map((field) => {
                  const fieldAnswers = responses.map((r) => {
                    const ans = answers[r.id]?.find((a) => a.field_id === field.id);
                    if (field.field_type === 'file_upload') return ans?.answer_file || "";
                    return ans?.answer_text || "";
                  }).filter(Boolean);

                  // Show text-based fields with scrollbar
                  const textFields = ["short_text", "long_text", "email", "number"];
                  if (textFields.includes(field.field_type)) {
                    return (
                      <Card key={field.id}>
                        <CardHeader>
                          <CardTitle className="text-lg">{field.label}</CardTitle>
                          <CardDescription>
                            {fieldAnswers.length} {fieldAnswers.length === 1 ? "response" : "responses"}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                            {responses.map((response, idx) => {
                              const ans = answers[response.id]?.find((a) => a.field_id === field.id);
                              return (
                                <div key={response.id} className="p-3 bg-muted/30 rounded-lg border">
                                  <div className="flex items-start gap-2">
                                    <span className="font-semibold text-primary text-sm shrink-0">#{idx + 1}:</span>
                                    <div className="break-words text-sm flex-1">
                                   {field.field_type === 'file_upload' && ans?.answer_file ? (
                                        <div className="inline-flex items-center gap-2">
                                          <div className="inline-flex items-center gap-2 px-2 py-1 bg-background rounded border text-xs">
                                            <FileText className="w-3 h-3" />
                                            <span className="truncate max-w-[150px]">{ans.answer_file.split('/').pop()}</span>
                                          </div>
                                          <Button 
                                            size="sm" 
                                            variant="ghost"
                                            className="h-6 w-6 p-0"
                                            onClick={() => setFileViewDialog({
                                              isOpen: true,
                                              fileUrl: ans.answer_file!,
                                              fileName: ans.answer_file!.split('/').pop() || 'file'
                                            })}
                                          >
                                            <Eye className="w-3 h-3" />
                                          </Button>
                                        </div>
                                      ) : ans?.answer_text ? (
                                        ans.answer_text
                                      ) : (
                                        <span className="text-muted-foreground italic">No answer</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  }

                  // For multiple choice, checkbox, dropdown, and rating - create chart data
                  const showChart = ["multiple_choice", "checkbox", "dropdown", "rating"].includes(field.field_type);
                  let chartData: { name: string; value: number }[] = [];

                  if (showChart) {
                    const answerCounts = new Map<string, number>();
                    fieldAnswers.forEach((ans) => {
                      // Handle checkbox arrays
                      if (field.field_type === "checkbox") {
                        try {
                          const parsed = JSON.parse(ans);
                          if (Array.isArray(parsed)) {
                            parsed.forEach((item) => {
                              answerCounts.set(item, (answerCounts.get(item) || 0) + 1);
                            });
                          }
                        } catch {
                          answerCounts.set(ans, (answerCounts.get(ans) || 0) + 1);
                        }
                      } else if (field.field_type === "rating") {
                        // For rating, display star ratings (1-5)
                        const ratingValue = `${ans} Star${ans === '1' ? '' : 's'}`;
                        answerCounts.set(ratingValue, (answerCounts.get(ratingValue) || 0) + 1);
                      } else {
                        answerCounts.set(ans, (answerCounts.get(ans) || 0) + 1);
                      }
                    });

                    chartData = Array.from(answerCounts.entries()).map(([name, value]) => ({
                      name,
                      value,
                    }));
                  }

                  const COLORS = ["#0ea5e9", "#8b5cf6", "#f97316", "#10b981", "#ec4899", "#f59e0b", "#06b6d4", "#84cc16"];

                  return (
                    <Card key={field.id}>
                      <CardHeader>
                        <CardTitle className="text-base sm:text-lg">{field.label}</CardTitle>
                        <CardDescription>
                          {fieldAnswers.length} {fieldAnswers.length === 1 ? "response" : "responses"}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {showChart && chartData.length > 0 ? (
                          <div className="w-full overflow-hidden">
                            <div className="w-full min-w-[300px] max-w-full">
                              <ResponsiveContainer width="100%" height={380}>
                                <PieChart margin={{ top: 0, right: 0, bottom: 10, left: 0 }}>
                                  <Pie
                                    data={chartData}
                                    cx="50%"
                                    cy="42%"
                                    labelLine={false}
                                    label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                  >
                                    {chartData.map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                  </Pie>
                                  <Tooltip 
                                    contentStyle={{ 
                                      fontSize: '15px',
                                      fontWeight: '500',
                                      borderRadius: '8px',
                                      border: '1px solid hsl(var(--border))',
                                      boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                                    }}
                                  />
                                  <Legend 
                                    wrapperStyle={{ 
                                      fontSize: '15px',
                                      fontWeight: '500',
                                      paddingTop: '4px',
                                      paddingLeft: '10px',
                                      paddingRight: '10px',
                                      maxWidth: '100%'
                                    }}
                                    iconSize={16}
                                    layout="horizontal"
                                    align="center"
                                    formatter={(value) => <span className="break-words inline-block max-w-[200px]">{value}</span>}
                                  />
                                </PieChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {activeView === "questions" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Select Question</CardTitle>
                    <Select value={selectedQuestion} onValueChange={setSelectedQuestion}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Choose a question to view responses" />
                      </SelectTrigger>
                      <SelectContent>
                        {fields.map((field) => (
                          <SelectItem key={field.id} value={field.id}>
                            {field.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardHeader>
                </Card>

                {selectedQuestion && (() => {
                  const field = fields.find(f => f.id === selectedQuestion);
                  if (!field) return null;

                  const showAsOptions = ['multiple_choice', 'checkbox', 'dropdown'].includes(field.field_type);
                  const isRating = field.field_type === 'rating';

                  return (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base sm:text-lg">{field.label}</CardTitle>
                        <CardDescription>
                          {responses.length} {responses.length === 1 ? "response" : "responses"}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {showAsOptions ? (
                          <div className="space-y-3">
                            {field.options?.map((option: string) => {
                              const count = responses.filter(r => {
                                const answer = answers[r.id]?.find(a => a.field_id === selectedQuestion);
                                if (field.field_type === 'checkbox') {
                                  try {
                                    const parsed = JSON.parse(answer?.answer_text || '[]');
                                    return Array.isArray(parsed) && parsed.includes(option);
                                  } catch {
                                    return answer?.answer_text?.split(',').map(s => s.trim()).includes(option);
                                  }
                                }
                                return answer?.answer_text === option;
                              }).length;
                              
                              return (
                                <div key={option} className="p-3 sm:p-4 bg-muted/30 rounded-lg border">
                                  <div className="flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
                                    <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                                      <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                        <span className="w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-primary"></span>
                                      </div>
                                      <span className="break-words flex-1 font-medium text-sm sm:text-base">{option}</span>
                                    </div>
                                    <span className="text-primary font-bold text-base sm:text-lg shrink-0">{count}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : isRating ? (
                          <div className="space-y-3">
                            {[1, 2, 3, 4, 5].map((rating) => {
                              const count = responses.filter(r => {
                                const answer = answers[r.id]?.find(a => a.field_id === selectedQuestion);
                                return answer?.answer_text === String(rating);
                              }).length;
                              
                              return (
                                <div key={rating} className="p-3 sm:p-4 bg-muted/30 rounded-lg border">
                                  <div className="flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
                                    <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                                      <div className="flex gap-1">
                                        {Array.from({ length: rating }).map((_, i) => (
                                          <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                                        ))}
                                      </div>
                                      <span className="break-words flex-1 font-medium text-sm sm:text-base">{rating} Star{rating !== 1 ? 's' : ''}</span>
                                    </div>
                                    <span className="text-primary font-bold text-base sm:text-lg shrink-0">{count}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2">
                             {responses.map((response, idx) => {
                              const ans = answers[response.id]?.find((a) => a.field_id === selectedQuestion);
                              return (
                                <div key={response.id} className="p-3 sm:p-4 bg-muted/30 rounded-lg border">
                                  <div className="flex items-start gap-2">
                                    <span className="font-semibold text-primary text-sm shrink-0">#{idx + 1}:</span>
                                    <div className="break-words text-sm flex-1">
                                       {field.field_type === 'file_upload' && ans?.answer_file ? (
                                        <div className="inline-flex items-center gap-2">
                                          <div className="inline-flex items-center gap-2 px-2 py-1 bg-background rounded border text-xs">
                                            <FileText className="w-3 h-3" />
                                            <span className="truncate max-w-[120px]">{ans.answer_file.split('/').pop()}</span>
                                          </div>
                                          <Button 
                                            size="sm" 
                                            variant="ghost"
                                            className="h-6 w-6 p-0"
                                            onClick={() => setFileViewDialog({
                                              isOpen: true,
                                              fileUrl: ans.answer_file!,
                                              fileName: ans.answer_file!.split('/').pop() || 'file'
                                            })}
                                          >
                                            <Eye className="w-3 h-3" />
                                          </Button>
                                        </div>
                                      ) : ans?.answer_text ? (
                                        ans.answer_text
                                      ) : (
                                        <span className="text-muted-foreground italic">No answer</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })()}
              </div>
            )}

            {activeView === "individual" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base sm:text-lg">Jump to Response</CardTitle>
                    <div className="flex gap-2 items-center">
                      <input
                        type="number"
                        min="1"
                        max={responses.length}
                        placeholder={`Enter 1-${responses.length}`}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const value = parseInt(e.currentTarget.value);
                            if (value >= 1 && value <= responses.length) {
                              setSelectedResponseIndex(value - 1);
                            }
                          }
                        }}
                      />
                      <Select 
                        value={selectedResponseIndex.toString()} 
                        onValueChange={(v) => setSelectedResponseIndex(parseInt(v))}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Or select from dropdown" />
                        </SelectTrigger>
                        <SelectContent>
                          {responses.map((response, idx) => (
                            <SelectItem key={response.id} value={idx.toString()}>
                              Response {idx + 1} - {formatDate(response.submitted_at)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardHeader>
                </Card>

                {responses[selectedResponseIndex] && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base sm:text-lg">Response {selectedResponseIndex + 1}</CardTitle>
                      <CardDescription>
                        Submitted on {formatDate(responses[selectedResponseIndex].submitted_at)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {fields.map((field) => {
                        const ans = answers[responses[selectedResponseIndex].id]?.find(
                          (a) => a.field_id === field.id
                        );
                        return (
                          <div key={field.id} className="border-b pb-4 last:border-0">
                            <Label className="text-sm sm:text-base font-semibold mb-2 block">
                              {field.label}
                            </Label>
                            <div className="p-3 bg-muted/30 rounded-md text-sm break-words">
                              {field.field_type === 'file_upload' && ans?.answer_file ? (
                                <div className="inline-flex items-center gap-2">
                                  <div className="inline-flex items-center gap-2 px-3 py-2 bg-background rounded border">
                                    <FileText className="w-4 h-4" />
                                    <span className="text-sm truncate max-w-[150px]">{ans.answer_file.split('/').pop()}</span>
                                  </div>
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => setFileViewDialog({
                                      isOpen: true,
                                      fileUrl: ans.answer_file!,
                                      fileName: ans.answer_file!.split('/').pop() || 'file'
                                    })}
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                </div>
                              ) : ans?.answer_text ? (
                                ans.answer_text
                              ) : (
                                <span className="text-muted-foreground italic">No answer provided</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <FileViewDialog
        isOpen={fileViewDialog.isOpen}
        onClose={() => setFileViewDialog({ isOpen: false, fileUrl: "", fileName: "" })}
        fileUrl={fileViewDialog.fileUrl}
        fileName={fileViewDialog.fileName}
      />
    </div>
  );
};

export default Responses;
