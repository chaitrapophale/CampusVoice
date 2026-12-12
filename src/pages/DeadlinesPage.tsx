import React, { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MiniCalendar, type CalendarDotEvent } from '@/components/MiniCalendar';

export const DeadlinesPage: React.FC = () => {
  const {
    user,
    deadlines,
    reminders,
    toggleDeadlineComplete,
    addPersonalReminder,
    toggleReminderComplete,
    deleteReminder,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<'upcoming' | 'past' | 'completed'>('upcoming');
  const [remTitle, setRemTitle] = useState('');
  const [remDate, setRemDate] = useState('2026-12-20');
  const [remNotes, setRemNotes] = useState('');

  const todayIso = '2026-12-12';

  const collegeDeadlines = useMemo(() => {
    let list = deadlines.filter((d) => d.collegeId === user?.collegeId);
    if (selectedDate) {
      return list.filter((d) => d.dueDate === selectedDate);
    }
    if (filterTab === 'completed') {
      list = list.filter((d) => user && d.completedBy.includes(user.uid));
    } else if (filterTab === 'past') {
      list = list.filter((d) => d.dueDate < todayIso);
    } else {
      list = list.filter((d) => d.dueDate >= todayIso);
    }
    return list.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [deadlines, user, selectedDate, filterTab]);

  const userReminders = useMemo(() => {
    const list = reminders.filter((r) => r.userId === user?.uid);
    return selectedDate ? list.filter((r) => r.dueDate === selectedDate) : list;
  }, [reminders, user?.uid, selectedDate]);

  const calendarEvents: CalendarDotEvent[] = useMemo(() => {
    const dls = deadlines
      .filter((d) => d.collegeId === user?.collegeId)
      .map((d) => ({ date: d.dueDate, category: d.category }));
    const rems = reminders
      .filter((r) => r.userId === user?.uid)
      .map((r) => ({ date: r.dueDate, category: 'reminder' as const }));
    return [...dls, ...rems];
  }, [deadlines, reminders, user?.collegeId, user?.uid]);

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || !remDate) return;
    addPersonalReminder({ title: remTitle, dueDate: remDate, notes: remNotes });
    setRemTitle('');
    setRemNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarClock className="w-6 h-6 text-[#6D28D9]" />
            Deadlines & Academic Calendar
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Official examination dates, assignments, and admission deadlines — plus your private
            personal reminders.
          </p>
        </div>
        {selectedDate && (
          <button
            onClick={() => setSelectedDate(null)}
            className="px-4 py-2 rounded-xl bg-[#F3EFFE] dark:bg-[#241B3E] text-xs font-semibold text-[#6D28D9] dark:text-[#C4B5FD]"
          >
            Showing {selectedDate} · Clear Filter
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Mini Calendar + Add Personal Reminder */}
        <div className="lg:col-span-4 space-y-6">
          <MiniCalendar
            events={calendarEvents}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />

          <form
            onSubmit={handleAddReminder}
            className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 shadow-xs space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-500" />
              Add Personal Reminder
            </h3>
            <p className="text-[11px] text-slate-500">
              Kept private and separate from official college deadlines.
            </p>
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="e.g., Revise DBMS Unit 3"
              required
              className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
            />
            <input
              type="date"
              value={remDate}
              onChange={(e) => setRemDate(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
            />
            <input
              type="text"
              value={remNotes}
              onChange={(e) => setRemNotes(e.target.value)}
              placeholder="Optional notes..."
              className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
            >
              Save Personal Reminder
            </button>
          </form>
        </div>

        {/* Right: Official Deadlines & Personal Reminders */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-slate-900 dark:text-white">
                Official College Deadlines
              </h2>
              {!selectedDate && (
                <div className="flex rounded-xl bg-[#F3EFFE] dark:bg-[#241B3E] p-1">
                  {(['upcoming', 'past', 'completed'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setFilterTab(t)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                        filterTab === t
                          ? 'bg-white dark:bg-[#151221] text-[#6D28D9] dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              {collegeDeadlines.length > 0 ? (
                collegeDeadlines.map((dl) => {
                  const isDone = user ? dl.completedBy.includes(user.uid) : false;
                  return (
                    <div
                      key={dl.id}
                      className="p-4 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => toggleDeadlineComplete(dl.id)}
                          className="mt-0.5 text-[#6D28D9]"
                          aria-label="Toggle completed"
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-400" />
                          )}
                        </button>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                dl.category === 'exam'
                                  ? 'bg-rose-100 text-rose-700'
                                  : dl.category === 'admission'
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-[#F3EFFE] text-[#6D28D9]'
                              }`}
                            >
                              {dl.category}
                            </span>
                            {dl.subject && (
                              <span className="text-xs text-slate-500">{dl.subject}</span>
                            )}
                          </div>
                          <h3
                            className={`text-sm font-bold mt-1 ${
                              isDone ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {dl.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">{dl.description}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                        {dl.dueDate}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No official deadlines in this view.
                </p>
              )}
            </div>
          </div>

          {/* Personal Reminders */}
          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-3">
            <h2 className="font-bold text-slate-900 dark:text-white">
              My Personal Reminders (Private)
            </h2>
            {userReminders.length > 0 ? (
              userReminders.map((rem) => (
                <div
                  key={rem.id}
                  className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <button onClick={() => toggleReminderComplete(rem.id)}>
                      {rem.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-emerald-500" />
                      )}
                    </button>
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          rem.completed ? 'line-through text-slate-400' : ''
                        }`}
                      >
                        {rem.title}
                      </p>
                      {rem.notes && <p className="text-xs text-slate-500">{rem.notes}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      {rem.dueDate}
                    </span>
                    <button
                      onClick={() => deleteReminder(rem.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">No personal reminders added yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
