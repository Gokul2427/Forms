import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle, ArrowLeft } from "lucide-react";

interface Form {
  id: string;
  title: string;
  is_quiz?: boolean;
}

interface FormField {
  id: string;
  label: string;
  field_type: string;
  options: string[] | null;
  correct_answer?: string | string[] | null;

}

interface ResponseAnswer {
  field_id: string;
  answer_text: string | null;
  answer_file: string | null;
}

const QuizResult = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<Form | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [answers, setAnswers] = useState<ResponseAnswer[]>([]);
  const [score, setScore] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadQuizData();
    }
  }, [id]);

  const loadQuizData = async () => {
    setLoading(true);

    // 1️⃣ Load form
    const { data: formData } = await supabase
      .from("forms")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!formData) {
      setLoading(false);
      return;
    }

    setForm(formData);

    // 2️⃣ Load fields with correct answers
    const { data: fieldsData } = await supabase
  .from("form_fields")
  .select("*")
  .eq("form_id", id)
  .order("position") as unknown as { data: FormField[] };


    // 3️⃣ Load user’s latest response
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: responseData } = await supabase
      .from("form_responses")
      .select("id")
      .eq("form_id", id)
      .eq("respondent_email", user.email)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!responseData) {
      setLoading(false);
      return;
    }

    const { data: answersData } = await supabase
      .from("response_answers")
      .select("*")
      .eq("response_id", responseData.id);

    setFields(fieldsData || []);
    setAnswers(answersData || []);

    // 4️⃣ Calculate score
    let scoreCount = 0;
    (fieldsData || []).forEach((f) => {
      const userAnswer = answersData?.find((a) => a.field_id === f.id)?.answer_text;
      if (f.correct_answer) {
        if (Array.isArray(f.correct_answer)) {
          const correctArray = f.correct_answer.map(String).sort();
          const userArray = JSON.parse(userAnswer || "[]").map(String).sort();
          if (JSON.stringify(correctArray) === JSON.stringify(userArray)) {
            scoreCount++;
          }
        } else if (String(userAnswer).trim() === String(f.correct_answer).trim()) {
          scoreCount++;
        }
      }
    });

    setScore(scoreCount);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!form) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Quiz not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-background via-muted/10 to-background">
      <div className="max-w-3xl mx-auto">
        <Card className="mb-6 border-t-4" style={{ borderTopColor: "#F9423A" }}>
          <CardHeader>
            <CardTitle className="text-2xl font-bold">
              {form.title} - Results
            </CardTitle>
            <p className="text-muted-foreground mt-2">
              Your Score: <span className="font-semibold">{score}</span> /{" "}
              {fields.length}
            </p>
          </CardHeader>
        </Card>

        {fields.map((f, idx) => {
          const userAnswer = answers.find((a) => a.field_id === f.id)?.answer_text;
          const correct = f.correct_answer;
          const isCorrect =
            String(userAnswer).trim() === String(correct).trim();

          return (
            <Card key={f.id} className="mb-4">
              <CardContent className="pt-4">
                <h3 className="font-semibold mb-2">
                  {idx + 1}. {f.label}
                </h3>

                <div className="ml-4 space-y-1">
                  <p>
                    <strong>Your answer:</strong>{" "}
                    <span
                      className={
                        isCorrect
                          ? "text-green-600 font-medium"
                          : "text-red-600 font-medium"
                      }
                    >
                      {userAnswer || "No answer"}
                    </span>
                  </p>
                  {!isCorrect && correct && (
                    <p>
                      <strong>Correct answer:</strong>{" "}
                      <span className="text-green-600 font-medium">
                        {Array.isArray(correct)
                          ? correct.join(", ")
                          : correct}
                      </span>
                    </p>
                  )}
                </div>

                {isCorrect ? (
                  <CheckCircle2 className="text-green-600 mt-2" />
                ) : (
                  <XCircle className="text-red-600 mt-2" />
                )}
              </CardContent>
            </Card>
          );
        })}

        <div className="mt-6 text-center">
          <Button
            onClick={() => navigate(`/f/${id}`)}
            variant="outline"
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Form
          </Button>
        </div>
      </div>
    </div>
  );
};

export default QuizResult;
