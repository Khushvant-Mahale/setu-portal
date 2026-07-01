import { ResumeBuilder } from '@/components/dashboard/agent/resume-builder';
import { ToolPageShell } from '@/components/dashboard/agent/tool-page-shell';

export default function ResumeBuilderToolPage() {
  return (
    <ToolPageShell
      eyebrow="Utility Tools"
      title="Resume & Bio-data Builder"
      description="Enter customer details to draft a structured professional resume. The builder includes print-ready layouts configured to format on standard A4 paper."
      privacyNote="All data processed inside this builder remains inside the local browser tab and is never synced to the server."
    >
      <ResumeBuilder />
    </ToolPageShell>
  );
}
