import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formTemplates, categories, type FormTemplate } from "@/data/formTemplates";
import { 
  GraduationCap, Calendar, Briefcase, MessageSquare, Mail, 
  ClipboardList, BookOpen, Heart, Users, Wrench, Award, 
  ShoppingCart, AlertCircle, ArrowRight, Grid3x3, Eye
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TemplatePreviewDialog } from "./TemplatePreviewDialog";
import { Button } from "@/components/ui/button";

const iconMap: Record<string, any> = {
  GraduationCap, Calendar, Briefcase, MessageSquare, Mail,
  ClipboardList, BookOpen, Heart, Users, Wrench, Award,
  ShoppingCart, AlertCircle
};

interface FormTemplateSelectorProps {
  onSelectTemplate: (template: FormTemplate) => void;
}

export const FormTemplateSelector = ({ onSelectTemplate }: FormTemplateSelectorProps) => {
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [previewTemplate, setPreviewTemplate] = useState<FormTemplate | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const featuredTemplates = formTemplates.slice(0, 4);
  
  const filteredTemplates = selectedCategory === "all" 
    ? formTemplates 
    : formTemplates.filter(t => t.category === selectedCategory);

  const renderTemplateCard = (template: FormTemplate, featured = false) => {
    const Icon = iconMap[template.icon] || ClipboardList;
    
    return (
      <Card 
        key={template.id}
        className="hover-lift transition-all hover:border-primary/50 group"
      >
        <CardHeader className="pb-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
              <Icon className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-base line-clamp-1">{template.title}</CardTitle>
              <CardDescription className="text-xs mt-1">{template.category}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground line-clamp-2">{template.description}</p>
          <p className="text-xs text-muted-foreground mt-2">{template.fields.length} questions</p>
          <div className="flex gap-2 mt-3">
            <Button 
              size="sm" 
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewTemplate(template);
                setShowPreview(true);
              }}
              className="flex-1"
            >
              <Eye className="w-4 h-4 mr-1" />
              Preview
            </Button>
            <Button 
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onSelectTemplate(template);
                setShowAllTemplates(false);
              }}
              className="flex-1"
            >
              Use Template
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="mb-6 animate-fade-in">
      <div className="mb-3">
        <h3 className="text-lg font-semibold mb-1">Start with a Template</h3>
        <p className="text-sm text-muted-foreground">Choose a pre-built template to get started quickly</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {featuredTemplates.map(template => renderTemplateCard(template, true))}
        
        <Card 
          className="cursor-pointer hover-lift transition-all hover:border-primary/50 bg-gradient-to-br from-primary/5 to-primary/10 group"
          onClick={() => setShowAllTemplates(true)}
        >
          <CardHeader className="pb-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary/20 group-hover:bg-primary/30 transition-colors">
                <Grid3x3 className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-base">More Templates</CardTitle>
                <CardDescription className="text-xs mt-1">View all {formTemplates.length} templates</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-primary font-medium group-hover:translate-x-1 transition-transform">
              Browse all <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={showAllTemplates} onOpenChange={setShowAllTemplates}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Form Templates</DialogTitle>
            <DialogDescription>
              Choose from {formTemplates.length} professionally designed templates
            </DialogDescription>
          </DialogHeader>

          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="all">All Templates</TabsTrigger>
              {categories.map(category => (
                <TabsTrigger key={category} value={category}>
                  {category}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={selectedCategory} className="mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTemplates.map(template => renderTemplateCard(template))}
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <TemplatePreviewDialog 
        template={previewTemplate}
        open={showPreview}
        onOpenChange={setShowPreview}
        onUseTemplate={onSelectTemplate}
      />
    </div>
  );
};
