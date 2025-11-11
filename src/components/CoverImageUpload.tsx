import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, X, ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

interface CoverImageUploadProps {
  currentImage: string | null;
  onImageChange: (imageUrl: string | null) => void;
}

const defaultCovers = [
  "/covers/cover2.png",
  "/covers/cover1.png",
 // "/covers/cover3.png",
 // "/covers/cover4.png",
 // "/covers/cover5.png",
];

export const CoverImageUpload = ({ currentImage, onImageChange }: CoverImageUploadProps) => {
  const [preview, setPreview] = useState<string | null>(currentImage || defaultCovers[0]);
  const [index, setIndex] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image size should be less than 2MB");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setPreview(result);
      onImageChange(result);
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = () => {
    setPreview(null);
    onImageChange(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleNext = () => {
    const newIndex = (index + 1) % defaultCovers.length;
    setIndex(newIndex);
    setPreview(defaultCovers[newIndex]);
    onImageChange(defaultCovers[newIndex]);
  };

  const handlePrev = () => {
    const newIndex = (index - 1 + defaultCovers.length) % defaultCovers.length;
    setIndex(newIndex);
    setPreview(defaultCovers[newIndex]);
    onImageChange(defaultCovers[newIndex]);
  };

  return (
    <div className="relative group space-y-2 w-full rounded-lg overflow-hidden border bg-muted/20">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Image Preview */}
      {preview ? (
        <div className="relative w-full">
          <img
            src={preview}
            alt="Cover"
            className="w-full h-48 object-cover rounded-lg transition-all duration-300 group-hover:opacity-90"
          />

          {/* Prev / Next controls (only visible on hover) */}
          <div className="absolute inset-0 flex justify-between items-center px-3 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="secondary"
              size="icon"
              className="bg-white/90 hover:bg-white"
              onClick={handlePrev}
            >
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              className="bg-white/90 hover:bg-white"
              onClick={handleNext}
            >
              <ChevronRight className="w-5 h-5 text-gray-700" />
            </Button>
          </div>

          {/* Remove Button */}
          <Button
            variant="destructive"
            size="icon"
            onClick={handleRemove}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X className="w-4 h-4" />
          </Button>

          {/* Upload from local */}
          <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <label className="cursor-pointer flex items-center bg-white/90 text-xs px-3 py-1.5 rounded-md shadow hover:bg-white transition">
              <Upload className="w-4 h-4 mr-1" /> Upload
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />
            </label>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          className="w-full h-32 border-dashed flex flex-col items-center justify-center"
        >
          <ImageIcon className="w-8 h-8 mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Click to upload or select a default</p>
          <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 2MB</p>
        </Button>
      )}
    </div>
  );
};
