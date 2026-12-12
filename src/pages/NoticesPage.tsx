import React, { useMemo, useState } from 'react';
import { Download, Eye, FileText, Search, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { NoticeCategory, NoticeItem } from '@/types';

const NOTICE_CATEGORIES: NoticeCategory[] = [
  'Official College Notices',
  'Exam Notices',
  'Admission Notices',
  'Announcements',
  'Department Notices',
];

export const NoticesPage: React.FC = () => {
  const { user, notices } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [previewNotice, setPreviewNotice] = useState<NoticeItem | null>(null);

  const filtered = useMemo(() => {
    let list = notices.filter((n) => n.collegeId === user?.collegeId);
    if (category !== 'All') {
      list = list.filter((n) => n.category === category);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.department.toLowerCase().includes(q)
      );
    }
    return list;
  }, [notices, user?.collegeId, category, search]);

  const handleDownloadNotice = (n: NoticeItem) => {
    const text = `OFFICIAL COLLEGE NOTICE\n=======================\nTitle: ${n.title}\nCategory: ${n.category}\nDepartment: ${n.department}\nPublished: ${n.publishedAt}\nPublished By: ${n.publishedBy}\n\n${n.content}\n`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (n.pdfName || `${n.id}.txt`).replace(/\.pdf$/i, '.txt');
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileText className="w-6 h-6 text-[#6D28D9]" />
          Official Notices
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Verified exam schedules, admission circulars, and department announcements published by
          authorized administrators.
        </p>

        <div className="mt-5 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notices by title, department, or keyword..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs font-semibold"
          >
            <option value="All">All Categories</option>
            {NOTICE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((n) => (
          <div
            key={n.id}
            className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
                  {n.category}
                </span>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    n.priority === 'high'
                      ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300'
                      : n.priority === 'medium'
                      ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                  }`}
                >
                  {n.priority} priority
                </span>
              </div>

              <h2 className="text-base font-bold text-slate-900 dark:text-white">{n.title}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {n.content}
              </p>
            </div>

            <div className="pt-3 border-t border-[#E8E4F3] dark:border-[#2B2442] flex items-center justify-between gap-2">
              <div className="text-[11px] text-slate-400">
                {n.department} · {n.publishedAt}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPreviewNotice(n)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-semibold hover:text-[#6D28D9]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  onClick={() => handleDownloadNotice(n)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  PDF
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* PDF / Notice Preview Modal */}
      {previewNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F3EFFE] text-[#6D28D9]">
                {previewNotice.category}
              </span>
              <button onClick={() => setPreviewNotice(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-lg font-bold">{previewNotice.title}</h3>
            <p className="text-xs text-slate-500">
              {previewNotice.department} · Published {previewNotice.publishedAt} by{' '}
              {previewNotice.publishedBy}
            </p>
            <div className="p-4 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-sm leading-relaxed whitespace-pre-line">
              {previewNotice.content}
            </div>
            <button
              onClick={() => handleDownloadNotice(previewNotice)}
              className="w-full py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Official Circular
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
