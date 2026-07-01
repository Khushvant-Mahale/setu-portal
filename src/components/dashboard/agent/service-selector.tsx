'use client';

import { useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import type { CSSProperties } from 'react';
import {
  FileText, Shield, Award, Zap, BarChart3,
  BriefcaseBusiness, Calculator, ClipboardList,
  Landmark, Layers, Wrench, Sparkles, Search, UserCheck, UtensilsCrossed, FileBadge
} from 'lucide-react';

type Service = {
  id: string;
  name: string;
  description?: string | null;
};

type ServiceSelectorProps = {
  services: Service[];
};

type CardTheme = {
  gradient: string;
  iconBg: string;
  iconColor: string;
  icon: React.ElementType;
};

// All hex values hardcoded - no Tailwind dynamic classes
const SERVICE_THEMES: Record<string, CardTheme> = {
  caste:     { gradient: 'linear-gradient(135deg,#2563eb,#1d4ed8,#3730a3)', iconBg: 'rgba(255,255,255,0.22)', iconColor: '#ffffff', icon: Shield    },
  domicile:  { gradient: 'linear-gradient(135deg,#f59e0b,#f97316,#d97706)', iconBg: 'rgba(255,255,255,0.22)', iconColor: '#ffffff', icon: Zap       },
  income:    { gradient: 'linear-gradient(135deg,#059669,#0d9488,#047857)', iconBg: 'rgba(255,255,255,0.22)', iconColor: '#ffffff', icon: BarChart3  },
  non_creamy:{ gradient: 'linear-gradient(135deg,#4f46e5,#7c3aed,#4338ca)', iconBg: 'rgba(255,255,255,0.22)', iconColor: '#ffffff', icon: FileBadge },
  senior:    { gradient: 'linear-gradient(135deg,#0d9488,#0891b2,#0f766e)', iconBg: 'rgba(255,255,255,0.22)', iconColor: '#ffffff', icon: UserCheck  },
  ration:    { gradient: 'linear-gradient(135deg,#e11d48,#db2777,#be123c)', iconBg: 'rgba(255,255,255,0.22)', iconColor: '#ffffff', icon: Layers     },
  license:   { gradient: 'linear-gradient(135deg,#7c3aed,#6d28d9,#5b21b6)', iconBg: 'rgba(255,255,255,0.22)', iconColor: '#ffffff', icon: FileText   },
  default:   { gradient: 'linear-gradient(135deg,#334155,#1e293b,#0f172a)', iconBg: 'rgba(255,255,255,0.22)', iconColor: '#ffffff', icon: FileText   },
};

function getThemeKey(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('caste'))                            return 'caste';
  if (n.includes('domicile'))                         return 'domicile';
  if (n.includes('income'))                           return 'income';
  if (n.includes('creamy'))                           return 'non_creamy';
  if (n.includes('senior'))                           return 'senior';
  if (n.includes('ration'))                           return 'ration';
  if (n.includes('shop') || n.includes('license'))    return 'license';
  return 'default';
}

function getServiceCategory(name: string) {
  const n = name.toLowerCase();
  if (n.includes('ration'))                          return 'Ration Cards';
  if (n.includes('shop') || n.includes('license'))   return 'Licenses';
  return 'Certificates';
}

const COMING_SOON = [
  { name: 'Revenue Dept.',   hint: 'Birth / Death Cert.',    gradient: 'linear-gradient(135deg,#dbeafe,#ede9fe)', color: '#1d4ed8', icon: Landmark      },
  { name: 'Land Records',    hint: '7/12 Extract',           gradient: 'linear-gradient(135deg,#d1fae5,#a7f3d0)', color: '#047857', icon: Layers         },
  { name: 'Tax Services',    hint: 'Income Tax / PAN',       gradient: 'linear-gradient(135deg,#fef3c7,#fde68a)', color: '#b45309', icon: Calculator      },
  { name: 'Job Forms',       hint: 'Police Verification',    gradient: 'linear-gradient(135deg,#e0e7ff,#c7d2fe)', color: '#3730a3', icon: BriefcaseBusiness},
  { name: 'Exam Forms',      hint: 'Entrance Exam Forms',    gradient: 'linear-gradient(135deg,#f3e8ff,#ddd6fe)', color: '#6d28d9', icon: ClipboardList   },
  { name: 'Utility Services',hint: 'Online Utility Req.',    gradient: 'linear-gradient(135deg,#ccfbf1,#99f6e4)', color: '#0f766e', icon: Wrench          },
];

const CATEGORY_FILTERS = [
  { label: 'All',          icon: Sparkles        },
  { label: 'Certificates', icon: FileText        },
  { label: 'Ration Cards', icon: UtensilsCrossed },
  { label: 'Licenses',     icon: Award           },
];

export function ServiceSelector({ services }: ServiceSelectorProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const filtered = useMemo(() =>
    services.filter(s =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      (activeFilter === 'All' || getServiceCategory(s.name) === activeFilter)
    ),
    [services, searchQuery, activeFilter]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, typeof services>();
    filtered.forEach(s => {
      const cat = getServiceCategory(s.name);
      map.set(cat, [...(map.get(cat) ?? []), s]);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const go = (id: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('serviceId', id);
    router.push(url.toString().replace(url.origin, ''));
  };

  // Inline styles for fixed elements (Tailwind safe)
  const headerStyle: CSSProperties = {
    background: 'linear-gradient(135deg,#eff6ff,#eef2ff,#ffffff)',
    borderTop: '4px solid #2563eb',
    borderRadius: '1rem',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,.06)',
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'1.5rem' }}>

      {/* Header */}
      <header style={headerStyle}>
        <div style={{ display:'flex', flexWrap:'wrap', gap:'1.25rem', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <span style={{ fontSize:'10px', fontWeight:700, letterSpacing:'.15em', textTransform:'uppercase', color:'#2563eb' }}>
              Setu e-Seva Desk
            </span>
            <h3 style={{ marginTop:4, fontSize:'1.5rem', fontWeight:800, color:'#020617', lineHeight:1.2 }}>
              Apply For Government Services
            </h3>
            <p style={{ marginTop:4, fontSize:'12px', fontWeight:600, color:'#475569' }}>
              Select a service below to begin a configured application.
            </p>
          </div>
          <div style={{ position:'relative', minWidth:280, flex:1, maxWidth:420 }}>
            <Search style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', width:16, height:16, color:'#94a3b8' }} />
            <input
              type="text"
              placeholder="Type service name to filter..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width:'100%', paddingLeft:40, paddingRight:16, paddingTop:10, paddingBottom:10,
                borderRadius:12, border:'1.5px solid #e2e8f0', fontSize:13, fontWeight:500,
                outline:'none', background:'#fff', color:'#0f172a',
                boxShadow: searchQuery ? '0 0 0 3px rgba(37,99,235,.15)' : 'none',
                transition:'box-shadow .2s,border-color .2s',
              }}
            />
          </div>
        </div>
      </header>

      {/* Category Filters */}
      <div style={{ background:'#fff', borderRadius:16, border:'1px solid #e2e8f0', padding:'1rem', display:'flex', gap:12, flexWrap:'wrap' }}>
        {CATEGORY_FILTERS.map(({ label, icon: Icon }) => {
          const selected = activeFilter === label;
          return (
            <button
              key={label}
              onClick={() => setActiveFilter(label)}
              type="button"
              style={{
                display:'flex', alignItems:'center', gap:8,
                padding:'8px 16px', borderRadius:12, fontSize:12, fontWeight:700, cursor:'pointer',
                border: selected ? '1.5px solid #2563eb' : '1.5px solid #e2e8f0',
                background: selected ? '#2563eb' : '#fff',
                color: selected ? '#fff' : '#334155',
                transition:'all .2s',
              }}
            >
              <Icon style={{ width:15, height:15 }} />
              {label}
            </button>
          );
        })}
      </div>

      {/* Service Cards */}
      {filtered.length === 0 ? (
        <div style={{ background:'#f8fafc', borderRadius:16, border:'1px solid #e2e8f0', padding:'3rem', textAlign:'center', color:'#64748b', fontSize:13, fontWeight:600 }}>
          No services found matching &quot;{searchQuery}&quot;.
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'1.5rem' }}>
          {grouped.map(([category, catServices]) => (
            <section key={category}>
              <h4 style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'.12em', color:'#94a3b8', borderBottom:'1px solid #e2e8f0', paddingBottom:6, marginBottom:12 }}>
                {category}
              </h4>
              <div style={{ display:'grid', gap:12, gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))' }}>
                {catServices.map(service => {
                  const theme = SERVICE_THEMES[getThemeKey(service.name)];
                  const IconComp = theme.icon;
                  return (
                    <button
                      key={service.id}
                      onClick={() => go(service.id)}
                      type="button"
                      className="hover:scale-[1.03] hover:shadow-xl transition-all duration-200"
                      style={{
                        display:'flex', alignItems:'center', gap:12,
                        padding:'14px 16px', borderRadius:14, border:'none', cursor:'pointer',
                        background: theme.gradient,
                        boxShadow:'0 2px 8px rgba(0,0,0,.12)',
                        textAlign:'left', width:'100%',
                      }}
                    >
                      {/* Icon badge */}
                      <div style={{
                        width:40, height:40, borderRadius:12, flexShrink:0,
                        display:'flex', alignItems:'center', justifyContent:'center',
                        background: theme.iconBg, border:'1px solid rgba(255,255,255,0.3)',
                      }}>
                        <IconComp style={{ width:20, height:20, color: theme.iconColor }} />
                      </div>
                      {/* Label */}
                      <span style={{ fontSize:13, fontWeight:700, color:'#ffffff', lineHeight:1.3 }}>
                        {service.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Coming Soon */}
      <div style={{ background:'rgba(248,250,252,.7)', borderRadius:16, border:'1px solid #e2e8f0', padding:'1.25rem' }}>
        <p style={{ fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:'.16em', color:'#94a3b8', marginBottom:12 }}>
          Future Service Rollouts
        </p>
        <div style={{ display:'grid', gap:10, gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))' }}>
          {COMING_SOON.map(cat => {
            const IconComp = cat.icon;
            return (
              <div
                key={cat.name}
                style={{
                  display:'flex', alignItems:'center', gap:10,
                  padding:'12px 14px', borderRadius:12, opacity:.8,
                  background: cat.gradient, border:'1px solid rgba(0,0,0,.06)',
                }}
              >
                <div style={{ width:36, height:36, borderRadius:10, flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(255,255,255,.6)' }}>
                  <IconComp style={{ width:18, height:18, color: cat.color }} />
                </div>
                <div>
                  <p style={{ fontSize:11, fontWeight:700, color: cat.color, lineHeight:1.2 }}>{cat.name}</p>
                  <p style={{ fontSize:10, fontWeight:600, color:'#64748b', marginTop:2 }}>{cat.hint}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
