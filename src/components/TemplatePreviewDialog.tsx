import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import type { FormTemplate } from "@/data/formTemplates";

interface TemplatePreviewDialogProps {
  template: FormTemplate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUseTemplate: (template: FormTemplate) => void;
}

export const TemplatePreviewDialog = ({ template, open, onOpenChange, onUseTemplate }: TemplatePreviewDialogProps) => {
  if (!template) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 p-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <DialogTitle>{template.title}</DialogTitle>
              <DialogDescription>{template.description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-2 border-b">
            <div>
              <p className="text-sm text-muted-foreground">Category: {template.category}</p>
              <p className="text-sm text-muted-foreground">{template.fields.length} questions</p>
            </div>
            <Button onClick={() => {
              onUseTemplate(template);
              onOpenChange(false);
            }}>
              Use This Template
            </Button>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold">Preview Questions:</h4>
            {template.fields.map((field, index) => (
              <Card key={index}>
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <Label className="text-base">
                      {index + 1}. {field.label}
                      {field.is_required && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    {field.description && (
                      <p className="text-sm text-muted-foreground">{field.description}</p>
                    )}
                    <p className="text-xs text-muted-foreground capitalize">
                      Type: {field.field_type.replace(/_/g, ' ')}
                    </p>
                    {field.options && field.options.length > 0 && (
                      <div className="pl-4 space-y-1">
                        {field.options.map((option, idx) => (
                          <p key={idx} className="text-sm text-muted-foreground">• {option}</p>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
