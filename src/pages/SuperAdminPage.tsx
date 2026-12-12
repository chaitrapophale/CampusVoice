import React, { useMemo } from 'react';
import { AlertTriangle, Building2, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export const SuperAdminPage: React.FC = () => {
  const {
    user,
    colleges,
    users,
    reports,
    adminLogs,
    updateUserRole,
    toggleSuspendUser,
    resolveReport,
  } = useApp();

  const potentialDuplicates = useMemo(() => {
    const groups = new Map<string, typeof colleges>();
    for (const c of colleges) {
      const key = c.normalizedName;
      groups.set(key, [...(groups.get(key) || []), c]);
    }
    return Array.from(groups.values()).filter((g) => g.length > 1);
  }, [colleges]);

  if (!user || user.role !== 'super_admin') {
    return (
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-10 text-center">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold">Super Admin Access Required</h2>
        <p className="text-sm text-slate-500 mt-1">
          This area is restricted to platform-wide Super Administrators.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-amber-500" />
          Super Admin Platform Oversight
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Multi-college governance, duplicate institution detection, role permissions, and
          platform-wide moderation.
        </p>
      </div>

      {/* Duplicate Detection */}
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3">
        <h2 className="font-bold flex items-center gap-2 text-sm">
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          Duplicate College Detection
        </h2>
        {potentialDuplicates.length === 0 ? (
          <p className="text-xs text-emerald-600 font-semibold">
            No duplicate college communities detected across {colleges.length} institutions.
          </p>
        ) : (
          potentialDuplicates.map((grp, i) => (
            <div key={i} className="p-3 rounded-xl bg-amber-50 text-xs text-amber-800">
              Duplicate group: {grp.map((c) => `${c.name} (${c.location})`).join(' | ')}
            </div>
          ))
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* College Management */}
        <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3">
          <h2 className="font-bold flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#6D28D9]" />
            All Colleges ({colleges.length})
          </h2>
          {colleges.map((c) => (
            <div
              key={c.id}
              className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold">{c.name}</p>
                <p className="text-xs text-slate-500">
                  {c.location} · Invite: <code>{c.inviteCode}</code>
                </p>
              </div>
              <span className="text-xs font-semibold text-[#6D28D9]">
                {c.memberCount} members
              </span>
            </div>
          ))}
        </div>

        {/* Role & Admin Management */}
        <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3">
          <h2 className="font-bold flex items-center gap-2">
            <Users className="w-4 h-4 text-[#6D28D9]" />
            Role Permissions & Users
          </h2>
          {users.map((u) => (
            <div
              key={u.uid}
              className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{u.name}</p>
                <p className="text-xs text-slate-500 truncate">{u.email}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={u.role}
                  onChange={(e) =>
                    updateUserRole(u.uid, e.target.value as 'student' | 'admin' | 'super_admin')
                  }
                  className="px-2 py-1 rounded-lg border border-[#E8E4F3] dark:border-[#2B2442] bg-white dark:bg-[#151221] text-xs font-semibold"
                >
                  <option value="student">Student</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
                {u.uid !== user.uid && (
                  <button
                    onClick={() => toggleSuspendUser(u.uid)}
                    className="px-2 py-1 rounded-lg bg-rose-100 text-rose-700 text-xs font-semibold"
                  >
                    {u.suspended ? 'Restore' : 'Suspend'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Platform Moderation & System Logs */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3">
          <h2 className="font-bold">Platform-Wide Reports</h2>
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="p-3.5 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-bold">{rep.targetTitle}</p>
                <p className="text-[11px] text-slate-500">
                  {rep.reason} · Status: {rep.status}
                </p>
              </div>
              {rep.status === 'open' && (
                <button
                  onClick={() => resolveReport(rep.id, 'resolved')}
                  className="px-3 py-1 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold"
                >
                  Resolve
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-3">
          <h2 className="font-bold">System Activity Logs</h2>
          {adminLogs.slice(0, 8).map((l) => (
            <div
              key={l.id}
              className="p-3 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-xs"
            >
              <span className="font-bold">{l.action}:</span> {l.details}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
