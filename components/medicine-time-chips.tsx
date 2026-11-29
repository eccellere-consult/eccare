'use client';

const SLOTS = [
  { time: '08:00', label: 'Morning', hint: '8 am' },
  { time: '13:00', label: 'Noon', hint: '1 pm' },
  { time: '18:00', label: 'Evening', hint: '6 pm' },
  { time: '21:00', label: 'Night', hint: '9 pm' },
] as const;

const parse = (value: string) => value.split(',').map((s) => s.trim()).filter(Boolean);

/**
 * When a medicine is taken, chosen by tapping Morning, Noon, Evening or Night; nobody has to know to
 * type "08:00, 20:00". The value stays the same comma-separated 24-hour text the forms already send,
 * so a time that is not one of the four (say 06:30) is kept and can still be typed under "Other times".
 */
export function MedicineTimeChips({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const times = parse(value);
  const toggle = (time: string) => {
    const next = times.includes(time) ? times.filter((t) => t !== time) : [...times, time];
    onChange(next.sort().join(', '));
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2" role="group" aria-label="When to take it">
        {SLOTS.map((s) => {
          const on = times.includes(s.time);
          return (
            <button
              key={s.time}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(s.time)}
              className={`min-h-11 rounded-full border px-4 text-base font-semibold ${on ? 'border-primary-600 bg-primary-600 text-white' : 'border-border bg-surface text-text'}`}
            >
              {s.label} <span className={`text-sm font-normal ${on ? 'text-white/80' : 'text-text-secondary'}`}>{s.hint}</span>
            </button>
          );
        })}
      </div>
      <details>
        <summary className="cursor-pointer py-1 text-sm font-semibold text-primary-600">Other times</summary>
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="06:30, 14:00"
          aria-label="Times, 24-hour, separated by commas"
          className="mt-1 h-11 w-full rounded-xl border border-border bg-surface px-4 text-base text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
        />
      </details>
    </div>
  );
}
