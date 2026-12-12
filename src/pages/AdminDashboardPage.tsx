import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileCheck2,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { DeadlineCategory, NoticeCategory, OfficialDocument } from '@/types';

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    currentCollege,
    users,
    officialDocuments,
    reports,
    adminLogs,
    resources,
    posts,
    getOrCreateCollegeInvite,
    uploadOfficialDocument,
    advanceDocumentStatus,
    createNotice,
    createDeadline,
    resolveReport,
    warnUser,
    toggleSuspendUser,
    deletePost,
    deleteResource,
    updateCollegeBranchesAndYears,
  } = useApp();

  const [tab, setTab] = useState<'overview' | 'documents' | 'notices' | 'students' | 'moderation'>(
    'overview'
  );
  const [copied, setCopied] = useState(false);

  // Official doc upload form
  const [docTitle, setDocTitle] = useState('');
  const [docDept, setDocDept] = useState('Office of Academic Affairs');
  const [docCat, setDocCat] = useState<OfficialDocument['category']>('Policy');
  const [docSummary, setDocSummary] = useState('');
  const [docFileName, setDocFileName] = useState('');

  // Notice form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCat, setNoticeCat] = useState<NoticeCategory>('Official College Notices');
  const [noticeDept, setNoticeDept] = useState('Examination Cell');
  const [noticePriority, setNoticePriority] = useState<'high' | 'medium' | 'normal'>('high');
  const [noticeContent, setNoticeContent] = useState('');

  // Deadline form
  const [dlTitle, setDlTitle] = useState('');
  const [dlCat, setDlCat] = useState<DeadlineCategory>('exam');
  const [dlDate, setDlDate] = useState('2026-12-28');
  const [dlSubject, setDlSubject] = useState('');
  const [dlDesc, setDlDesc] = useState('');

  // Branch/year editor
  const [branchesEdit, setBranchesEdit] = useState(currentCollege?.branches.join(', ') || '');
  const [yearsEdit, setYearsEdit] = useState(currentCollege?.academicYears.join(', ') || '');

  if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
    return (
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-10 text-center">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold">Administrator Access Required</h2>
        <p className="text-sm text-slate-500 mt-1">
          Only authorized college administrators can access this console.
        </p>
      </div>
    );
  }

  const invite = currentCollege ? getOrCreateCollegeInvite(currentCollege.id) : null;
  const collegeUsers = users.filter((u) => u.collegeId === user.collegeId);
  const collegeDocs = officialDocuments.filter((d) => d.collegeId === user.collegeId);
  const collegeReports = reports.filter((r) => r.collegeId === user.collegeId);
  const collegeLogs = adminLogs.filter((l) => l.collegeId === user.collegeId);

  const handleDocUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docSummary.trim()) return;
    uploadOfficialDocument({
      title: docTitle.trim(),
      department: docDept.trim(),
      category: docCat,
      summary: docSummary.trim(),
      fileName: docFileName || `${docTitle.replace(/\s+/g, '_')}.pdf`,
    });
    setDocTitle('');
    setDocSummary('');
    setDocFileName('');
  };

  const handleNoticeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) return;
    createNotice({
      title: noticeTitle.trim(),
      category: noticeCat,
      department: noticeDept.trim(),
      priority: noticePriority,
      content: noticeContent.trim(),
    });
    setNoticeTitle('');
    setNoticeContent('');
  };

  const handleDeadlineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dlTitle.trim() || !dlDate) return;
    createDeadline({
      title: dlTitle.trim(),
      category: dlCat,
      dueDate: dlDate,
      subject: dlSubject.trim() || undefined,
      description: dlDesc.trim(),
    });
    setDlTitle('');
    setDlDesc('');
  };

  const handleSaveStructure = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCollege) return;
    const b = branchesEdit.split(',').map((s) => s.trim()).filter(Boolean);
    const y = yearsEdit.split(',').map((s) => s.trim()).filter(Boolean);
    if (b.length && y.length) {
      updateCollegeBranchesAndYears(currentCollege.id, b, y);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#6D28D9]" />
            College Admin Console
          </h1>
          <p className="text-sm text-slate-500 mt-1">{currentCollege?.name}</p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[#F3EFFE] dark:bg-[#241B3E] p-1 rounded-2xl">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'documents', label: 'Official Docs' },
            { id: 'notices', label: 'Notices & Deadlines' },
            { id: 'students', label: 'Students & Branches' },
            { id: 'moderation', label: 'Moderation & Logs' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-white dark:bg-[#151221] text-[#6D28D9] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#151221] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] p-5">
              <p className="text-xs text-slate-500">Total College Members</p>
              <p className="text-2xl font-bold mt-1">{currentCollege?.memberCount.toLocaleString()}</p>
            </div>
            <div className="bg-white dark:bg-[#151221] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] p-5">
              <p className="text-xs text-slate-500">Approved AI Documents</p>
              <p className="text-2xl font-bold mt-1">
                {collegeDocs.filter((d) => d.status === 'approved').length}
              </p>
            </div>
            <div className="bg-white dark:bg-[#151221] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] p-5">
              <p className="text-xs text-slate-500">Community Posts & Notes</p>
              <p className="text-2xl font-bold mt-1">
                {posts.filter((p) => p.collegeId === user.collegeId).length +
                  resources.filter((r) => r.collegeId === user.collegeId).length}
              </p>
            </div>
            <div className="bg-white dark:bg-[#151221] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] p-5">
              <p className="text-xs text-slate-500">Open Reports</p>
              <p className="text-2xl font-bold text-rose-600 mt-1">
                {collegeReports.filter((r) => r.status === 'open').length}
              </p>
            </div>
          </div>

          {invite && (
            <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-sm">Permanent College Invitation Link</h3>
                <p className="text-xs text-slate-500 mt-1">
                  campusvoice.app/join/{invite.code} · {invite.joinedCount} joined via link
                </p>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/join/${invite.code}`);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="px-4 py-2 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? 'Copied Link' : 'Copy Invite Link'}
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'documents' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleDocUpload}
            className="lg:col-span-5 bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3.5 h-fit"
          >
            <h2 className="font-bold flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#6D28D9]" />
              Upload Official Document
            </h2>
            <p className="text-xs text-slate-500">
              Flow: Upload → Review → Approve → Available to AI Assistant.
            </p>
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Document Title"
              required
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
            <input
              type="text"
              value={docDept}
              onChange={(e) => setDocDept(e.target.value)}
              placeholder="Issuing Department"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
            <select
              value={docCat}
              onChange={(e) => setDocCat(e.target.value as OfficialDocument['category'])}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            >
              {['Policy', 'Syllabus', 'Exam Schedule', 'Admissions', 'Handbook'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              value={docSummary}
              onChange={(e) => setDocSummary(e.target.value)}
              placeholder="Summary / key policies for AI indexing..."
              required
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => setDocFileName(e.target.files?.[0]?.name || '')}
              className="text-xs text-slate-500"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold"
            >
              Upload for Review
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {collegeDocs.map((d) => (
              <div
                key={d.id}
                className="bg-white dark:bg-[#151221] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#6D28D9]">{d.category}</span>
                  <span
                    className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                      d.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : d.status === 'in_review'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {d.status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="font-bold text-sm">{d.title}</h3>
                <p className="text-xs text-slate-500">{d.summary}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#E8E4F3] dark:border-[#2B2442]">
                  <span className="text-[11px] text-slate-400">{d.fileName}</span>
                  <div className="flex gap-2">
                    {d.status === 'uploaded' && (
                      <button
                        onClick={() => advanceDocumentStatus(d.id, 'in_review')}
                        className="px-3 py-1 rounded-lg bg-amber-500 text-white text-xs font-semibold"
                      >
                        Move to Review
                      </button>
                    )}
                    {d.status !== 'approved' && (
                      <button
                        onClick={() => advanceDocumentStatus(d.id, 'approved')}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        Approve & Publish to AI
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'notices' && (
        <div className="grid md:grid-cols-2 gap-6">
          <form
            onSubmit={handleNoticeSubmit}
            className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3"
          >
            <h2 className="font-bold flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#6D28D9]" />
              Publish Official Notice
            </h2>
            <input
              type="text"
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="Notice Headline"
              required
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={noticeCat}
                onChange={(e) => setNoticeCat(e.target.value as NoticeCategory)}
                className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
              >
                {[
                  'Official College Notices',
                  'Exam Notices',
                  'Admission Notices',
                  'Announcements',
                  'Department Notices',
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={noticePriority}
                onChange={(e) => setNoticePriority(e.target.value as 'high' | 'medium' | 'normal')}
                className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="normal">Normal Priority</option>
              </select>
            </div>
            <input
              type="text"
              value={noticeDept}
              onChange={(e) => setNoticeDept(e.target.value)}
              placeholder="Department"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
            <textarea
              rows={3}
              value={noticeContent}
              onChange={(e) => setNoticeContent(e.target.value)}
              placeholder="Notice body..."
              required
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold"
            >
              Publish Notice
            </button>
          </form>

          <form
            onSubmit={handleDeadlineSubmit}
            className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3"
          >
            <h2 className="font-bold">Add Official Deadline</h2>
            <input
              type="text"
              value={dlTitle}
              onChange={(e) => setDlTitle(e.target.value)}
              placeholder="Deadline Title"
              required
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={dlCat}
                onChange={(e) => setDlCat(e.target.value as DeadlineCategory)}
                className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
              >
                <option value="exam">Exam</option>
                <option value="assignment">Assignment</option>
                <option value="admission">Admission</option>
                <option value="event">Event</option>
              </select>
              <input
                type="date"
                value={dlDate}
                onChange={(e) => setDlDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
              />
            </div>
            <input
              type="text"
              value={dlSubject}
              onChange={(e) => setDlSubject(e.target.value)}
              placeholder="Subject (optional)"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
            <textarea
              rows={3}
              value={dlDesc}
              onChange={(e) => setDlDesc(e.target.value)}
              placeholder="Details..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold"
            >
              Publish Deadline
            </button>
          </form>
        </div>
      )}

      {tab === 'students' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3">
            <h2 className="font-bold flex items-center gap-2">
              <Users className="w-4 h-4 text-[#6D28D9]" />
              Student Management
            </h2>
            {collegeUsers.map((u) => (
              <div
                key={u.uid}
                className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold">
                    {u.name}{' '}
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#F3EFFE] text-[#6D28D9]">
                      {u.role}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {u.email} · {u.branch} · Warnings: {u.warningsCount}
                  </p>
                </div>
                {u.uid !== user.uid && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => warnUser(u.uid)}
                      className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-xs font-semibold"
                    >
                      Warn
                    </button>
                    <button
                      onClick={() => toggleSuspendUser(u.uid)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        u.suspended
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {u.suspended ? 'Unsuspend' : 'Suspend'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveStructure}
            className="lg:col-span-5 bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3 h-fit"
          >
            <h2 className="font-bold">Branch & Academic Year Management</h2>
            <div>
              <label className="block text-xs font-semibold mb-1">Branches (comma-separated)</label>
              <input
                type="text"
                value={branchesEdit}
                onChange={(e) => setBranchesEdit(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Academic Years (comma-separated)
              </label>
              <input
                type="text"
                value={yearsEdit}
                onChange={(e) => setYearsEdit(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold"
            >
              Update College Structure
            </button>
          </form>
        </div>
      )}

      {tab === 'moderation' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3">
            <h2 className="font-bold">Reported Content & Moderation</h2>
            {collegeReports.map((rep) => (
              <div
                key={rep.id}
                className="p-4 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] space-y-2"
              >
                <div className="flex justify-between text-xs">
                  <span className="font-bold uppercase text-[#6D28D9]">{rep.targetType}</span>
                  <span className="uppercase font-semibold text-slate-500">{rep.status}</span>
                </div>
                <p className="text-sm font-semibold">{rep.targetTitle}</p>
                <p className="text-xs text-slate-500">Reason: {rep.reason}</p>
                {rep.status === 'open' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => {
                        if (rep.targetType === 'post') deletePost(rep.targetId);
                        if (rep.targetType === 'resource') deleteResource(rep.targetId);
                        resolveReport(rep.id, 'resolved');
                      }}
                      className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Remove & Resolve
                    </button>
                    <button
                      onClick={() => resolveReport(rep.id, 'dismissed')}
                      className="px-3 py-1 rounded-lg border border-[#E8E4F3] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3">
            <h2 className="font-bold">Admin Activity Logs</h2>
            {collegeLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-xs"
              >
                <p className="font-bold text-slate-900 dark:text-white">{log.action}</p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">{log.details}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {log.actorName} · {new Date(log.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
