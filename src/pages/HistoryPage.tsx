import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, History, MessageSquare, Search, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export const HistoryPage: React.FC = () => {
  const { user, conversations, deleteConversation } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    let list = conversations.filter((c) => c.userId === user?.uid);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.messages.some((m) => m.content.toLowerCase().includes(q))
      );
    }
    return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [conversations, user?.uid, search]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <History className="w-6 h-6 text-[#6D28D9]" />
          Conversation History
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Search, reopen, or manage your previous CampusVoice AI sessions.
        </p>

        <div className="relative mt-4">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search past conversations..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length > 0 ? (
          filtered.map((conv) => {
            const preview =
              conv.messages.find((m) => m.role === 'assistant')?.content ||
              conv.messages[0]?.content ||
              '';
            return (
              <div
                key={conv.id}
                className="bg-white dark:bg-[#151221] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#6D28D9] shrink-0" />
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {conv.title}
                    </h3>
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
                      {conv.language === 'hi' ? 'Hindi' : 'English'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    {preview}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(conv.updatedAt).toLocaleString()} · {conv.messages.length} messages
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => navigate(`/assistant?conv=${conv.id}`)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold"
                  >
                    Reopen
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteConversation(conv.id)}
                    className="p-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-slate-400 hover:text-rose-600"
                    title="Delete conversation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-10 text-center text-sm text-slate-500">
            No conversations saved yet. Start chatting with CampusVoice AI!
          </div>
        )}
      </div>
    </div>
  );
};
