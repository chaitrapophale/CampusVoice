import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { COMMUNITY_RULES } from '@/data/demoData';

interface GuidelinesModalProps {
  open: boolean;
  onAccept: () => void;
}

export const GuidelinesModal: React.FC<GuidelinesModalProps> = ({ open, onAccept }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] shadow-2xl p-6 sm:p-7">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              CampusVoice Community Guidelines
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Please review and accept before your first community interaction.
            </p>
          </div>
        </div>

        <ol className="space-y-2.5 my-5 max-h-72 overflow-y-auto pr-1">
          {COMMUNITY_RULES.map((rule, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200 bg-[#FAF8FF] dark:bg-[#1C172B] px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442]"
            >
              <span className="w-5 h-5 rounded-full bg-[#6D28D9] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ol>

        <button
          onClick={onAccept}
          className="w-full py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold text-sm shadow-md shadow-violet-600/20 transition"
        >
          Accept Guidelines & Continue
        </button>
      </div>
    </div>
  );
};
