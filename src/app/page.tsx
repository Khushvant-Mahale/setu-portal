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
    <main className="relative min-h-screen overflow-hidden px-4 py-7 sm:px-8 sm:py-9 lg:px-12 lg:py-12">
      <div className="pointer-events-none absolute inset-0 opacity-80">
        <div className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="absolute -top-24 left-1/3 h-[22rem] w-[22rem] rounded-full bg-indigo-300/15 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-blue-300/10 blur-3xl" />
      </div>

      <div className="relative mx-auto grid w-full max-w-[92rem] gap-6 xl:grid-cols-[1.62fr_0.78fr] xl:gap-8 xl:items-start">
        <PortalHeroSection categories={serviceCategories} />
        <LoginPanel />
      </div>
    </main>
  );
}