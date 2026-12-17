import { useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Modal from '@/components/Modal';
import { t } from '@/lib/strings';

const monthStart = (date, shift = 0) => new Date(date.getFullYear(), date.getMonth() + shift, 1);

// Month grid, week starting on Sunday. Days after today can't be picked.
function Calendar({ selected, onPick }) {
  const [month, setMonth] = useState(() => monthStart(selected));
  const today = new Date();
  const lead = month.getDay();
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  const step = (label, Icon, shift) => (
    <Button variant="ghost" size="icon" aria-label={label} disabled={shift > 0 && monthStart(month, shift) > today} onClick={() => setMonth(monthStart(month, shift))}>
      <Icon />
    </Button>
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex">
          {step(t.calendar.previousYear, ChevronsLeft, -12)}
          {step(t.calendar.previousMonth, ChevronLeft, -1)}
        </div>
        <div className="whitespace-nowrap text-sm font-semibold">
          {t.calendar.months[month.getMonth()]} {month.getFullYear()}
        </div>
        <div className="flex">
          {step(t.calendar.nextMonth, ChevronRight, 1)}
          {step(t.calendar.nextYear, ChevronsRight, 12)}
        </div>
      </div>

      <div className="mt-2 grid grid-cols-7 justify-items-center gap-y-1 text-sm">
        {t.calendar.weekdays.map((name) => (
          <div key={name} className="py-1 text-xs text-muted-foreground">{name}</div>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`lead-${i}`} />
        ))}
        {Array.from({ length }, (_, i) => {
          const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
          const chosen = date.toDateString() === selected.toDateString();
          const isToday = date.toDateString() === today.toDateString();
          return (
            <button
              key={i}
              type="button"
              disabled={date > today}
              aria-pressed={chosen}
              onClick={() => onPick(date)}
              className={`grid size-9 place-items-center rounded-full tabular-nums disabled:opacity-25 ${chosen ? 'bg-primary font-semibold text-primary-foreground' : isToday ? 'border border-primary text-primary' : ''}`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function DatePicker({ open, selected, onPick, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={t.calendar.title}>
      <Calendar selected={selected} onPick={onPick} />
    </Modal>
  );
}
