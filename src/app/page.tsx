import {
  BadgeCheck,
  FileText,
  FolderOpen,
  HeartPulse,
  IdCard,
  Image,
  Landmark,
  MapPin,
  Plane,
  Scissors,
  Shield,
  Wrench,
} from 'lucide-react';
import { LoginPanel } from '@/components/portal/login-panel';
import { PortalHeroSection } from '@/components/portal/portal-hero-section';
import { ServiceCategorySection } from '@/components/portal/service-category-section';

const serviceCategories = [
  {
    title: 'Services to Citizen',
    services: [
      { label: 'Income Certificate', href: '/dashboard/user', icon: FileText },
      { label: 'Domicile', href: '/dashboard/user', icon: MapPin },
      { label: 'Caste Certificate', href: '/dashboard/user', icon: BadgeCheck },
      { label: 'Non-Creamy Layer', href: '/dashboard/user', icon: Shield },
    ],
  },
  {
    title: 'Government Services',
    services: [
      { label: 'Aadhaar Services', href: '/dashboard/agent', icon: IdCard },
      { label: 'Ayushman', href: '/dashboard/agent', icon: HeartPulse },
      { label: 'Passport', href: '/dashboard/processor', icon: Plane },
      { label: 'Pension', href: '/dashboard/admin', icon: Landmark },
    ],
  },
  {
    title: 'Utility Tools',
    services: [
      { label: 'PDF Tools', href: '/dashboard/user', icon: FolderOpen },
      { label: 'Passport Photo', href: '/dashboard/user', icon: Image },
      { label: 'Document Trim', href: '/dashboard/user', icon: Scissors },
      { label: 'Service Utilities', href: '/dashboard/user', icon: Wrench },
    ],
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#03113f] text-white">
      <section className="relative overflow-hidden bg-[radial-gradient(circle_at_8%_0%,rgba(167,232,255,0.26),transparent_34%),radial-gradient(circle_at_82%_10%,rgba(123,197,255,0.21),transparent_30%),linear-gradient(140deg,#06206e_0%,#072d86_44%,#02113f_100%)] px-4 pb-0 pt-0 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[92rem] rounded-b-[2rem] bg-white/8 px-4 py-8 shadow-[0_24px_70px_rgba(1,9,33,0.42)] ring-1 ring-white/15 backdrop-blur sm:px-6 lg:px-8">
          <div className="grid gap-8 py-8 xl:grid-cols-[1.62fr_0.78fr] xl:items-start xl:gap-10">
            <PortalHeroSection />
            <LoginPanel />
          </div>

          <section className="overflow-hidden rounded-[1.75rem] border border-white/25 bg-gradient-to-b from-[#1b3f9b]/72 via-[#11337f]/72 to-[#0f2a69]/72 shadow-[0_30px_80px_rgba(1,9,33,0.5)] ring-1 ring-white/10 backdrop-blur-lg">
            <div className="border-b border-white/20 bg-white/10 px-5 py-4 text-white sm:px-7">
              <p className="text-sm font-semibold tracking-[0.06em] sm:text-base">Public Service Categories</p>
              <p className="mt-1 text-xs text-blue-100 sm:text-sm">
                Select a service tile to continue with online or assisted processing.
              </p>
            </div>
            <div className="space-y-7 px-4 py-5 sm:px-6 sm:py-6 lg:px-7">
              {serviceCategories.map((category) => (
                <ServiceCategorySection key={category.title} title={category.title} services={category.services} />
              ))}
            </div>
          </section>
        </div>
      </section>

      <footer className="bg-slate-950 px-4 py-8 text-slate-300 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-[92rem] gap-6 md:grid-cols-[1.4fr_0.8fr] md:items-start">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-300">Setu Portal</p>
            <h2 className="mt-3 text-xl font-semibold text-white">Public service access, simplified</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
              A single portal for citizens, agents, and administrators to manage applications, documents, and service workflows.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm font-semibold">
            <a href="/login" className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white hover:bg-white/10">
              Login
            </a>
            <a href="/register" className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white hover:bg-white/10">
              Register
            </a>
            <a href="/dashboard" className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white hover:bg-white/10">
              Dashboard
            </a>
            <a href="/dashboard/user" className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white hover:bg-white/10">
              Citizen Services
            </a>
          </div>
        </div>
        <div className="mx-auto mt-7 flex max-w-[92rem] flex-col gap-2 border-t border-white/10 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 Setu Portal. All rights reserved.</p>
          <p>Accessible government service portal for Maharashtra citizens and agents.</p>
        </div>
      </footer>
    </main>
  );
}
