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
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, LabelList } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileViewDialog } from "@/components/FileViewDialog";

interface Form {
  id: string;
  title: string;
  is_quiz?: boolean; // ✅ Add this line
}

interface Response {
  id: string;
  submitted_at: string;
  score?: number; // ✅ Add this
  total_questions?: number;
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
  correct_answer?: string | string[] | null;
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
  const isMobile = window.innerWidth < 768;


  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (!session?.user) {
  // Save the intended URL (current route) for redirect after login
  try {
    localStorage.setItem("redirectAfterLogin", window.location.pathname + window.location.search);
  } catch (e) { /* noop if storage blocked */ }
  navigate("/auth");
}

      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (!session?.user) {
  // Save the intended URL (current route) for redirect after login
  try {
    localStorage.setItem("redirectAfterLogin", window.location.pathname + window.location.search);
  } catch (e) { /* noop if storage blocked */ }
  navigate("/auth");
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
  .select("id, title, is_quiz")
  .eq("id", id)
  .single<Form>();

    if (formData) {
      setForm(formData);
    }

    // Load fields
    const { data: fieldsData, error: fieldsError } = await supabase
  .from("form_fields")
  .select("id, label, position, field_type, options, correct_answer")
  .eq("form_id", id)
  .order("position");

if (fieldsError) {
  console.error("Error loading fields:", fieldsError);
  toast.error("Failed to load fields");
  return;
}

if (fieldsData && Array.isArray(fieldsData)) {
  const typedFields: Field[] = fieldsData.map((f: any) => ({
    id: f.id,
    label: f.label,
    position: f.position,
    field_type: f.field_type,
    options: Array.isArray(f.options)
      ? f.options
      : (() => {
          try {
            return f.options ? JSON.parse(f.options) : null;
          } catch {
            return null;
          }
        })(),
    correct_answer: f.correct_answer,
  }));

  setFields(typedFields);
}


    // Load responses
    // ✅ Load responses (with score + total_questions)
const { data: responsesData, error: responsesError } = await supabase
  .from("form_responses")
  .select("id, respondent_email, submitted_at, score, total_questions")
  .eq("form_id", id)
  .order("submitted_at", { ascending: false })
  .throwOnError();

if (responsesError) {
  console.error("❌ Error loading responses:", responsesError);
  toast.error("Failed to load responses");
  setLoading(false);
  return;
}

if (responsesData && Array.isArray(responsesData)) {
  // ✅ Safely normalize and coerce numeric values
  const processedResponses: Response[] = responsesData.map((r: any) => ({
    id: r.id,
    submitted_at: r.submitted_at,
    score: r.score !== null && r.score !== undefined ? Number(r.score) : 0,
    total_questions:
      r.total_questions !== null && r.total_questions !== undefined
        ? Number(r.total_questions)
        : 0,
  }));

  setResponses(processedResponses);

  // ✅ Fetch all answers in parallel for performance
  const answersMap: Record<string, Answer[]> = {};
  await Promise.all(
    processedResponses.map(async (response) => {
      const { data: answersData, error: answersError } = await supabase
        .from("response_answers")
        .select("field_id, answer_text, answer_file")
        .eq("response_id", response.id);

      if (answersError) {
        console.error(`❌ Error fetching answers for ${response.id}:`, answersError);
        return;
      }

      if (answersData) {
        answersMap[response.id] = answersData;
      }
    })
  );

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


const goToIndividualResponse = (index: number) => {
  setSelectedResponseIndex(index);
  setActiveView("individual");
  setTimeout(() => {
    const section = document.querySelector("#individual-section");
    if (section) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, 100);
};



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
                  // Handle simple display-based fields (text, date, file, etc.)
const displayFields = ["short_text", "long_text", "email", "number", "date", "file_upload"];

if (displayFields.includes(field.field_type)) {
  return (
    <Card key={field.id}>
      <CardHeader>
        <CardTitle className="text-lg">{field.label}</CardTitle>
        <CardDescription>
          {fieldAnswers.length} {fieldAnswers.length === 1 ? "response" : "responses"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {fieldAnswers.length > 0 ? (
          <div className="space-y-2 max-h-[280px] overflow-y-auto pr-2">
            {responses.map((response, idx) => {
              const ans = answers[response.id]?.find((a) => a.field_id === field.id);
              const answerValue = ans?.answer_text || ans?.answer_file || "";

              return (
                <div
                  key={response.id}
                  className="flex items-start justify-between p-3 rounded-lg border bg-muted/20 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-start gap-3 w-full">
                    <span className="font-semibold text-primary text-sm shrink-0">#{idx + 1}</span>
                    <div className="flex-1 break-words text-sm">
                      {field.field_type === "file_upload" && ans?.answer_file ? (
  (() => {
    // ✅ Parse all possible formats (single string, JSON string, or array)
    let fileUrls: string[] = [];
    try {
      if (Array.isArray(ans.answer_file)) fileUrls = ans.answer_file;
      else if (typeof ans.answer_file === "string" && ans.answer_file.includes("["))
        fileUrls = JSON.parse(ans.answer_file);
      else fileUrls = [ans.answer_file];
    } catch {
      fileUrls = [ans.answer_file];
    }

    return (
      <div className="flex flex-col gap-2">
        {fileUrls.map((fileUrl, fIndex) => (
          <div
            key={fIndex}
            className="flex items-center gap-2 px-3 py-2 bg-background rounded-md border text-xs"
          >
            {fIndex === 0 && (
              <span className="font-semibold text-primary text-sm mr-2">#{idx + 1}</span>
            )}
            <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
            <span className="truncate max-w-[180px] font-medium">
              {fileUrl.split("/").pop()}
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0"
              onClick={() => {
                setFileViewDialog({
                  isOpen: true,
                  fileUrl,
                  fileName: fileUrl.split("/").pop() || "uploaded-file",
                });
              }}
            >
              <Eye className="w-3 h-3" />
            </Button>
          </div>
        ))}
      </div>
    );
  })()
                      ) : field.field_type === "date" && ans?.answer_text ? (
                        <span className="inline-block bg-background px-3 py-1.5 rounded-md border text-sm font-medium">
                          {new Date(ans.answer_text).toLocaleDateString()}
                        </span>
                      ) : ans?.answer_text ? (
                        <div className="inline-flex items-center px-3 py-1.5 rounded-md bg-background border text-sm font-medium">
                          {ans.answer_text}
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic">No answer</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-muted-foreground italic text-center py-4">
            No responses yet for this question
          </p>
        )}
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

                    chartData = Array.from(answerCounts.entries())
  .map(([name, value]) => ({ name, value }))
  .sort((a, b) => {
  const aNum = parseInt(a.name);
  const bNum = parseInt(b.name);
  return (isNaN(aNum) ? 0 : aNum) - (isNaN(bNum) ? 0 : bNum);
});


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
                        <ResponsiveContainer
  width="100%"
  height={
    field.field_type === "checkbox"
      ? isMobile
        ? 280
        : 340
      : isMobile
      ? 320
      : 380
  }
>
  {field.field_type === "rating" ? (
    // ⭐ Rating (1–5 stars) — vertical bar chart
    <BarChart
      data={chartData.sort((a, b) => parseInt(a.name) - parseInt(b.name))}
      margin={{ top: 30, right: 30, left: 10, bottom: 50 }}
    >
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis
        dataKey="name"
        interval={0}
        tick={(props) => {
          const { x, y, payload } = props;
          return (
            <text
              x={x}
              y={y + (isMobile ? 10 : 0)}
              textAnchor="middle"
              fontSize={isMobile ? 11 : 13}
              fontWeight={500}
            >
              {payload.value.replace(/Stars?/g, "").trim()}
            </text>
          );
        }}
        label={{
          value: "Rating",
          position: "insideBottom",
          offset: -5,
          fontSize: isMobile ? 12 : 14,
          fontWeight: 600,
        }}
      />
      <YAxis
        allowDecimals={false}
        tick={{ fontSize: isMobile ? 11 : 13, fontWeight: 500 }}
        label={{
          value: "Responses",
          angle: -90,
          position: "insideLeft",
          fontSize: isMobile ? 12 : 14,
          fontWeight: 600,
          dy: 30,
        }}
      />
      <Tooltip
        contentStyle={{
          fontSize: "13px",
          borderRadius: "8px",
          border: "1px solid hsl(var(--border))",
          boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
        }}
      />
      <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={isMobile ? 36 : 50}>
        {chartData.map((entry, index) => {
          const rating = parseInt(entry.name);
          let fillColor = "#0ea5e9"; // blue
          if (rating <= 2) fillColor = "#ef4444"; // red
          else if (rating === 3) fillColor = "#f59e0b"; // amber
          else if (rating >= 4) fillColor = "#10b981"; // green
          return <Cell key={`cell-${index}`} fill={fillColor} />;
        })}
        <LabelList
          dataKey="value"
          position="top"
          content={({ x, y, width, value, index }: any) => {
            const total = chartData.reduce(
              (sum, d) => sum + Number(d.value || 0),
              0
            );
            const percent = ((Number(value) / total) * 100).toFixed(1);

            const xNum = Number(x ?? 0);
            const wNum = Number(width ?? 0);
            const yNum = Number(y ?? 0);

            const rating = parseInt(chartData[index].name);
            let color = "#0ea5e9";
            if (rating <= 2) color = "#ef4444";
            else if (rating === 3) color = "#f59e0b";
            else if (rating >= 4) color = "#10b981";

            return (
              <text
                x={xNum + wNum / 2}
                y={yNum - 8}
                textAnchor="middle"
                fill={color}
                fontSize={isMobile ? 11 : 14}
                fontWeight="700"
              >
                {percent}
              </text>
            );
          }}
        />
      </Bar>
    </BarChart>
  ) : field.field_type === "checkbox" ? (
    // ☑️ Checkbox — horizontal bar chart
    <BarChart
      layout="vertical"
      data={chartData.sort((a, b) => b.value - a.value)}
      margin={{
        top: 10,
        right: isMobile ? 30 : 50,
        left: isMobile ? 20 : 60,
        bottom: 10,
      }}
    >
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis
  type="number"
  domain={[
    0,
    (dataMax: number) => Math.ceil((dataMax + 1) / 5) * 5, // rounds up to nearest 5
  ]}
/>

      <YAxis
        dataKey="name"
        type="category"
        tick={{
          fontSize: isMobile ? 10 : 13,
          fontWeight: 500,
        }}
        width={isMobile ? 100 : 160}
      />
      <Tooltip
        contentStyle={{
          fontSize: "13px",
          borderRadius: "8px",
          border: "1px solid hsl(var(--border))",
          boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
        }}
      />
      <Bar
        dataKey="value"
        barSize={isMobile ? 18 : 24}
        radius={[0, 6, 6, 0]}
        fill="#6366f1"
      >
        <LabelList
          dataKey="value"
          position="right"
          formatter={(value: number) => {
            const total = chartData.reduce((sum, d) => sum + d.value, 0);
            const percent = ((value / total) * 100).toFixed(1);
            return `${percent}%`;
          }}
          style={{
            fontSize: isMobile ? 11 : 13,
            fontWeight: 600,
            fill: "#6b7280",
          }}
        />
      </Bar>
    </BarChart>
  ) : (
    // 🟣 Default Pie Chart
    <PieChart>
      <Pie
        data={chartData}
        cx="50%"
        cy="45%"
        innerRadius={40}
        outerRadius={80}
        labelLine={false}
        label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
          const RADIAN = Math.PI / 180;
          const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
          const x = cx + radius * Math.cos(-midAngle * RADIAN);
          const y = cy + radius * Math.sin(-midAngle * RADIAN);

          if (!percent) return null;

          return (
            <text
              x={x}
              y={y}
              fill="#fff"
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={12}
              fontWeight={600}
            >
              {`${(percent * 100).toFixed(0)}%`}
            </text>
          );
        }}
        dataKey="value"
      >
        {chartData.map((entry, index) => (
          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
        ))}
      </Pie>
      <Tooltip
        contentStyle={{
          fontSize: "13px",
          borderRadius: "8px",
          border: "1px solid hsl(var(--border))",
          boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
        }}
      />
      <Legend
        wrapperStyle={{
          fontSize: "13px",
          fontWeight: "500",
          lineHeight: "1.3",
        }}
      />
    </PieChart>
  )}
</ResponsiveContainer>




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
  {/* ✅ Charts for choice-type questions */}
  {showAsOptions || isRating ? (
    <>
      {/* Existing chart / count display */}
      <div className="space-y-3 mb-6">
        {showAsOptions &&
          field.options?.map((option: string) => {
            const matchingResponses = responses.filter((r) => {
              const answer = answers[r.id]?.find((a) => a.field_id === selectedQuestion);
              if (field.field_type === "checkbox") {
                try {
                  const parsed = JSON.parse(answer?.answer_text || "[]");
                  return Array.isArray(parsed) && parsed.includes(option);
                } catch {
                  return (
                    answer?.answer_text
                      ?.split(",")
                      .map((s) => s.trim())
                      .includes(option)
                  );
                }
              }
              return answer?.answer_text === option;
            });
            const count = matchingResponses.length;

            return (
              <div
                key={option}
                className="p-3 sm:p-4 bg-muted/30 rounded-lg border"
              >
                <div className="flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
                  <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-primary"></span>
                    </div>
                    <span className="break-words flex-1 font-medium text-sm sm:text-base">
                      {option}
                    </span>
                  </div>
                  <span className="text-primary font-bold text-base sm:text-lg shrink-0">
                    {count}
                  </span>
                </div>
              </div>
            );
          })}

        {/* Rating view */}
        {isRating &&
          [1, 2, 3, 4, 5].map((rating) => {
            const count = responses.filter((r) => {
              const answer = answers[r.id]?.find(
                (a) => a.field_id === selectedQuestion
              );
              return answer?.answer_text === String(rating);
            }).length;

            return (
              <div
                key={rating}
                className="p-3 sm:p-4 bg-muted/30 rounded-lg border"
              >
                <div className="flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
                  <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                    <div className="flex gap-1">
                      {Array.from({ length: rating }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-5 h-5 fill-yellow-400 text-yellow-400"
                        />
                      ))}
                    </div>
                    <span className="break-words flex-1 font-medium text-sm sm:text-base">
                      {rating} Star{rating !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <span className="text-primary font-bold text-base sm:text-lg shrink-0">
                    {count}
                  </span>
                </div>
              </div>
            );
          })}
      </div>
    </>
  ) : null}

  {/* ✅ Below chart — Individual responses for ALL field types */}
  <div className="mt-6 border-t pt-4 space-y-2">
    <h4 className="font-semibold text-base mb-3">Individual Responses</h4>
    {responses.map((response, idx) => {
      const ans = answers[response.id]?.find(
        (a) => a.field_id === selectedQuestion
      );

      let content;
      if (field.field_type === "file_upload" && ans?.answer_file) {
  // ✅ Handle multiple uploaded files
  let fileUrls: string[] = [];
  try {
    if (Array.isArray(ans.answer_file)) fileUrls = ans.answer_file;
    else if (typeof ans.answer_file === "string" && ans.answer_file.includes("["))
      fileUrls = JSON.parse(ans.answer_file);
    else fileUrls = [ans.answer_file];
  } catch {
    fileUrls = [ans.answer_file];
  }

  content = (
    <div className="flex flex-col gap-2">
      {fileUrls.map((fileUrl, fIndex) => (
        <div
          key={fIndex}
          className="flex items-center gap-2 px-3 py-2 bg-background rounded-md border text-xs"
        >
          {fIndex === 0 && (
            <span className="font-semibold text-primary text-sm mr-2">
              #{idx + 1}
            </span>
          )}
          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className="truncate max-w-[180px] font-medium">
            {fileUrl.split("/").pop()}
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0"
            onClick={() =>
              setFileViewDialog({
                isOpen: true,
                fileUrl,
                fileName: fileUrl.split("/").pop() || "uploaded-file",
              })
            }
          >
            <Eye className="w-3 h-3" />
          </Button>
        </div>
      ))}
    </div>
  );
}
 else if (field.field_type === "date" && ans?.answer_text) {
        content = (
          <span className="inline-block bg-background px-3 py-1.5 rounded-md border text-sm font-medium">
            {new Date(ans.answer_text).toLocaleDateString()}
          </span>
        );
      } else {
  content = ans?.answer_text ? (
    <span className="font-medium">
      {(() => {
        try {
          const parsed = JSON.parse(ans.answer_text);
          if (Array.isArray(parsed)) {
            return parsed.join(", ");
          }
        } catch {
          // If not JSON, return text as is
        }
        return ans.answer_text;
      })()}
    </span>
  ) : (
    <span className="text-muted-foreground italic">No answer</span>
  );
}



      return (
        <div
  key={response.id}
  className="flex items-center gap-3 bg-muted/20 p-3 rounded-md border hover:bg-muted/30 transition-colors"
>
  <button
    onClick={() => goToIndividualResponse(idx)}
    className="font-semibold text-primary text-sm hover:underline shrink-0"
  >
    #{idx + 1}
  </button>
  <div className="flex-1 break-words text-sm">{content}</div>
</div>

      );
    })}
  </div>
</CardContent>

                    </Card>
                  );
                })()}
              </div>
            )}

            {activeView === "individual" && (
  <div id="individual-section" className="space-y-6">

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
                    {form?.is_quiz && responses[selectedResponseIndex]?.score !== undefined && (
  <div className="ml-6 mb-2">
    {(() => {
      // ✅ Only count quiz fields with valid correct_answer
      const quizFieldsCount = fields.filter(
        (f) =>
          ["multiple_choice", "checkbox"].includes(f.field_type) &&
          f.correct_answer &&
          (
            Array.isArray(f.correct_answer)
              ? f.correct_answer.length > 0
              : String(f.correct_answer).trim() !== ""
          )
      ).length;

      // ✅ Dynamically color based on performance (optional but nice)
      const totalScore = responses[selectedResponseIndex].score ?? 0;
      const fullMarks = totalScore === quizFieldsCount;
      const badgeColor = fullMarks
        ? "bg-green-600"
        : totalScore > 0
        ? "bg-yellow-600"
        : "bg-red-600";

      return (
        <div
          className={`inline-block ${badgeColor} text-white px-4 py-1.5 rounded-md text-sm font-semibold shadow`}
        >
          Score: {totalScore} / {quizFieldsCount}
        </div>
      );
    })()}
  </div>
)}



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
  {field.field_type === "file_upload" && ans?.answer_file ? (
    // your existing file upload rendering logic
    (() => {
      let fileUrls: string[] = [];
      try {
        if (Array.isArray(ans.answer_file)) fileUrls = ans.answer_file;
        else if (typeof ans.answer_file === "string" && ans.answer_file.includes("[")) {
          fileUrls = JSON.parse(ans.answer_file);
        } else fileUrls = [ans.answer_file];
      } catch {
        fileUrls = [ans.answer_file];
      }

      return (
        <div className="flex flex-col gap-2">
          {fileUrls.map((fileUrl, index) => (
            <div
              key={index}
              className="inline-flex items-center gap-2 px-3 py-2 bg-background rounded border"
            >
              <span className="truncate max-w-[180px]">{fileUrl.split("/").pop()}</span>
            </div>
          ))}
        </div>
      );
    })()
  ) : ans?.answer_text ? (
    (() => {
      try {
        // ✅ Detect and cleanly display checkbox JSON arrays
        const parsed = JSON.parse(ans.answer_text);
        if (Array.isArray(parsed)) {
          return (
            <div className="flex flex-wrap gap-2">
              {parsed.map((item: string, i: number) => (
                <span
                  key={i}
                  className="px-3 py-1 rounded-full bg-background border text-xs font-medium"
                >
                  {item}
                </span>
              ))}
            </div>
          );
        }
      } catch {
        // not JSON, fall back to plain text
      }
      return <span>{ans.answer_text}</span>;
    })()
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
