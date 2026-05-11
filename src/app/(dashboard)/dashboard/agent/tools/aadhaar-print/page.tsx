import { AadhaarPrintTool } from '@/components/dashboard/agent/aadhaar-print-tool';
import { ToolPageShell } from '@/components/dashboard/agent/tool-page-shell';

export default function AadhaarPrintToolPage() {
  return (
    <ToolPageShell
      eyebrow="Utility Tools"
      title="Aadhaar / PVC Card Print Layout"
      description="Arrange Aadhaar front and back images into print-ready card layouts for PVC-size or A4 printing."
      privacyNote="Files are processed locally in your browser and are not uploaded."
    >
      <AadhaarPrintTool />
    </ToolPageShell>
  );
}
