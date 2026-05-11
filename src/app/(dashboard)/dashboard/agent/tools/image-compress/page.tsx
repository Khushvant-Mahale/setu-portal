import { ImageCompressTool } from '@/components/dashboard/agent/image-compress-tool';
import { ToolPageShell } from '@/components/dashboard/agent/tool-page-shell';

export default function ImageCompressToolPage() {
  return (
    <ToolPageShell
      eyebrow="Utility Tools"
      title="Image Resize & Compress"
      description="Resize and compress photos locally for document uploads, form-size limits, or quick counter service requests."
      privacyNote="Files are processed entirely in your browser. PDF support is intentionally limited in this first phase."
    >
      <ImageCompressTool />
    </ToolPageShell>
  );
}
