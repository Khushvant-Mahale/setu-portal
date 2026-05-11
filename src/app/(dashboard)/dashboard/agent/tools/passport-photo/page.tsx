import { PassportPhotoMaker } from '@/components/dashboard/agent/passport-photo-maker';
import { ToolPageShell } from '@/components/dashboard/agent/tool-page-shell';

export default function PassportPhotoToolPage() {
  return (
    <ToolPageShell
      eyebrow="Utility Tools"
      title="Passport Photo Maker"
      description="Upload a portrait photo. The tool generates an A4-ready printable sheet with repeated copies and keeps processing local to the browser."
      privacyNote="Uploaded photos stay in the browser tab during processing and are not uploaded to the server."
    >
      <PassportPhotoMaker />
    </ToolPageShell>
  );
}
