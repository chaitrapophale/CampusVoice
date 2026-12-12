import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Download,
  FileText,
  Flag,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { AcademicResource, ResourceCategory } from '@/types';

const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'Lecture Notes',
  'Previous Year Question Papers',
  'Assignments',
  'Lab Manuals',
  'Study Materials',
  'Project Resources',
  'Reference Documents',
];

export const ResourcesPage: React.FC = () => {
  const {
    user,
    currentCollege,
    resources,
    uploadResource,
    toggleResourceBookmark,
    downloadResource,
    submitReport,
  } = useApp();

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [viewTab, setViewTab] = useState<'all' | 'bookmarked' | 'my_uploads'>('all');
  const [showUpload, setShowUpload] = useState(false);
  const [detailItem, setDetailItem] = useState<AcademicResource | null>(null);

  // Upload form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [branch, setBranch] = useState(user?.branch || 'CSE');
  const [academicYear, setAcademicYear] = useState(user?.academicYear || 'Second Year');
  const [semester, setSemester] = useState('Semester 4');
  const [category, setCategory] = useState<ResourceCategory>('Lecture Notes');
  const [fileName, setFileName] = useState('');

  const filtered = useMemo(() => {
    let list = resources.filter((r) => r.collegeId === user?.collegeId);
    if (viewTab === 'bookmarked' && user) {
      list = list.filter((r) => r.bookmarkedBy.includes(user.uid));
    } else if (viewTab === 'my_uploads' && user) {
      list = list.filter((r) => r.uploadedBy === user.uid);
    }
    if (branchFilter !== 'All') {
      list = list.filter((r) => r.branch === branchFilter);
    }
    if (categoryFilter !== 'All') {
      list = list.filter((r) => r.category === categoryFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.subject.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
      );
    }
    return list;
  }, [resources, user, viewTab, branchFilter, categoryFilter, search]);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim()) return;
    uploadResource({
      title: title.trim(),
      description: description.trim(),
      subject: subject.trim(),
      branch,
      academicYear,
      semester,
      category,
      fileName: fileName || `${subject.replace(/\s+/g, '_')}.pdf`,
      fileUrl: '#demo-uploaded-pdf',
      fileSize: '2.4 MB',
    });
    setTitle('');
    setDescription('');
    setSubject('');
    setFileName('');
    setShowUpload(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#6D28D9]" />
            Notes & Resource Library
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Student-contributed notes, PYQs, lab manuals, and study materials for{' '}
            {currentCollege?.name}.
          </p>
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold shrink-0 transition"
        >
          <Plus className="w-4 h-4" />
          Upload Resource
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#151221] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by subject, title, or topic (e.g. DBMS, Mathematics)..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
            />
          </div>
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs font-medium"
          >
            <option value="All">All Branches</option>
            {(currentCollege?.branches || ['CSE', 'IT', 'ECE']).map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs font-medium"
          >
            <option value="All">All Categories</option>
            {RESOURCE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          {[
            { id: 'all', label: 'All Resources' },
            { id: 'bookmarked', label: 'Bookmarked' },
            { id: 'my_uploads', label: 'My Upload History' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setViewTab(t.id as typeof viewTab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                viewTab === t.id
                  ? 'bg-[#6D28D9] text-white'
                  : 'bg-[#FAF8FF] dark:bg-[#1C172B] text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Resource Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((res) => {
          const isSaved = user ? res.bookmarkedBy.includes(user.uid) : false;
          return (
            <div
              key={res.id}
              className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 shadow-xs flex flex-col justify-between gap-4 hover:shadow-md transition"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
                    {res.category}
                  </span>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                    Student-Contributed
                  </span>
                </div>

                <h3
                  onClick={() => setDetailItem(res)}
                  className="font-bold text-slate-900 dark:text-white cursor-pointer hover:text-[#6D28D9]"
                >
                  {res.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {res.description}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="px-2 py-0.5 rounded-lg bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442]">
                    {res.subject}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442]">
                    {res.branch} · {res.academicYear}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E8E4F3] dark:border-[#2B2442] space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>By {res.uploadedByName}</span>
                  <span>
                    {res.downloads} downloads · {res.fileSize}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => downloadResource(res.id)}
                    className="flex-1 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                  <button
                    onClick={() => toggleResourceBookmark(res.id)}
                    className={`p-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] ${
                      isSaved ? 'bg-[#F3EFFE] text-[#6D28D9]' : 'text-slate-500'
                    }`}
                    title="Bookmark"
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() =>
                      submitReport({
                        targetType: 'resource',
                        targetId: res.id,
                        targetTitle: res.title,
                        reason: 'Flagged by student for review',
                      })
                    }
                    className="p-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-slate-400 hover:text-amber-600"
                    title="Report Resource"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#6D28D9]" />
                Upload Academic Resource
              </h2>
              <button onClick={() => setShowUpload(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpload} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="e.g., DBMS Unit 3 Normalization Notes"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Subject *</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  placeholder="e.g., Database Management Systems"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  >
                    {RESOURCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Branch</label>
                  <select
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  >
                    {(currentCollege?.branches || ['CSE', 'IT', 'ECE']).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Academic Year</label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  >
                    {(currentCollege?.academicYears || ['First Year', 'Second Year']).map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Semester</label>
                  <input
                    type="text"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Topics covered, professor name, exam relevance..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">PDF or Document</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx"
                  onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
                  className="text-xs text-slate-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold text-sm"
              >
                Upload & Share with College
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50">
          <div className="w-full max-w-md bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F3EFFE] text-[#6D28D9]">
                {detailItem.category}
              </span>
              <button onClick={() => setDetailItem(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-lg font-bold">{detailItem.title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">{detailItem.description}</p>
            <div className="p-3 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] text-xs space-y-1">
              <p>
                <strong>Subject:</strong> {detailItem.subject}
              </p>
              <p>
                <strong>Branch & Year:</strong> {detailItem.branch} · {detailItem.academicYear} (
                {detailItem.semester})
              </p>
              <p>
                <strong>Uploaded by:</strong> {detailItem.uploadedByName} (Community Resource)
              </p>
              <p>
                <strong>File:</strong> {detailItem.fileName} ({detailItem.fileSize})
              </p>
            </div>
            <button
              onClick={() => downloadResource(detailItem.id)}
              className="w-full py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Download Resource
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
