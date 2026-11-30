'use client';

interface DateSelectorProps {
  date: Date;
  onChange: (d: Date) => void;
  minDate?: Date;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function DateSelector({ date, onChange, minDate }: DateSelectorProps) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const effective = minDate ?? today;

  const prev = addDays(date, -1);
  const canPrev = prev >= effective;

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => canPrev && onChange(prev)}
        disabled={!canPrev}
        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30"
      >
        ← Prev
      </button>
      <span className="min-w-[160px] text-center text-sm font-medium text-gray-800">
        {formatDate(date)}
      </span>
      <button
        onClick={() => onChange(addDays(date, 1))}
        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
      >
        Next →
      </button>
    </div>
  );
}
