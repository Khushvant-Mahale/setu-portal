import { PdfImageConvertTool } from '@/components/dashboard/agent/pdf-image-convert-tool';
import { ToolPageShell } from '@/components/dashboard/agent/tool-page-shell';

export default function PdfImageConvertToolPage() {
  return (
    <ToolPageShell
      eyebrow="Utility Tools"
      title="PDF ↔ Image Converter Suite"
      description="Convert multiple images into a single PDF document or extract standalone high-resolution page images from any PDF."
      privacyNote="Files are processed entirely inside your browser and are never uploaded to any external server."
    >
      <PdfImageConvertTool />
    </ToolPageShell>
  );
}
