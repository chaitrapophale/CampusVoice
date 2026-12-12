import React from 'react';

export const BrandLogo: React.FC<{ size?: 'sm' | 'md' | 'lg'; showTagline?: boolean }> = ({
  size = 'md',
  showTagline = false,
}) => {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${iconSize} rounded-xl bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] flex items-center justify-center shadow-sm shadow-violet-500/25`}
      >
        <svg viewBox="0 0 28 28" className="w-5 h-5 text-white" fill="none">
          <rect x="4" y="10" width="2.8" height="8" rx="1.4" fill="currentColor" opacity="0.85" />
          <rect x="9" y="6" width="2.8" height="16" rx="1.4" fill="currentColor" />
          <rect x="14" y="3" width="2.8" height="22" rx="1.4" fill="currentColor" />
          <rect x="19" y="7" width="2.8" height="14" rx="1.4" fill="currentColor" />
          <rect x="24" y="11" width="2.8" height="6" rx="1.4" fill="currentColor" opacity="0.85" />
        </svg>
      </div>
      <div className="leading-tight">
        <span className={`${textSize} font-bold tracking-tight text-slate-900 dark:text-white`}>
          Campus<span className="text-[#6D28D9] dark:text-[#A78BFA]">Voice</span>
        </span>
        {showTagline && (
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Your College. Your Community. Your AI.
          </p>
        )}
      </div>
    </div>
  );
};
