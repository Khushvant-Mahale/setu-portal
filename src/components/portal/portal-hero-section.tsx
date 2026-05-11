export function PortalHeroSection() {
  return (
    <section className="flex min-h-[30rem] items-center justify-center text-center xl:pr-4">
      <div className="mx-auto max-w-4xl">
        <p className="inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-sky-100">
          Setu Portal
        </p>
        <h1 className="mt-5 text-5xl font-extrabold leading-[1.02] text-white sm:text-6xl lg:text-7xl">
          E-Seva Services Hub
        </h1>
        <h2 className="mt-5 text-[1.65rem] font-semibold leading-tight text-sky-50 sm:text-[2rem]">
          Maharashtra E-Seva Portal
        </h2>
        <p className="mx-auto mt-5 max-w-3xl text-sm leading-7 text-slate-100/95 sm:text-base sm:leading-8">
          Access certificates, welfare services, utility tools, and application tracking through one trusted public service portal.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-sky-100/95 sm:gap-3">
          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5">Digital services</span>
          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5">Document workflows</span>
          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5">Role-based processing</span>
        </div>
      </div>
    </section>
  );
}
