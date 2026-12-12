import React, { useMemo, useState } from 'react';
import {
  Ban,
  Bookmark,
  Flag,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { GuidelinesModal } from '@/components/GuidelinesModal';
import type { PostCategory } from '@/types';

const POST_CATEGORIES: PostCategory[] = [
  'Ask a Question',
  'Share Notes',
  'Academic Discussion',
  'Project Collaboration',
  'General Academic Help',
];

export const CommunityPage: React.FC = () => {
  const {
    user,
    currentCollege,
    subcommunities,
    posts,
    comments,
    acceptGuidelines,
    createPost,
    togglePostLike,
    togglePostBookmark,
    addComment,
    deletePost,
    submitReport,
    blockUser,
  } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');
  const [showComposer, setShowComposer] = useState(false);

  // Post composer state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PostCategory>('Ask a Question');
  const [subcommunityId, setSubcommunityId] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  // Comment state
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [replyingTo, setReplyingTo] = useState<Record<string, string | undefined>>({});
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [reportTarget, setReportTarget] = useState<{
    type: 'post' | 'user';
    id: string;
    title: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState('');

  const collegeSubs = useMemo(
    () => subcommunities.filter((s) => s.collegeId === user?.collegeId),
    [subcommunities, user?.collegeId]
  );

  const filteredPosts = useMemo(() => {
    const blocked = new Set(user?.blockedUserIds || []);
    let list = posts.filter(
      (p) => p.collegeId === user?.collegeId && !blocked.has(p.authorId)
    );
    if (categoryFilter !== 'All') {
      list = list.filter((p) => p.category === categoryFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          p.authorName.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'popular') {
      list = [...list].sort((a, b) => b.likes.length - a.likes.length);
    } else {
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list;
  }, [posts, user?.collegeId, user?.blockedUserIds, categoryFilter, search, sortBy]);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    createPost({
      subcommunityId: subcommunityId || collegeSubs[0]?.id || '',
      category,
      title,
      content,
      attachmentName: attachmentName || undefined,
      attachmentUrl: attachmentName ? '#demo-attachment' : undefined,
    });
    setTitle('');
    setContent('');
    setAttachmentName('');
    setShowComposer(false);
  };

  const handleSendComment = (postId: string) => {
    const text = commentInputs[postId];
    if (!text?.trim()) return;
    addComment(postId, text, replyingTo[postId]);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    setReplyingTo((prev) => ({ ...prev, [postId]: undefined }));
    setExpandedComments((prev) => ({ ...prev, [postId]: true }));
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !reportReason.trim()) return;
    submitReport({
      targetType: reportTarget.type,
      targetId: reportTarget.id,
      targetTitle: reportTarget.title,
      reason: reportReason,
    });
    setReportTarget(null);
    setReportReason('');
  };

  return (
    <div className="space-y-6">
      <GuidelinesModal
        open={Boolean(user && !user.guidelinesAccepted)}
        onAccept={acceptGuidelines}
      />

      {/* College Community Header */}
      <div className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {currentCollege && (
            <img
              src={currentCollege.logoUrl}
              alt={currentCollege.name}
              className="w-14 h-14 rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442]"
            />
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {currentCollege?.name || 'My College Community'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3 mt-1">
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#6D28D9]" />
                {currentCollege?.memberCount.toLocaleString() || 0} members
              </span>
              <span>{currentCollege?.location}</span>
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowComposer(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold shadow-sm transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Post
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white dark:bg-[#151221] rounded-2xl border border-[#E8E4F3] dark:border-[#2B2442] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search community discussions, notes, or authors..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs font-medium"
          >
            <option value="All">All Categories</option>
            {POST_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'latest' | 'popular')}
            className="px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs font-medium"
          >
            <option value="latest">Latest</option>
            <option value="popular">Popular</option>
          </select>
        </div>
      </div>

      {/* Feed */}
      <div className="space-y-4">
        {filteredPosts.map((post) => {
          const isLiked = user ? post.likes.includes(user.uid) : false;
          const isSaved = user ? post.bookmarkedBy.includes(user.uid) : false;
          const postComments = comments.filter((c) => c.postId === post.id);
          const isExpanded = expandedComments[post.id] ?? false;

          return (
            <article
              key={post.id}
              className="bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD] font-bold text-sm flex items-center justify-center">
                    {post.authorName.charAt(0)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {post.authorName}
                      </span>
                      <span className="text-xs text-slate-500">
                        {post.authorBranch} · {post.authorYear}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
                    {post.category}
                  </span>
                  {post.authorId !== user?.uid && (
                    <>
                      <button
                        onClick={() =>
                          setReportTarget({ type: 'post', id: post.id, title: post.title })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600"
                        title="Report Post"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => blockUser(post.authorId)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        title="Block User"
                      >
                        <Ban className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  {(post.authorId === user?.uid ||
                    user?.role === 'admin' ||
                    user?.role === 'super_admin') && (
                    <button
                      onClick={() => deletePost(post.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                      title="Delete Post"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {post.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 whitespace-pre-line leading-relaxed">
                  {post.content}
                </p>
              </div>

              {post.attachmentName && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-medium text-[#6D28D9] dark:text-[#C4B5FD]">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>{post.attachmentName}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-[#E8E4F3] dark:border-[#2B2442]">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => togglePostLike(post.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                      isLiked
                        ? 'bg-[#6D28D9] text-white'
                        : 'bg-[#FAF8FF] dark:bg-[#1C172B] text-slate-600 dark:text-slate-300 hover:bg-[#F3EFFE]'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{post.likes.length}</span>
                  </button>
                  <button
                    onClick={() =>
                      setExpandedComments((prev) => ({ ...prev, [post.id]: !isExpanded }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8FF] dark:bg-[#1C172B] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-[#F3EFFE]"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{postComments.length} Comments</span>
                  </button>
                </div>
                <button
                  onClick={() => togglePostBookmark(post.id)}
                  className={`p-2 rounded-xl transition ${
                    isSaved
                      ? 'bg-[#F3EFFE] text-[#6D28D9] dark:bg-[#241B3E] dark:text-[#C4B5FD]'
                      : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                  title="Bookmark Post"
                >
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>

              {/* Comments & Replies */}
              {isExpanded && (
                <div className="pt-3 space-y-3 border-t border-[#E8E4F3] dark:border-[#2B2442]">
                  {postComments.map((c) => (
                    <div
                      key={c.id}
                      className={`p-3 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] ${
                        c.parentId ? 'ml-6 border-l-2 border-l-[#6D28D9]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {c.authorName} · {c.authorBranch}
                        </span>
                        <button
                          onClick={() =>
                            setReplyingTo((prev) => ({ ...prev, [post.id]: c.id }))
                          }
                          className="text-[#6D28D9] dark:text-[#A78BFA] font-medium hover:underline"
                        >
                          Reply
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {c.content}
                      </p>
                    </div>
                  ))}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentInputs[post.id] || ''}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder={
                        replyingTo[post.id] ? 'Write a reply...' : 'Add a helpful comment...'
                      }
                      className="flex-1 px-3.5 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                    />
                    <button
                      onClick={() => handleSendComment(post.id)}
                      className="px-3.5 py-2 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* New Post Modal */}
      {showComposer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Create Community Post</h2>
              <button onClick={() => setShowComposer(false)} className="p-1.5 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePost} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PostCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  >
                    {POST_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Subcommunity</label>
                  <select
                    value={subcommunityId || collegeSubs[0]?.id || ''}
                    onChange={(e) => setSubcommunityId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-xs"
                  >
                    {collegeSubs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Clear, specific headline..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Content</label>
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Share details, questions, or study notes..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Attach PDF / File (optional)
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg"
                  onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
                  className="text-xs text-slate-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold text-sm"
              >
                Publish Post
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50">
          <div className="w-full max-w-md bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Report Content</h3>
              <button onClick={() => setReportTarget(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">Reporting: {reportTarget.title}</p>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <textarea
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe why this violates community guidelines..."
                required
                className="w-full px-3 py-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-[#FAF8FF] dark:bg-[#1C172B] text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                Submit Report
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
