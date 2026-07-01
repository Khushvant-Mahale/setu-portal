'use client';

import { useState } from 'react';
import { 
  User, 
  Briefcase, 
  GraduationCap, 
  Settings, 
  Plus, 
  Trash2, 
  Printer, 
  Sparkles,
  Mail,
  Phone,
  MapPin,
  FileText
} from 'lucide-react';

type EducationEntry = {
  degree: string;
  school: string;
  year: string;
  grade: string;
};

type ExperienceEntry = {
  company: string;
  role: string;
  duration: string;
  details: string;
};

type ProjectEntry = {
  title: string;
  description: string;
};

type ResumeData = {
  name: string;
  title: string;
  email: string;
  mobile: string;
  address: string;
  objective: string;
  skills: string[];
  languages: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
};

const INITIAL_RESUME_DATA: ResumeData = {
  name: 'Rahul Kumar Sharma',
  title: 'Senior Data Entry Operations / Office Executive',
  email: 'rahul.sharma@email.com',
  mobile: '+91 98765 43210',
  address: 'Sector 15, Vashi, Navi Mumbai - 400703',
  objective: 'Detail-oriented and highly organized professional with 4+ years of experience in data management, office administration, and document processing. Proficient in MS Office, digital document tools, and client relations, seeking to leverage administrative skills in a challenging office executive role.',
  skills: ['Data Entry & Processing', 'MS Excel & Word (Advanced)', 'Document Verification', 'Typing Speed (40 WPM)', 'Customer Service', 'Micro-Finance & Billing'],
  languages: ['Hindi', 'English', 'Marathi'],
  education: [
    {
      degree: 'Bachelor of Commerce (B.Com)',
      school: 'Mumbai University',
      year: '2019',
      grade: '7.5 CGPA'
    },
    {
      degree: 'Higher Secondary (HSC)',
      school: 'Maharashtra State Board',
      year: '2016',
      grade: '82.40%'
    }
  ],
  experience: [
    {
      company: 'Setu Digital Solutions',
      role: 'Office Administrator & Data Executive',
      duration: '2021 - Present',
      details: 'Managed digital records and applications for state certificates. Handled client registrations, resolved service queries, and maintained daily walk-in files.'
    },
    {
      company: 'Apex Service Solutions',
      role: 'Junior Data Clerk',
      duration: '2019 - 2021',
      details: 'Accurately transcribed customer applications, formatted daily operations Excel sheets, and handled basic ledger documentation.'
    }
  ],
  projects: [
    {
      title: 'Digital Portal Integration',
      description: 'Successfully migrated 10,000+ legacy paper customer records into the new digital cloud database with zero data losses.'
    }
  ]
};

export function ResumeBuilder() {
  const [data, setData] = useState<ResumeData>(INITIAL_RESUME_DATA);
  const [currentSkill, setCurrentSkill] = useState('');
  const [currentLang, setCurrentLang] = useState('');

  // Handlers for Personal details
  const handleChange = (key: keyof ResumeData, value: string) => {
    setData(prev => ({ ...prev, [key]: value }));
  };

  // Education list handlers
  const handleAddEducation = () => {
    setData(prev => ({
      ...prev,
      education: [...prev.education, { degree: '', school: '', year: '', grade: '' }]
    }));
  };

  const handleEditEducation = (index: number, key: keyof EducationEntry, value: string) => {
    const updated = [...data.education];
    updated[index] = { ...updated[index], [key]: value };
    setData(prev => ({ ...prev, education: updated }));
  };

  const handleRemoveEducation = (index: number) => {
    setData(prev => ({
      ...prev,
      education: prev.education.filter((_, idx) => idx !== index)
    }));
  };

  // Experience list handlers
  const handleAddExperience = () => {
    setData(prev => ({
      ...prev,
      experience: [...prev.experience, { company: '', role: '', duration: '', details: '' }]
    }));
  };

  const handleEditExperience = (index: number, key: keyof ExperienceEntry, value: string) => {
    const updated = [...data.experience];
    updated[index] = { ...updated[index], [key]: value };
    setData(prev => ({ ...prev, experience: updated }));
  };

  const handleRemoveExperience = (index: number) => {
    setData(prev => ({
      ...prev,
      experience: prev.experience.filter((_, idx) => idx !== index)
    }));
  };

  // Project list handlers
  const handleAddProject = () => {
    setData(prev => ({
      ...prev,
      projects: [...prev.projects, { title: '', description: '' }]
    }));
  };

  const handleEditProject = (index: number, key: keyof ProjectEntry, value: string) => {
    const updated = [...data.projects];
    updated[index] = { ...updated[index], [key]: value };
    setData(prev => ({ ...prev, projects: updated }));
  };

  const handleRemoveProject = (index: number) => {
    setData(prev => ({
      ...prev,
      projects: prev.projects.filter((_, idx) => idx !== index)
    }));
  };

  // Skills handlers
  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentSkill.trim() && !data.skills.includes(currentSkill.trim())) {
      setData(prev => ({ ...prev, skills: [...prev.skills, currentSkill.trim()] }));
      setCurrentSkill('');
    }
  };

  const handleRemoveSkill = (index: number) => {
    setData(prev => ({
      ...prev,
      skills: prev.skills.filter((_, idx) => idx !== index)
    }));
  };

  // Languages handlers
  const handleAddLanguage = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentLang.trim() && !data.languages.includes(currentLang.trim())) {
      setData(prev => ({ ...prev, languages: [...prev.languages, currentLang.trim()] }));
      setCurrentLang('');
    }
  };

  const handleRemoveLanguage = (index: number) => {
    setData(prev => ({
      ...prev,
      languages: prev.languages.filter((_, idx) => idx !== index)
    }));
  };

  // Trigger browser print
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Dynamic print-override styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* Hide app elements */
          header, sidebar, nav, main, aside, footer, button, .no-print, .dashboard-masthead, .dashboard-sidebar {
            display: none !important;
          }
          /* Full A4 setup */
          body {
            background: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .gov-dashboard {
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
            height: auto !important;
            overflow: visible !important;
          }
          .dashboard-content {
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
          }
          /* Expand printable A4 */
          .resume-sheet-printable {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            margin: 0 !important;
            padding: 20mm !important;
            border: none !important;
            box-shadow: none !important;
            z-index: 99999 !important;
            background: white !important;
          }
        }
      `}} />

      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/60 no-print">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-blue-600" />
          <span className="text-sm font-semibold text-slate-800">Local Browser Handoff Resume Builder</span>
        </div>
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition shadow cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          Print Resume (A4 size)
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr] items-start no-print">
        
        {/* Editor Form Columns */}
        <div className="space-y-5">
          
          {/* Personal Info */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-2">
              <User className="h-4.5 w-4.5 text-blue-600" />
              1. Personal Details
            </h3>
            
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-slate-700 sm:col-span-2">
                <span className="mb-1 block uppercase tracking-wider font-semibold">Full Name</span>
                <input
                  type="text"
                  value={data.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Ramesh Patil"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                />
              </label>

              <label className="text-xs text-slate-700 sm:col-span-2">
                <span className="mb-1 block uppercase tracking-wider font-semibold">Professional Title</span>
                <input
                  type="text"
                  value={data.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  placeholder="e.g. Office Executive / Computer Operator"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                />
              </label>

              <label className="text-xs text-slate-700">
                <span className="mb-1 block uppercase tracking-wider font-semibold">Email Address</span>
                <input
                  type="email"
                  value={data.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="e.g. ramesh@email.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                />
              </label>

              <label className="text-xs text-slate-700">
                <span className="mb-1 block uppercase tracking-wider font-semibold">Mobile Number</span>
                <input
                  type="tel"
                  value={data.mobile}
                  onChange={(e) => handleChange('mobile', e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                />
              </label>

              <label className="text-xs text-slate-700 sm:col-span-2">
                <span className="mb-1 block uppercase tracking-wider font-semibold">Residential Address</span>
                <input
                  type="text"
                  value={data.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  placeholder="e.g. Vashi, Navi Mumbai - 400703"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                />
              </label>

              <label className="text-xs text-slate-700 sm:col-span-2">
                <span className="mb-1 block uppercase tracking-wider font-semibold">Professional Objective / Summary</span>
                <textarea
                  rows={3}
                  value={data.objective}
                  onChange={(e) => handleChange('objective', e.target.value)}
                  placeholder="Brief career objective..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                />
              </label>
            </div>
          </section>

          {/* Education */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                <GraduationCap className="h-4.5 w-4.5 text-blue-600" />
                2. Academic Profile
              </h3>
              <button
                type="button"
                onClick={handleAddEducation}
                className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Degree
              </button>
            </div>

            <div className="space-y-4">
              {data.education.map((edu, idx) => (
                <div key={idx} className="p-3.5 rounded-lg border border-slate-100 bg-slate-50/50 space-y-3 relative group">
                  <button
                    type="button"
                    onClick={() => handleRemoveEducation(idx)}
                    className="absolute right-3.5 top-3.5 text-rose-500 hover:text-rose-700 cursor-pointer opacity-80"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">Degree / Qualification</span>
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) => handleEditEducation(idx, 'degree', e.target.value)}
                        placeholder="e.g. B.Com / HSC"
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>

                    <label className="text-xs text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">School / University</span>
                      <input
                        type="text"
                        value={edu.school}
                        onChange={(e) => handleEditEducation(idx, 'school', e.target.value)}
                        placeholder="e.g. Mumbai University"
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>

                    <label className="text-xs text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">Year of Passing</span>
                      <input
                        type="text"
                        value={edu.year}
                        onChange={(e) => handleEditEducation(idx, 'year', e.target.value)}
                        placeholder="e.g. 2019"
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>

                    <label className="text-xs text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">Grade / Percentage</span>
                      <input
                        type="text"
                        value={edu.grade}
                        onChange={(e) => handleEditEducation(idx, 'grade', e.target.value)}
                        placeholder="e.g. 75% / 7.5 CGPA"
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Work Experience */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                <Briefcase className="h-4.5 w-4.5 text-blue-600" />
                3. Work History
              </h3>
              <button
                type="button"
                onClick={handleAddExperience}
                className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Experience
              </button>
            </div>

            <div className="space-y-4">
              {data.experience.map((exp, idx) => (
                <div key={idx} className="p-3.5 rounded-lg border border-slate-100 bg-slate-50/50 space-y-3 relative">
                  <button
                    type="button"
                    onClick={() => handleRemoveExperience(idx)}
                    className="absolute right-3.5 top-3.5 text-rose-500 hover:text-rose-700 cursor-pointer opacity-80"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">Company Name</span>
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) => handleEditExperience(idx, 'company', e.target.value)}
                        placeholder="e.g. Setu Digital Solutions"
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>

                    <label className="text-xs text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">Designation / Role</span>
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) => handleEditExperience(idx, 'role', e.target.value)}
                        placeholder="e.g. Office Executive"
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>

                    <label className="text-xs text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">Duration</span>
                      <input
                        type="text"
                        value={exp.duration}
                        onChange={(e) => handleEditExperience(idx, 'duration', e.target.value)}
                        placeholder="e.g. 2021 - Present"
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>

                    <label className="text-xs text-slate-700 sm:col-span-2">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">Key Responsibilities</span>
                      <textarea
                        rows={2}
                        value={exp.details}
                        onChange={(e) => handleEditExperience(idx, 'details', e.target.value)}
                        placeholder="e.g. Managed certificates lifecycle, processed Excel records..."
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Projects */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-blue-600" />
                4. Key Projects (Optional)
              </h3>
              <button
                type="button"
                onClick={handleAddProject}
                className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Project
              </button>
            </div>

            <div className="space-y-4">
              {data.projects.map((proj, idx) => (
                <div key={idx} className="p-3.5 rounded-lg border border-slate-100 bg-slate-50/50 space-y-3 relative">
                  <button
                    type="button"
                    onClick={() => handleRemoveProject(idx)}
                    className="absolute right-3.5 top-3.5 text-rose-500 hover:text-rose-700 cursor-pointer opacity-80"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  <div className="grid gap-3">
                    <label className="text-xs text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">Project Title</span>
                      <input
                        type="text"
                        value={proj.title}
                        onChange={(e) => handleEditProject(idx, 'title', e.target.value)}
                        placeholder="e.g. Digital Records Migration"
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>

                    <label className="text-xs text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider font-semibold">Project Description</span>
                      <textarea
                        rows={2}
                        value={proj.description}
                        onChange={(e) => handleEditProject(idx, 'description', e.target.value)}
                        placeholder="Brief summary of achievements..."
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Skills & Languages */}
          <div className="grid gap-6 md:grid-cols-2">
            
            {/* Skills Panel */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-2">
                <Settings className="h-4.5 w-4.5 text-blue-600" />
                5. Core Skills
              </h3>
              
              <form onSubmit={handleAddSkill} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add skill (e.g. MS Excel)"
                  value={currentSkill}
                  onChange={(e) => setCurrentSkill(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none"
                />
                <button type="submit" className="rounded-lg bg-slate-900 px-3 text-xs text-white hover:bg-slate-800 cursor-pointer">
                  Add
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((s, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {s}
                    <button type="button" onClick={() => handleRemoveSkill(idx)} className="text-slate-400 hover:text-rose-600 ml-0.5 cursor-pointer">
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            </section>

            {/* Languages Panel */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-2">
                <Settings className="h-4.5 w-4.5 text-blue-600" />
                6. Languages
              </h3>
              
              <form onSubmit={handleAddLanguage} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add language (e.g. Marathi)"
                  value={currentLang}
                  onChange={(e) => setCurrentLang(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none"
                />
                <button type="submit" className="rounded-lg bg-slate-900 px-3 text-xs text-white hover:bg-slate-800 cursor-pointer">
                  Add
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {data.languages.map((l, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {l}
                    <button type="button" onClick={() => handleRemoveLanguage(idx)} className="text-slate-400 hover:text-rose-600 ml-0.5 cursor-pointer">
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            </section>

          </div>

        </div>

        {/* Live A4 Document Preview */}
        <div className="sticky top-6 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
            A4 Resume Document Live Preview
          </span>
          
          <div className="border border-slate-300 rounded-xl bg-white shadow-lg overflow-hidden flex justify-center [scrollbar-width:thin]">
            
            {/* Mock A4 Page Sheet */}
            <div className="w-[100%] max-w-[210mm] min-h-[297mm] bg-white p-8 text-slate-950 font-sans relative flex flex-col justify-between text-left text-xs leading-relaxed">
              
              <div className="space-y-5">
                {/* Header info */}
                <div className="border-b-4 border-slate-900 pb-3 flex justify-between items-start">
                  <div className="space-y-1.5">
                    <h1 className="text-xl font-extrabold tracking-tight text-slate-950 uppercase">{data.name || 'Candidate Name'}</h1>
                    <p className="text-xs font-bold text-slate-600">{data.title || 'Professional Title'}</p>
                  </div>
                  <div className="text-right text-[10px] text-slate-700 space-y-1 font-medium">
                    {data.email && <p className="flex items-center justify-end gap-1.5"><Mail className="h-3 w-3 shrink-0" /> {data.email}</p>}
                    {data.mobile && <p className="flex items-center justify-end gap-1.5"><Phone className="h-3 w-3 shrink-0" /> {data.mobile}</p>}
                    {data.address && <p className="flex items-center justify-end gap-1.5"><MapPin className="h-3 w-3 shrink-0" /> {data.address}</p>}
                  </div>
                </div>

                {/* Summary */}
                {data.objective && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Summary / Career Objective</h3>
                    <p className="text-[11px] text-slate-800 leading-relaxed text-justify">{data.objective}</p>
                  </div>
                )}

                {/* Work Experience */}
                {data.experience.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Work History</h3>
                    <div className="space-y-3">
                      {data.experience.map((exp, idx) => (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between items-start font-bold">
                            <span className="text-[11px] text-slate-900">{exp.role || 'Designation'} @ {exp.company || 'Company Name'}</span>
                            <span className="text-[10px] text-slate-500 font-mono shrink-0">{exp.duration}</span>
                          </div>
                          {exp.details && <p className="text-[10px] text-slate-700 pl-2 border-l border-slate-200">{exp.details}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Education */}
                {data.education.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Education Profile</h3>
                    <div className="space-y-2">
                      {data.education.map((edu, idx) => (
                        <div key={idx} className="flex justify-between items-start text-[10px]">
                          <div>
                            <span className="font-bold text-slate-900">{edu.degree || 'Degree'}</span>
                            <span className="text-slate-600"> - {edu.school || 'School/College'}</span>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-bold text-slate-800">{edu.grade || 'Grade'}</span>
                            <span className="text-slate-500 font-mono ml-2">({edu.year || 'Year'})</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Projects */}
                {data.projects.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Key Projects</h3>
                    <div className="space-y-2">
                      {data.projects.map((proj, idx) => (
                        <div key={idx} className="space-y-0.5">
                          <p className="font-bold text-[10px] text-slate-900">{proj.title || 'Project Title'}</p>
                          {proj.description && <p className="text-[10px] text-slate-700">{proj.description}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Skills & Languages grid */}
                <div className="grid grid-cols-2 gap-4">
                  {data.skills.length > 0 && (
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Core Competencies</h3>
                      <ul className="list-disc list-inside text-[10px] text-slate-800 space-y-0.5">
                        {data.skills.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {data.languages.length > 0 && (
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Languages Known</h3>
                      <p className="text-[10px] text-slate-800 font-medium">
                        {data.languages.join(', ')}
                      </p>
                    </div>
                  )}
                </div>

              </div>

              {/* Declaration footer */}
              <div className="border-t border-slate-200 pt-3 text-[9px] text-slate-500 leading-normal flex justify-between items-end mt-8">
                <div>
                  <p>Declaration: I hereby declare that all details provided are correct to the best of my knowledge.</p>
                  <p className="mt-2 text-[10px] font-bold text-slate-800">Date: ____________</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-700">________________________</p>
                  <p className="text-[10px] font-bold text-slate-800 mt-1">Signature</p>
                </div>
              </div>

            </div>

          </div>
        </div>

      </div>

      {/* Hidden container specifically targeted by @media print */}
      <div className="hidden resume-sheet-printable text-left font-sans text-xs">
        <div className="space-y-5">
          <div className="border-b-4 border-slate-900 pb-3 flex justify-between items-start">
            <div className="space-y-1">
              <h1 className="text-xl font-extrabold tracking-tight text-slate-950 uppercase">{data.name}</h1>
              <p className="text-xs font-bold text-slate-600">{data.title}</p>
            </div>
            <div className="text-right text-[10px] text-slate-700 space-y-1 font-medium">
              <p>{data.email}</p>
              <p>{data.mobile}</p>
              <p>{data.address}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Summary / Career Objective</h3>
            <p className="text-[11px] text-slate-800 leading-relaxed text-justify">{data.objective}</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Work History</h3>
            <div className="space-y-3">
              {data.experience.map((exp, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between items-start font-bold">
                    <span className="text-[11px] text-slate-900">{exp.role} @ {exp.company}</span>
                    <span className="text-[10px] text-slate-500 font-mono shrink-0">{exp.duration}</span>
                  </div>
                  <p className="text-[10px] text-slate-700 pl-2 border-l border-slate-200">{exp.details}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Education Profile</h3>
            <div className="space-y-2">
              {data.education.map((edu, idx) => (
                <div key={idx} className="flex justify-between items-start text-[10px]">
                  <div>
                    <span className="font-bold text-slate-900">{edu.degree}</span>
                    <span className="text-slate-600"> - {edu.school}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-slate-800">{edu.grade}</span>
                    <span className="text-slate-500 font-mono ml-2">({edu.year})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {data.projects.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Key Projects</h3>
              <div className="space-y-2">
                {data.projects.map((proj, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <p className="font-bold text-[10px] text-slate-900">{proj.title}</p>
                    <p className="text-[10px] text-slate-700">{proj.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Core Competencies</h3>
              <ul className="list-disc list-inside text-[10px] text-slate-800 space-y-0.5">
                {data.skills.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950 border-b border-slate-300 pb-0.5">Languages Known</h3>
              <p className="text-[10px] text-slate-800 font-medium">
                {data.languages.join(', ')}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-3 text-[9px] text-slate-500 leading-normal flex justify-between items-end mt-12">
          <div>
            <p>Declaration: I hereby declare that all details provided are correct to the best of my knowledge.</p>
            <p className="mt-2 text-[10px] font-bold text-slate-800 font-sans">Date: ____________</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-slate-700">________________________</p>
            <p className="text-[10px] font-bold text-slate-800 mt-1">Signature</p>
          </div>
        </div>
      </div>

    </div>
  );
}
