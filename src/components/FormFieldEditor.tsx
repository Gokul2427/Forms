import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { GripVertical, Trash2, Plus, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

interface FormField {
  id?: string;
  field_type: string;
  label: string;
  description: string;
  is_required: boolean;
  options: string[] | null;
  position: number;
  page_number?: number;
  file_upload_settings?: any;
  correct_answer?: string | string[] | null;

}

interface FormFieldEditorProps {
  field: FormField;
  index: number;
  onUpdate: (index: number, updates: Partial<FormField>) => void;
  onRemove: (index: number) => void;
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDragEnd: () => void;
  form?: { is_quiz?: boolean };
}

const FIELD_TYPES = [
  { value: "short_text", label: "Short Text" },
  { value: "long_text", label: "Long Text" },
  { value: "multiple_choice", label: "Multiple Choice" },
  { value: "checkbox", label: "Checkboxes" },
  { value: "dropdown", label: "Dropdown" },
  { value: "email", label: "Email" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "rating", label: "Rating" },
  { value: "file_upload", label: "File Upload" },
];

export const FormFieldEditor = ({
  field,
  index,
  onUpdate,
  onRemove,
  onDragStart,
  onDragOver,
  onDragEnd,
  form,
}: FormFieldEditorProps) => {
  const [options, setOptions] = useState<string[]>(
    field.options || (field.field_type === "multiple_choice" || field.field_type === "checkbox" 
      ? ["Option 1", "Option 2"] 
      : [])
  );

  const handleOptionChange = (optionIndex: number, value: string) => {
    const newOptions = [...options];
    newOptions[optionIndex] = value;
    setOptions(newOptions);
    onUpdate(index, { options: newOptions });
  };

  const handleAddOption = () => {
    const newOptions = [...options, ""];
    setOptions(newOptions);
    onUpdate(index, { options: newOptions });
  };

  const handleRemoveOption = (optionIndex: number) => {
    const newOptions = options.filter((_, i) => i !== optionIndex);
    setOptions(newOptions);
    onUpdate(index, { options: newOptions });
  };

  const handleFieldTypeChange = (newType: string) => {
    const needsOptions = ["multiple_choice", "checkbox", "dropdown"].includes(newType);
    onUpdate(index, {
      field_type: newType,
      options: needsOptions ? (options.length > 0 ? options : ["Option 1", "Option 2"]) : null,
    });
  };

  const needsOptions = ["multiple_choice", "checkbox", "dropdown"].includes(field.field_type);

  return (
    <Card className="hover:shadow-md transition-all relative group">
      <CardContent className="pt-6 space-y-4">
        <div className="flex items-start gap-4">
          <div
            draggable
            onDragStart={(e) => {
              e.stopPropagation();
              onDragStart(index);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDragOver(index);
            }}
            onDragEnd={onDragEnd}
            className="cursor-grab active:cursor-grabbing shrink-0 mt-2 hover:bg-muted/50 rounded p-1 transition-colors"
          >
            <GripVertical className="w-5 h-5 text-muted-foreground" />
          </div>
          <div className="flex-1 space-y-4">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Question Type</Label>
                  <Select value={field.field_type} onValueChange={handleFieldTypeChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FIELD_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Page Number</Label>
                  <Select
                    value={String(field.page_number || 1)}
                    onValueChange={(value) => onUpdate(index, { page_number: parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(page => (
                        <SelectItem key={page} value={String(page)}>
                          Page {page}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Switch
                  checked={field.is_required}
                  onCheckedChange={(checked) => onUpdate(index, { is_required: checked })}
                />
                <Label>Required field</Label>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Question</Label>
              <Input
                value={field.label}
                onChange={(e) => onUpdate(index, { label: e.target.value })}
                placeholder="Enter your question"
              />
            </div>

            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Input
                value={field.description}
                onChange={(e) => onUpdate(index, { description: e.target.value })}
                placeholder="Add a description"
              />
            </div>

            {needsOptions && (
              <div className="space-y-3">
                <Label>Options</Label>
                <div className="space-y-2">
                  {options.map((option, optionIndex) => (
                    <div key={optionIndex} className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full border-2 border-muted-foreground shrink-0" />
                      <Input
                        value={option}
                        onChange={(e) => handleOptionChange(optionIndex, e.target.value)}
                        placeholder=""
                        className="flex-1"
                      />
                      {options.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveOption(optionIndex)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddOption}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Option
                  </Button>
                </div>
              </div>
            )}

            {form?.is_quiz && (field.field_type === "multiple_choice" || field.field_type === "checkbox") && (
  <div className="mt-4 space-y-2 border-t pt-4">
    <Label>Correct Answer</Label>

    {/* 🔒 Prevent crash if options are missing */}
    {!field.options || field.options.length === 0 ? (
      <p className="text-xs text-muted-foreground italic">
        Add options above before selecting a correct answer.
      </p>
    ) : field.field_type === "multiple_choice" ? (
      // 🎯 Single Correct Answer (MCQ)
      <Select
        value={
          Array.isArray(field.correct_answer)
            ? field.correct_answer[0]
            : (field.correct_answer as string) || undefined
        }
        onValueChange={(value) => onUpdate(index, { correct_answer: value })}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select correct answer" />
        </SelectTrigger>
        <SelectContent>
          {(field.options || [])
            .filter((opt) => opt && opt.trim() !== "")
            .map((opt, idx) => (
              <SelectItem key={idx} value={opt}>
                {opt}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    ) : (
      // ✅ Multiple Correct Answers (Checkbox)
      <div className="space-y-2">
        {(field.options || []).map((opt, idx) => {
          const current = Array.isArray(field.correct_answer)
            ? field.correct_answer
            : typeof field.correct_answer === "string"
            ? [field.correct_answer]
            : [];
          const isChecked = current.includes(opt);

          return (
            <div key={idx} className="flex items-center space-x-2">
              <Checkbox
                checked={isChecked}
                onCheckedChange={(checked) => {
                  const updated = checked
                    ? [...current, opt]
                    : current.filter((x) => x !== opt);
                  onUpdate(index, { correct_answer: updated });
                }}
              />
              <Label>{opt}</Label>
            </div>
          );
        })}
      </div>
    )}
  </div>
)}




            {field.field_type === 'file_upload' && (
              <div className="space-y-3 pt-3 border-t">
                <Label>File Upload Settings</Label>
                <div className="space-y-2">
                  <Label htmlFor={`allowed-types-${index}`} className="text-sm">Allowed File Types</Label>
                  <Select
                    value={
                      (field as any).file_upload_settings?.allowedTypes 
                        ? (field as any).file_upload_settings.allowedTypes.join(',')
                        : 'all'
                    }
                    onValueChange={(value) => {
                      const types = value === 'all' ? [] : value.split(',');
                      onUpdate(index, {
                        file_upload_settings: {
                          ...((field as any).file_upload_settings || {}),
                          allowedTypes: types.length > 0 ? types : undefined
                        }
                      } as any);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select file types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Files</SelectItem>
                      <SelectItem value=".pdf">.pdf (PDF Documents)</SelectItem>
                      <SelectItem value=".doc,.docx">.doc, .docx (Word Documents)</SelectItem>
                      <SelectItem value=".jpg,.jpeg,.png">.jpg, .png (Images)</SelectItem>
                      <SelectItem value=".pdf,.doc,.docx">.pdf, .doc, .docx (Documents)</SelectItem>
                      <SelectItem value=".xls,.xlsx">.xls, .xlsx (Excel)</SelectItem>
                      <SelectItem value=".zip,.rar">.zip, .rar (Archives)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`max-size-${index}`} className="text-sm">Max File Size (MB)</Label>
                  <Input
                    id={`max-size-${index}`}
                    type="number"
                    placeholder="e.g., 5"
                    value={(field as any).file_upload_settings?.maxSize?.toString() || ''}
                    onChange={(e) => {
                      const value = e.target.value ? parseInt(e.target.value) : undefined;
                      onUpdate(index, {
                        file_upload_settings: {
                          ...((field as any).file_upload_settings || {}),
                          maxSize: value
                        }
                      } as any);
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`max-files-${index}`} className="text-sm">Max Number of Files</Label>
                  <Input
                    id={`max-files-${index}`}
                    type="number"
                    placeholder="e.g., 1"
                    value={(field as any).file_upload_settings?.maxFiles?.toString() || ''}
                    onChange={(e) => {
                      const value = e.target.value ? parseInt(e.target.value) : undefined;
                      onUpdate(index, {
                        file_upload_settings: {
                          ...((field as any).file_upload_settings || {}),
                          maxFiles: value
                        }
                      } as any);
                    }}
                  />
                </div>
              </div>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={() => onRemove(index)}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
