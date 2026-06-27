import { CreditCard, FileImage, FileSearch, FileText, Layers, QrCode, ScrollText, Send, Sparkles, Wrench } from 'lucide-react';
import { ToolPageShell } from '@/components/dashboard/agent/tool-page-shell';
import { UtilityToolCard } from '@/components/dashboard/agent/utility-tool-card';

export default function CyberAgentToolsPage() {
  return (
    <ToolPageShell
      eyebrow="Utility Tools"
      title="Cyber Cafe Utility Desk"
      description="Open privacy-first browser tools for passport photos, print layouts, and quick document preparation without affecting application workflow data."
      privacyNote="Sensitive files are processed locally in the browser for these utility tools and are not stored on the portal server."
    >
      <section className="space-y-6">
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Phase 1</p>
              <h4 className="mt-1 text-xl font-semibold text-slate-900">Ready Tools</h4>
            </div>
            <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
              Live Now
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <UtilityToolCard
              title="PDF ↔ Image Converter"
              description="Convert multiple images into a combined PDF document or extract standalone high-res images from any PDF."
              href="/dashboard/agent/tools/pdf-image-convert"
              icon={FileImage}
            />
            <UtilityToolCard
              title="PDF & Document Merger"
              description="Combine multiple PDF files and scanned images into a single ordered PDF file with 100% browser privacy."
              href="/dashboard/agent/tools/pdf-merge"
              icon={Layers}
            />
            <UtilityToolCard
              title="PDF Compression & Optimizer"
              description="Compress PDF documents and scanned pages to meet portal upload limits (250 KB / 500 KB) with 100% browser privacy."
              href="/dashboard/agent/tools/pdf-compress"
              icon={FileText}
            />
            <UtilityToolCard
              title="Image Resize & Compress"
              description="Resize dimensions and compress image files (JPEG, PNG) locally for document uploads."
              href="/dashboard/agent/tools/image-compress"
              icon={Sparkles}
            />
            <UtilityToolCard
              title="Passport Photo Maker"
              description="Upload one portrait, pick a print size preset, and generate an A4 sheet with multiple photo copies."
              href="/dashboard/agent/tools/passport-photo"
              icon={FileImage}
            />
            <UtilityToolCard
              title="Aadhaar/PVC Card Print Layout"
              description="Arrange front and back images into PVC-size or A4-ready printable layouts with local processing."
              href="/dashboard/agent/tools/aadhaar-print"
              icon={CreditCard}
            />
          </div>
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">Pipeline</p>
              <h4 className="mt-1 text-xl font-semibold text-slate-900">Upcoming Tools</h4>
            </div>
            <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-700">
              Coming Soon
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <UtilityToolCard
              title="QR File Share"
              description="Quick handoff links and local file transfer helpers for customers waiting at the counter."
              icon={QrCode}
              status="coming-soon"
            />
            <UtilityToolCard
              title="Poster Maker"
              description="Rapid poster and notice layouts for government announcements, shop boards, and campaign materials."
              icon={ScrollText}
              status="coming-soon"
            />
            <UtilityToolCard
              title="Mini Bank Hisab"
              description="A lightweight daybook for tracking micro-balance activity and walk-in customer dues."
              icon={Wrench}
              status="coming-soon"
            />
            <UtilityToolCard
              title="Smart Reply"
              description="Fast template replies for service follow-ups, WhatsApp guidance, and common customer questions."
              icon={Send}
              status="coming-soon"
            />
            <UtilityToolCard
              title="Resume Maker"
              description="Guided resume drafting and print-ready templates for cyber cafe customer requests."
              icon={FileSearch}
              status="coming-soon"
            />
          </div>
        </div>
      </section>
    </ToolPageShell>
  );
}
