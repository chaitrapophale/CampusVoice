import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DeadlineCategory } from '@/types';

export interface CalendarDotEvent {
  date: string; // YYYY-MM-DD
  category: DeadlineCategory | 'reminder';
}

interface MiniCalendarProps {
  events: CalendarDotEvent[];
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

const DOT_COLORS: Record<CalendarDotEvent['category'], string> = {
  exam: 'bg-rose-500',
  assignment: 'bg-[#6D28D9]',
  admission: 'bg-amber-500',
  event: 'bg-sky-500',
  reminder: 'bg-emerald-500',
};

export const MiniCalendar: React.FC<MiniCalendarProps> = ({
  events,
  selectedDate,
  onSelectDate,
}) => {
  const [cursor, setCursor] = useState(() => new Date(2026, 11, 1)); // Dec 2026 default

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const days = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= totalDays; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ day: d, iso: `${year}-${mm}-${dd}` });
    }
    return cells;
  }, [year, month]);

  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="bg-white dark:bg-[#151221] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] p-4 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{monthLabel}</h3>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="p-1.5 rounded-lg hover:bg-[#F3EFFE] dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="p-1.5 rounded-lg hover:bg-[#F3EFFE] dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <span key={d} className="text-[11px] font-medium text-slate-400">
            {d}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((cell, idx) => {
          if (!cell.day || !cell.iso) {
            return <div key={idx} className="h-9" />;
          }
          const dayEvents = events.filter((e) => e.date === cell.iso);
          const isSelected = selectedDate === cell.iso;

          return (
            <button
              key={cell.iso}
              onClick={() => onSelectDate(isSelected ? null : cell.iso)}
              className={`h-9 rounded-xl flex flex-col items-center justify-center text-xs font-medium transition relative ${
                isSelected
                  ? 'bg-[#6D28D9] text-white shadow-sm'
                  : 'hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E] text-slate-700 dark:text-slate-200'
              }`}
            >
              <span>{cell.day}</span>
              {dayEvents.length > 0 && (
                <div className="flex items-center gap-0.5 mt-0.5">
                  {Array.from(new Set(dayEvents.map((e) => e.category)))
                    .slice(0, 3)
                    .map((cat) => (
                      <span
                        key={cat}
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-white' : DOT_COLORS[cat]
                        }`}
                      />
                    ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 pt-3 border-t border-[#E8E4F3] dark:border-[#2B2442] flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-rose-500" /> Exam
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#6D28D9]" /> Assignment
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-500" /> Admission
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Personal
        </span>
      </div>
    </div>
  );
};
