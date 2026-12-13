import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MiniCalendar, type CalendarDotEvent } from '@/components/MiniCalendar';
import type { PersonalItemCategory, TimetableEntry } from '@/types';

const PERSONAL_CATEGORIES: Array<{ value: PersonalItemCategory; label: string }> = [
  { value: 'assignment', label: 'Assignment' },
  { value: 'exam', label: 'Exam' },
  { value: 'project', label: 'Project Deadline' },
  { value: 'study_task', label: 'Study Task' },
  { value: 'event', label: 'Event' },
  { value: 'reminder', label: 'Reminder' },
];

const DAYS: TimetableEntry['day'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const DeadlinesPage: React.FC = () => {
  const {
    user,
    deadlines,
    reminders,
    timetable,
    personalNotes,
    toggleDeadlineComplete,
    addPersonalReminder,
    toggleReminderComplete,
    deleteReminder,
    addTimetableEntry,
    deleteTimetableEntry,
    addPersonalNote,
    deletePersonalNote,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<'upcoming' | 'past' | 'completed'>('upcoming');
  const [personalSection, setPersonalSection] = useState<'tasks' | 'timetable' | 'notes'>('tasks');

  // Personal Assignment / Deadline / Task form
  const [remTitle, setRemTitle] = useState('');
  const [remCategory, setRemCategory] = useState<PersonalItemCategory>('assignment');
  const [remSubject, setRemSubject] = useState('');
  const [remDate, setRemDate] = useState('2026-12-20');
  const [remNotes, setRemNotes] = useState('');

  // Timetable form
  const [ttDay, setTtDay] = useState<TimetableEntry['day']>('Monday');
  const [ttStart, setTtStart] = useState('09:00');
  const [ttEnd, setTtEnd] = useState('10:00');
  const [ttSubject, setTtSubject] = useState('');
  const [ttRoom, setTtRoom] = useState('');

  // Personal Note / Study Plan form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSubject, setNoteSubject] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteIsPlan, setNoteIsPlan] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);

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
  }, [deadlines, user, selectedDate, filterTab, todayIso]);

  const userReminders = useMemo(() => {
    const list = reminders.filter((r) => r.userId === user?.uid);
    const filtered = selectedDate ? list.filter((r) => r.dueDate === selectedDate) : list;
    return [...filtered].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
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

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || !remDate) return;
    await addPersonalReminder({
      title: remTitle,
      category: remCategory,
      subject: remSubject,
      dueDate: remDate,
      notes: remNotes,
    });
    setRemTitle('');
    setRemSubject('');
    setRemNotes('');
  };

  const handleAddTimetable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttSubject.trim()) return;
    await addTimetableEntry({
      day: ttDay,
      startTime: ttStart,
      endTime: ttEnd,
      subject: ttSubject.trim(),
      room: ttRoom.trim() || undefined,
    });
    setTtSubject('');
    setTtRoom('');
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    await addPersonalNote({
      title: noteTitle,
      subject: noteSubject,
      content: noteContent,
      isStudyPlan: noteIsPlan,
    });
    setNoteTitle('');
    setNoteSubject('');
    setNoteContent('');
    setNoteIsPlan(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarClock className="w-6 h-6 text-[#6D28D9]" />
            Deadlines, Timetable & Personal Planner
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Official college deadlines plus your private assignments, timetable, and study notes —
            all synced with CampusVoice Gemini AI.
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
        {/* Left: Mini Calendar + Add Personal Item */}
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
              Add Personal Deadline / Task
            </h3>
            <p className="text-[11px] text-slate-500">
              Private to your account and immediately available to Gemini AI.
            </p>
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="e.g., Mathematics Assignment 3"
              required
              className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={remCategory}
                onChange={(e) => setRemCategory(e.target.value as PersonalItemCategory)}
                className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
              >
                {PERSONAL_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={remDate}
                onChange={(e) => setRemDate(e.target.value)}
                required
                className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
              />
            </div>
            <input
              type="text"
              value={remSubject}
              onChange={(e) => setRemSubject(e.target.value)}
              placeholder="Subject (e.g., Mathematics)"
              className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
            />
            <input
              type="text"
              value={remNotes}
              onChange={(e) => setRemNotes(e.target.value)}
              placeholder="Optional details or syllabus..."
              className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
            >
              Save to My Account
            </button>
          </form>
        </div>

        {/* Right: Official Deadlines + Personal Workspace */}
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

          {/* Personal Workspace Tabs */}
          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-slate-900 dark:text-white">
                My Personal Workspace (Private)
              </h2>
              <div className="flex rounded-xl bg-[#F3EFFE] dark:bg-[#241B3E] p-1">
                {[
                  { id: 'tasks', label: `Assignments & Tasks (${userReminders.length})` },
                  { id: 'timetable', label: `Timetable (${timetable.length})` },
                  { id: 'notes', label: `Notes & Plans (${personalNotes.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setPersonalSection(t.id as typeof personalSection)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                      personalSection === t.id
                        ? 'bg-white dark:bg-[#151221] text-[#6D28D9] dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {personalSection === 'tasks' && (
              <div className="space-y-2.5">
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
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              {rem.category || 'reminder'}
                            </span>
                            {rem.subject && (
                              <span className="text-xs text-slate-500">{rem.subject}</span>
                            )}
                          </div>
                          <p
                            className={`text-sm font-semibold mt-0.5 ${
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
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No personal assignments or tasks added yet. Use the form on the left to add one.
                  </p>
                )}
              </div>
            )}

            {personalSection === 'timetable' && (
              <div className="space-y-4">
                <form onSubmit={handleAddTimetable} className="grid sm:grid-cols-5 gap-2">
                  <select
                    value={ttDay}
                    onChange={(e) => setTtDay(e.target.value as TimetableEntry['day'])}
                    className="px-2.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={ttStart}
                    onChange={(e) => setTtStart(e.target.value)}
                    className="px-2.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  />
                  <input
                    type="time"
                    value={ttEnd}
                    onChange={(e) => setTtEnd(e.target.value)}
                    className="px-2.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  />
                  <input
                    type="text"
                    value={ttSubject}
                    onChange={(e) => setTtSubject(e.target.value)}
                    placeholder="Subject / Class"
                    required
                    className="px-2.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold"
                  >
                    Add Class
                  </button>
                </form>

                <div className="space-y-2">
                  {timetable.length > 0 ? (
                    timetable.map((t) => (
                      <div
                        key={t.id}
                        className="p-3 rounded-xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <Clock className="w-4 h-4 text-[#6D28D9]" />
                          <span className="font-bold">{t.day}</span>
                          <span className="text-slate-500">
                            {t.startTime}–{t.endTime}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {t.subject}
                          </span>
                        </div>
                        <button
                          onClick={() => deleteTimetableEntry(t.id)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 text-center py-3">
                      Add your weekly classes so Gemini can plan study schedules around them.
                    </p>
                  )}
                </div>
              </div>
            )}

            {personalSection === 'notes' && (
              <div className="space-y-4">
                <form onSubmit={handleAddNote} className="space-y-2.5">
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      placeholder="Note or Study Plan Title"
                      required
                      className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                    />
                    <input
                      type="text"
                      value={noteSubject}
                      onChange={(e) => setNoteSubject(e.target.value)}
                      placeholder="Subject (optional)"
                      className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Write study notes, key formulas, or revision plan..."
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={noteIsPlan}
                        onChange={(e) => setNoteIsPlan(e.target.checked)}
                      />
                      Mark as Study Plan
                    </label>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold"
                    >
                      Save Note
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {personalNotes.length > 0 ? (
                    personalNotes.map((n) => (
                      <div
                        key={n.id}
                        className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] flex items-start justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-3.5 h-3.5 text-[#6D28D9]" />
                            <span className="text-xs font-bold">{n.title}</span>
                            {n.isStudyPlan && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F3EFFE] text-[#6D28D9] font-semibold">
                                Study Plan
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            {n.content}
                          </p>
                        </div>
                        <button
                          onClick={() => deletePersonalNote(n.id)}
                          className="text-slate-400 hover:text-rose-600 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 text-center py-3">
                      No personal notes saved yet.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
