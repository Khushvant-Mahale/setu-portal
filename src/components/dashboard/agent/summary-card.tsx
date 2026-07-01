type SummaryCardProps = {
  label: string;
  value: number | string;
  hint?: string;
};

export function SummaryCard({ label, value, hint }: SummaryCardProps) {
  const getCardTheme = () => {
    const lower = label.toLowerCase();
    if (lower.includes('total') || lower.includes('submission')) {
      return {
        bg: 'bg-gradient-to-br from-blue-50/90 to-sky-50/90',
        border: 'border-blue-200/80',
        title: 'text-blue-800',
        value: 'text-blue-950',
        accent: 'bg-blue-500',
      };
    }
    if (lower.includes('completed')) {
      return {
        bg: 'bg-gradient-to-br from-emerald-50/90 to-teal-50/90',
        border: 'border-emerald-200/80',
        title: 'text-emerald-800',
        value: 'text-emerald-950',
        accent: 'bg-emerald-500',
      };
    }
    if (lower.includes('correction') || lower.includes('review') || lower.includes('process')) {
      return {
        bg: 'bg-gradient-to-br from-amber-50/90 to-orange-50/90',
        border: 'border-amber-200/80',
        title: 'text-amber-800',
        value: 'text-amber-950',
        accent: 'bg-amber-500',
      };
    }
    if (lower.includes('rejected')) {
      return {
        bg: 'bg-gradient-to-br from-rose-50/90 to-pink-50/90',
        border: 'border-rose-200/80',
        title: 'text-rose-800',
        value: 'text-rose-950',
        accent: 'bg-rose-500',
      };
    }
    if (lower.includes('wallet') || lower.includes('balance') || lower.includes('fee')) {
      return {
        bg: 'bg-gradient-to-br from-indigo-50/90 to-purple-50/90',
        border: 'border-indigo-200/80',
        title: 'text-indigo-800',
        value: 'text-indigo-950',
        accent: 'bg-indigo-500',
      };
    }
    return {
      bg: 'bg-gradient-to-br from-slate-50 to-slate-100/80',
      border: 'border-slate-200',
      title: 'text-slate-700',
      value: 'text-slate-900',
      accent: 'bg-blue-500',
    };
  };

  const theme = getCardTheme();

  return (
    <article className={`relative overflow-hidden rounded-2xl border ${theme.border} ${theme.bg} p-4 shadow-sm transition hover:shadow-md`}>
      <div className={`absolute top-0 left-0 h-1 w-full ${theme.accent}`} />
      <p className={`text-[11px] font-bold uppercase tracking-[0.12em] ${theme.title}`}>{label}</p>
      <p className={`mt-2 text-3xl font-extrabold ${theme.value}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs leading-5 font-medium text-slate-600">{hint}</p> : null}
    </article>
  );
}
