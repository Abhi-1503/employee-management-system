function pulse(className: string) {
  return <div className={`animate-pulse rounded-md bg-slate-200 dark:bg-white/10 ${className}`} />;
}

export function SkeletonRow({ columns = 6 }: { columns?: number }) {
  return (
    <tr>
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="px-5 py-4">
          {pulse('h-3.5 w-full max-w-[10rem]')}
        </td>
      ))}
    </tr>
  );
}

export function SkeletonCard({ className = 'h-24' }: { className?: string }) {
  return (
    <div className={`rounded-xl2 border border-slate-100 bg-white p-5 shadow-card dark:border-white/5 dark:bg-[#151B24] ${className}`}>
      <div className="flex items-center justify-between">
        {pulse('h-3.5 w-24')}
        {pulse('h-9 w-9 rounded-lg')}
      </div>
      <div className="mt-4">{pulse('h-7 w-16')}</div>
    </div>
  );
}
