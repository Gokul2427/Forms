import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Share2, Copy, Check, Link2, Code, Mail } from "lucide-react";
import { toast } from "sonner";
import { FaWhatsapp, FaFacebook, FaInstagram, FaLinkedin } from "react-icons/fa";

interface ShareDialogProps {
  formId: string;
  formTitle: string;
  trigger?: React.ReactNode;
}

export const ShareDialog = ({ formId, formTitle, trigger }: ShareDialogProps) => {
  const [copied, setCopied] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  const formUrl = `${window.location.origin}/f/${formId}`;
  const embedCode = `<iframe src="${formUrl}" width="100%" height="600" frameborder="0" marginheight="0" marginwidth="0">Loading…</iframe>`;

  const copyToClipboard = (text: string, type: "link" | "embed") => {
    navigator.clipboard.writeText(text);
    if (type === "link") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setCopiedEmbed(true);
      setTimeout(() => setCopiedEmbed(false), 2000);
    }
    toast.success("Copied to clipboard!");
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Share "{formTitle}"</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="link" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="link">
              <Link2 className="w-4 h-4 mr-2" />
              Link
            </TabsTrigger>
            <TabsTrigger value="embed">
              <Code className="w-4 h-4 mr-2" />
              Embed
            </TabsTrigger>
          </TabsList>

          <TabsContent value="link" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Public Form Link</Label>
              <div className="flex gap-2">
                <Input value={formUrl} readOnly className="font-mono text-sm" />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(formUrl, "link")}
                  className="shrink-0"
                >
                  {copied ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Anyone with this link can view and submit the form
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t">
              <Label>Share via Social Media</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => {
                    const text = encodeURIComponent(`Check out this form: ${formTitle}`);
                    window.open(`https://wa.me/?text=${text}%20${encodeURIComponent(formUrl)}`, '_blank');
                  }}
                >
                  <FaWhatsapp className="w-5 h-5 text-green-500" />
                  WhatsApp
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => {
                    const subject = encodeURIComponent(formTitle);
                    const body = encodeURIComponent(`Check out this form: ${formUrl}`);
                    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
                  }}
                >
                  <Mail className="w-5 h-5 text-blue-500" />
                  Email
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => {
                    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(formUrl)}`, '_blank');
                  }}
                >
                  <FaFacebook className="w-5 h-5 text-blue-600" />
                  Facebook
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => {
                    toast.info("Share this link on Instagram");
                    copyToClipboard(formUrl, "link");
                  }}
                >
                  <FaInstagram className="w-5 h-5 text-pink-500" />
                  Instagram
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => {
                    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(formUrl)}`, '_blank');
                  }}
                >
                  <FaLinkedin className="w-5 h-5 text-blue-700" />
                  LinkedIn
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="embed" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Embed Code</Label>
              <div className="relative">
                <textarea
                  value={embedCode}
                  readOnly
                  className="w-full h-32 p-3 font-mono text-xs border rounded-md bg-muted/50 resize-none"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(embedCode, "embed")}
                  className="absolute top-2 right-2"
                >
                  {copiedEmbed ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Copy this code to embed the form in your website
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
