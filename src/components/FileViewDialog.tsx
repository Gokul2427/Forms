import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, X } from "lucide-react";

interface FileViewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl: string;
  fileName: string;
}

export const FileViewDialog = ({ isOpen, onClose, fileUrl, fileName }: FileViewDialogProps) => {
  const fileExtension = fileName.split('.').pop()?.toLowerCase();
  const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(fileExtension || '');
  const isPdf = fileExtension === 'pdf';
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0">
        <DialogHeader className="p-4 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base truncate pr-4">{fileName}</DialogTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(fileUrl, '_blank')}
            >
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
          </div>
        </DialogHeader>
        <div className="overflow-auto p-4 bg-muted/20" style={{ maxHeight: 'calc(90vh - 80px)' }}>
          {isImage ? (
            <div className="flex items-center justify-center">
              <img 
                src={fileUrl} 
                alt={fileName}
                className="max-w-full h-auto rounded-lg shadow-lg"
              />
            </div>
          ) : isPdf ? (
            <iframe
              src={`https://docs.google.com/gview?url=${encodeURIComponent(fileUrl)}&embedded=true`}
              className="w-full h-[70vh] rounded-lg bg-white"
              title={fileName}
            />
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                Preview not available for this file type
              </p>
              <Button
                variant="outline"
                onClick={() => window.open(fileUrl, '_blank')}
              >
                <Download className="w-4 h-4 mr-2" />
                Download File
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
