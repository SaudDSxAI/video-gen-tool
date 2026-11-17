export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
      <div className="min-w-0">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-text">{title}</h1>
        {subtitle && <p className="mt-1 max-w-xl text-[14px] text-text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
