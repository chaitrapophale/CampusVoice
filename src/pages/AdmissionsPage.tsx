import React, { useMemo, useState } from 'react';
import { CheckSquare, FileCheck2, GraduationCap, HelpCircle, Square } from 'lucide-react';
import { useApp } from '@/context/AppContext';

const REQUIRED_DOCS = [
  'Class 10 & Class 12 Original Marksheets',
  'Entrance Exam Score Card & Rank Letter',
  'Official Seat Allotment Letter',
  'Transfer & Migration Certificates',
  'Category / Income Certificate (if applicable)',
  'Medical Fitness Certificate & 4 Passport Photos',
];

const FAQS = [
  {
    q: 'Are original documents retained during verification?',
    a: 'Originals are verified at the Admissions Cell counter and returned immediately; self-attested photocopies are retained for the student file.',
  },
  {
    q: 'How do I apply for hostel allotment after admission?',
    a: 'Once your admission fee receipt is generated, log into the hostel portal using your provisional roll number within 48 hours.',
  },
  {
    q: 'Where can I check spot round updates?',
    a: 'All official spot round schedules are published under Official Notices → Admission Notices.',
  },
];

export const AdmissionsPage: React.FC = () => {
  const { user, currentCollege, notices, officialDocuments, deadlines } = useApp();
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const admissionNotices = useMemo(
    () =>
      notices.filter(
        (n) => n.collegeId === user?.collegeId && n.category === 'Admission Notices'
      ),
    [notices, user?.collegeId]
  );

  const admissionDocs = useMemo(
    () =>
      officialDocuments.filter(
        (d) =>
          d.collegeId === user?.collegeId &&
          d.status === 'approved' &&
          d.category === 'Admissions'
      ),
    [officialDocuments, user?.collegeId]
  );

  const admissionDeadlines = useMemo(
    () =>
      deadlines.filter(
        (d) => d.collegeId === user?.collegeId && d.category === 'admission'
      ),
    [deadlines, user?.collegeId]
  );

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-[#6D28D9]" />
          Admissions Guide — {currentCollege?.name}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Official procedures, eligibility, document checklist, deadlines, and verified sources.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          {/* Step-by-step Procedure */}
          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-4">
            <h2 className="font-bold text-slate-900 dark:text-white">
              Step-by-Step Admission Procedure
            </h2>
            <ol className="space-y-3">
              {[
                'Verify eligibility criteria (minimum 60% / 75% aggregate as per official brochure) and entrance rank.',
                'Complete online registration & upload scanned academic certificates.',
                'Report to the Admissions Cell for physical document verification.',
                'Pay semester tuition & hostel fees via the official payment gateway.',
                'Collect your institutional email & join your CampusVoice college community.',
              ].map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-sm"
                >
                  <span className="w-6 h-6 rounded-full bg-[#6D28D9] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Interactive Document Checklist */}
          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-3">
            <h2 className="font-bold text-slate-900 dark:text-white">
              Required Documents Checklist
            </h2>
            <div className="space-y-2">
              {REQUIRED_DOCS.map((item) => {
                const isChecked = Boolean(checked[item]);
                return (
                  <button
                    key={item}
                    onClick={() => setChecked((prev) => ({ ...prev, [item]: !isChecked }))}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-left text-sm"
                  >
                    {isChecked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className={isChecked ? 'line-through text-slate-400' : ''}>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Deadlines, Official Sources & FAQs */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-3">
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-emerald-500" />
              Official Admission Sources
            </h2>
            {admissionDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">{doc.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{doc.summary}</p>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold mt-1.5 block">
                  Verified · {doc.department} ({doc.fileName})
                </span>
              </div>
            ))}
            {admissionDeadlines.map((dl) => (
              <div
                key={dl.id}
                className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442]"
              >
                <div className="flex justify-between text-xs font-semibold">
                  <span>{dl.title}</span>
                  <span className="text-[#6D28D9]">{dl.dueDate}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{dl.description}</p>
              </div>
            ))}
            {admissionNotices.map((n) => (
              <div
                key={n.id}
                className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442]"
              >
                <p className="text-xs font-bold">{n.title}</p>
                <p className="text-xs text-slate-500 mt-1">{n.content}</p>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs space-y-3">
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#6D28D9]" />
              Admission FAQs
            </h2>
            {FAQS.map((faq) => (
              <div
                key={faq.q}
                className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442]"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">{faq.q}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
