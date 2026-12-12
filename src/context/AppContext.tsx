import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '@/lib/firebase';
import {
  buildDefaultSubcommunities,
  DEMO_ADMIN_LOGS,
  DEMO_COLLEGES,
  DEMO_COMMENTS,
  DEMO_CONVERSATIONS,
  DEMO_DEADLINES,
  DEMO_INVITATIONS,
  DEMO_NOTICES,
  DEMO_OFFICIAL_DOCS,
  DEMO_POSTS,
  DEMO_REMINDERS,
  DEMO_REPORTS,
  DEMO_RESOURCES,
  DEMO_SUBCOMMUNITIES,
  DEMO_USERS,
} from '@/data/demoData';
import type {
  AcademicResource,
  AIConversation,
  AdminActivityLog,
  College,
  CommunityPost,
  DeadlineItem,
  Invitation,
  NoticeItem,
  NotificationItem,
  OfficialDocument,
  PersonalReminder,
  PostComment,
  ReportItem,
  Subcommunity,
  UserProfile,
} from '@/types';

const STORAGE_KEY = 'campusvoice_state_v1';

export function normalizeInstitutionText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface PersistedState {
  currentUserId: string | null;
  users: UserProfile[];
  colleges: College[];
  invitations: Invitation[];
  subcommunities: Subcommunity[];
  posts: CommunityPost[];
  comments: PostComment[];
  resources: AcademicResource[];
  officialDocuments: OfficialDocument[];
  notices: NoticeItem[];
  deadlines: DeadlineItem[];
  reminders: PersonalReminder[];
  conversations: AIConversation[];
  reports: ReportItem[];
  adminLogs: AdminActivityLog[];
  theme: 'light' | 'dark';
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    currentUserId: null,
    users: DEMO_USERS,
    colleges: DEMO_COLLEGES,
    invitations: DEMO_INVITATIONS,
    subcommunities: DEMO_SUBCOMMUNITIES,
    posts: DEMO_POSTS,
    comments: DEMO_COMMENTS,
    resources: DEMO_RESOURCES,
    officialDocuments: DEMO_OFFICIAL_DOCS,
    notices: DEMO_NOTICES,
    deadlines: DEMO_DEADLINES,
    reminders: DEMO_REMINDERS,
    conversations: DEMO_CONVERSATIONS,
    reports: DEMO_REPORTS,
    adminLogs: DEMO_ADMIN_LOGS,
    theme: 'light',
  };
}

interface AppContextValue {
  isFirebaseMode: boolean;
  user: UserProfile | null;
  currentCollege: College | null;
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Datasets (filtered or global for discovery/super-admin)
  colleges: College[];
  invitations: Invitation[];
  subcommunities: Subcommunity[];
  posts: CommunityPost[];
  comments: PostComment[];
  resources: AcademicResource[];
  officialDocuments: OfficialDocument[];
  notices: NoticeItem[];
  deadlines: DeadlineItem[];
  reminders: PersonalReminder[];
  conversations: AIConversation[];
  reports: ReportItem[];
  adminLogs: AdminActivityLog[];
  users: UserProfile[];
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;

  // Auth
  loginWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginDemoUser: (role: 'student' | 'admin' | 'super_admin') => void;
  registerUser: (input: {
    name: string;
    email: string;
    password: string;
    loginType: 'college' | 'personal';
    collegeId: string;
    branch: string;
    academicYear: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  acceptGuidelines: () => void;

  // College Discovery & Creation & Invites
  findDuplicateCollege: (name: string, location: string) => College | undefined;
  createCollegeCommunity: (input: {
    name: string;
    city: string;
    location: string;
    logoUrl?: string;
    branches: string[];
    academicYears: string[];
  }) => { ok: boolean; college?: College; error?: string };
  joinCollege: (collegeId: string, inviteCode?: string) => void;
  getOrCreateCollegeInvite: (collegeId: string) => Invitation | null;

  // Community & Subcommunities
  joinSubcommunity: (subId: string) => void;
  createPost: (input: {
    subcommunityId: string;
    category: CommunityPost['category'];
    title: string;
    content: string;
    attachmentName?: string;
    attachmentUrl?: string;
  }) => void;
  togglePostLike: (postId: string) => void;
  togglePostBookmark: (postId: string) => void;
  addComment: (postId: string, content: string, parentId?: string) => void;
  deletePost: (postId: string) => void;
  blockUser: (targetUserId: string) => void;

  // Resources
  uploadResource: (input: Omit<AcademicResource, 'id' | 'collegeId' | 'uploadedBy' | 'uploadedByName' | 'isOfficial' | 'downloads' | 'bookmarkedBy' | 'createdAt'>) => void;
  toggleResourceBookmark: (resourceId: string) => void;
  downloadResource: (resourceId: string) => void;
  deleteResource: (resourceId: string) => void;

  // Deadlines & Reminders
  toggleDeadlineComplete: (deadlineId: string) => void;
  addPersonalReminder: (input: { title: string; dueDate: string; notes?: string }) => void;
  toggleReminderComplete: (reminderId: string) => void;
  deleteReminder: (reminderId: string) => void;

  // Conversations
  saveConversation: (conv: AIConversation) => void;
  deleteConversation: (convId: string) => void;

  // Moderation & Admin & Super Admin
  submitReport: (input: { targetType: 'post' | 'resource' | 'user'; targetId: string; targetTitle: string; reason: string }) => void;
  resolveReport: (reportId: string, status: 'resolved' | 'dismissed') => void;
  warnUser: (userId: string) => void;
  toggleSuspendUser: (userId: string) => void;
  updateUserRole: (userId: string, role: UserProfile['role']) => void;
  uploadOfficialDocument: (input: {
    title: string;
    department: string;
    category: OfficialDocument['category'];
    summary: string;
    fileName: string;
    extractedText?: string;
  }) => void;
  advanceDocumentStatus: (docId: string, status: OfficialDocument['status']) => void;
  createNotice: (input: Omit<NoticeItem, 'id' | 'collegeId' | 'publishedAt' | 'publishedBy'>) => void;
  createDeadline: (input: Omit<DeadlineItem, 'id' | 'collegeId' | 'completedBy'>) => void;
  updateCollegeBranchesAndYears: (collegeId: string, branches: string[], academicYears: string[]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif-1',
      title: 'New Exam Notice Published',
      body: 'End-Semester Practical & Viva Examination Schedule (Dec 2026) is now live.',
      time: '2h ago',
      read: false,
      link: '/notices',
    },
    {
      id: 'notif-2',
      title: 'Upcoming Assignment Deadline',
      body: 'DBMS Normalization & SQL Assignment #3 is due on Dec 16.',
      time: '5h ago',
      read: false,
      link: '/deadlines',
    },
    {
      id: 'notif-3',
      title: 'New Notes Shared in CSE – Second Year',
      body: 'Priya Nair uploaded DBMS Complete Unit 1-4 Handwritten Notes.',
      time: '1d ago',
      read: true,
      link: '/resources',
    },
  ]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Sync Firebase Auth if configured
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) return;
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && db) {
        const snap = await getDoc(doc(db, 'users', fbUser.uid));
        if (snap.exists()) {
          const profile = snap.data() as UserProfile;
          setState((prev) => ({
            ...prev,
            currentUserId: profile.uid,
            users: prev.users.some((u) => u.uid === profile.uid)
              ? prev.users.map((u) => (u.uid === profile.uid ? profile : u))
              : [...prev.users, profile],
          }));
        }
      }
    });
    return () => unsub();
  }, []);

  const user = useMemo(
    () => state.users.find((u) => u.uid === state.currentUserId) || null,
    [state.users, state.currentUserId]
  );

  const currentCollege = useMemo(
    () => (user ? state.colleges.find((c) => c.id === user.collegeId) || null : null),
    [state.colleges, user]
  );

  const toggleTheme = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const loginWithEmail = async (email: string, password: string) => {
    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, email, password);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Authentication failed.' };
      }
    }

    const found = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      return { ok: false, error: 'No account found with that email. Try Demo Login or Sign Up.' };
    }
    if (found.suspended) {
      return { ok: false, error: 'This account has been suspended by an administrator.' };
    }
    setState((prev) => ({ ...prev, currentUserId: found.uid }));
    return { ok: true };
  };

  const loginDemoUser = (role: 'student' | 'admin' | 'super_admin') => {
    const target = state.users.find((u) => u.role === role) || DEMO_USERS[0];
    setState((prev) => ({ ...prev, currentUserId: target.uid }));
  };

  const registerUser = async (input: {
    name: string;
    email: string;
    password: string;
    loginType: 'college' | 'personal';
    collegeId: string;
    branch: string;
    academicYear: string;
  }) => {
    const college = state.colleges.find((c) => c.id === input.collegeId) || state.colleges[0];
    let uid = `user-${Date.now()}`;

    if (isFirebaseConfigured && auth && db) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, input.email, input.password);
        uid = cred.user.uid;
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Registration failed.' };
      }
    } else if (state.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const newUser: UserProfile = {
      uid,
      name: input.name.trim(),
      email: input.email.trim(),
      loginType: input.loginType,
      role: 'student',
      collegeId: college?.id || '',
      collegeName: college?.name || 'Select College',
      branch: input.branch,
      academicYear: input.academicYear,
      guidelinesAccepted: false,
      blockedUserIds: [],
      warningsCount: 0,
      createdAt: new Date().toISOString(),
    };

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', uid), newUser);
      if (college) {
        await setDoc(doc(db, 'collegeMembers', `${college.id}_${uid}`), {
          collegeId: college.id,
          userId: uid,
          joinedAt: new Date().toISOString(),
        });
      }
    }

    setState((prev) => {
      const updatedColleges = college
        ? prev.colleges.map((c) => (c.id === college.id ? { ...c, memberCount: c.memberCount + 1 } : c))
        : prev.colleges;
      const updatedSubs = prev.subcommunities.map((s) => {
        if (s.collegeId !== college?.id) return s;
        const shouldJoin =
          !s.isPrivate || (s.branch === input.branch && s.academicYear === input.academicYear);
        return shouldJoin
          ? { ...s, memberIds: [...s.memberIds, uid], memberCount: s.memberCount + 1 }
          : s;
      });
      return {
        ...prev,
        currentUserId: uid,
        users: [...prev.users, newUser],
        colleges: updatedColleges,
        subcommunities: updatedSubs,
      };
    });

    return { ok: true };
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
    }
    setState((prev) => ({ ...prev, currentUserId: null }));
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    if (!user) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.uid === user.uid ? { ...u, ...updates } : u)),
    }));
    if (isFirebaseConfigured && db) {
      updateDoc(doc(db, 'users', user.uid), updates).catch(() => {});
    }
  };

  const acceptGuidelines = () => {
    if (!user) return;
    const now = new Date().toISOString();
    updateProfile({ guidelinesAccepted: true, guidelinesAcceptedAt: now });
  };

  const findDuplicateCollege = (name: string, location: string) => {
    const normName = normalizeInstitutionText(name);
    const normLoc = normalizeInstitutionText(location);
    return state.colleges.find(
      (c) =>
        c.normalizedName === normName &&
        (c.normalizedLocation === normLoc ||
          c.normalizedLocation.includes(normLoc) ||
          normLoc.includes(c.normalizedLocation))
    );
  };

  const createCollegeCommunity = (input: {
    name: string;
    city: string;
    location: string;
    logoUrl?: string;
    branches: string[];
    academicYears: string[];
  }) => {
    const duplicate = findDuplicateCollege(input.name, input.location);
    if (duplicate) {
      return {
        ok: false,
        error: `A community for "${duplicate.name}" in "${duplicate.location}" already exists. Please join the existing community instead.`,
      };
    }

    const id = `college-${normalizeInstitutionText(input.name).replace(/\s+/g, '-').slice(0, 24)}-${Date.now().toString(36)}`;
    const inviteCode = `${normalizeInstitutionText(input.name)
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 6)}-${Math.random().toString(36).slice(2, 6)}`;

    const newCollege: College = {
      id,
      name: input.name.trim(),
      normalizedName: normalizeInstitutionText(input.name),
      city: input.city.trim(),
      location: input.location.trim(),
      normalizedLocation: normalizeInstitutionText(input.location),
      logoUrl:
        input.logoUrl?.trim() ||
        `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(input.name)}&backgroundColor=6d28d9`,
      branches: input.branches,
      academicYears: input.academicYears,
      memberCount: 1,
      inviteCode,
      createdBy: user?.uid || 'anonymous',
      createdAt: new Date().toISOString(),
      verified: false,
    };

    const newInvite: Invitation = {
      code: inviteCode,
      collegeId: id,
      collegeName: newCollege.name,
      createdBy: user?.uid || 'anonymous',
      joinedCount: 0,
      createdAt: new Date().toISOString(),
    };

    const newSubs = buildDefaultSubcommunities(id, input.branches, input.academicYears);

    setState((prev) => ({
      ...prev,
      colleges: [newCollege, ...prev.colleges],
      invitations: [newInvite, ...prev.invitations],
      subcommunities: [...prev.subcommunities, ...newSubs],
      users: user
        ? prev.users.map((u) =>
            u.uid === user.uid
              ? {
                  ...u,
                  collegeId: newCollege.id,
                  collegeName: newCollege.name,
                  branch: input.branches[0] || u.branch,
                  academicYear: input.academicYears[0] || u.academicYear,
                }
              : u
          )
        : prev.users,
    }));

    return { ok: true, college: newCollege };
  };

  const joinCollege = (collegeId: string, inviteCode?: string) => {
    const college = state.colleges.find((c) => c.id === collegeId);
    if (!college) return;

    setState((prev) => ({
      ...prev,
      colleges: prev.colleges.map((c) =>
        c.id === collegeId ? { ...c, memberCount: c.memberCount + 1 } : c
      ),
      invitations: inviteCode
        ? prev.invitations.map((inv) =>
            inv.code === inviteCode ? { ...inv, joinedCount: inv.joinedCount + 1 } : inv
          )
        : prev.invitations,
      users: user
        ? prev.users.map((u) =>
            u.uid === user.uid
              ? {
                  ...u,
                  collegeId: college.id,
                  collegeName: college.name,
                  branch: college.branches.includes(u.branch) ? u.branch : college.branches[0] || 'CSE',
                  academicYear: college.academicYears.includes(u.academicYear)
                    ? u.academicYear
                    : college.academicYears[0] || 'First Year',
                }
              : u
          )
        : prev.users,
      subcommunities: user
        ? prev.subcommunities.map((s) =>
            s.collegeId === collegeId && !s.isPrivate && !s.memberIds.includes(user.uid)
              ? { ...s, memberIds: [...s.memberIds, user.uid], memberCount: s.memberCount + 1 }
              : s
          )
        : prev.subcommunities,
    }));
  };

  const getOrCreateCollegeInvite = (collegeId: string): Invitation | null => {
    const existing = state.invitations.find((inv) => inv.collegeId === collegeId);
    if (existing) return existing;
    const college = state.colleges.find((c) => c.id === collegeId);
    if (!college) return null;
    const created: Invitation = {
      code: college.inviteCode,
      collegeId: college.id,
      collegeName: college.name,
      createdBy: user?.uid || 'admin',
      joinedCount: 0,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, invitations: [...prev.invitations, created] }));
    return created;
  };

  const joinSubcommunity = (subId: string) => {
    if (!user) return;
    setState((prev) => ({
      ...prev,
      subcommunities: prev.subcommunities.map((s) => {
        if (s.id !== subId) return s;
        const already = s.memberIds.includes(user.uid);
        return already
          ? s
          : { ...s, memberIds: [...s.memberIds, user.uid], memberCount: s.memberCount + 1 };
      }),
    }));
  };

  const createPost = (input: {
    subcommunityId: string;
    category: CommunityPost['category'];
    title: string;
    content: string;
    attachmentName?: string;
    attachmentUrl?: string;
  }) => {
    if (!user) return;
    const newPost: CommunityPost = {
      id: `post-${Date.now()}`,
      collegeId: user.collegeId,
      subcommunityId: input.subcommunityId,
      authorId: user.uid,
      authorName: user.name,
      authorBranch: user.branch,
      authorYear: user.academicYear,
      category: input.category,
      title: input.title.trim(),
      content: input.content.trim(),
      attachmentName: input.attachmentName,
      attachmentUrl: input.attachmentUrl,
      likes: [],
      bookmarkedBy: [],
      commentCount: 0,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, posts: [newPost, ...prev.posts] }));
  };

  const togglePostLike = (postId: string) => {
    if (!user) return;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const liked = p.likes.includes(user.uid);
        return {
          ...p,
          likes: liked ? p.likes.filter((id) => id !== user.uid) : [...p.likes, user.uid],
        };
      }),
    }));
  };

  const togglePostBookmark = (postId: string) => {
    if (!user) return;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const saved = p.bookmarkedBy.includes(user.uid);
        return {
          ...p,
          bookmarkedBy: saved
            ? p.bookmarkedBy.filter((id) => id !== user.uid)
            : [...p.bookmarkedBy, user.uid],
        };
      }),
    }));
  };

  const addComment = (postId: string, content: string, parentId?: string) => {
    if (!user || !content.trim()) return;
    const newComment: PostComment = {
      id: `comment-${Date.now()}`,
      postId,
      collegeId: user.collegeId,
      authorId: user.uid,
      authorName: user.name,
      authorBranch: user.branch,
      authorYear: user.academicYear,
      content: content.trim(),
      parentId,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      comments: [...prev.comments, newComment],
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p
      ),
    }));
  };

  const deletePost = (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
      comments: prev.comments.filter((c) => c.postId !== postId),
    }));
  };

  const blockUser = (targetUserId: string) => {
    if (!user) return;
    updateProfile({
      blockedUserIds: Array.from(new Set([...user.blockedUserIds, targetUserId])),
    });
  };

  const uploadResource = (
    input: Omit<
      AcademicResource,
      'id' | 'collegeId' | 'uploadedBy' | 'uploadedByName' | 'isOfficial' | 'downloads' | 'bookmarkedBy' | 'createdAt'
    >
  ) => {
    if (!user) return;
    const newRes: AcademicResource = {
      ...input,
      id: `res-${Date.now()}`,
      collegeId: user.collegeId,
      uploadedBy: user.uid,
      uploadedByName: user.name,
      isOfficial: false,
      downloads: 0,
      bookmarkedBy: [],
      extractedText: `${input.title} ${input.subject} ${input.branch} ${input.academicYear} ${input.description}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, resources: [newRes, ...prev.resources] }));
  };

  const toggleResourceBookmark = (resourceId: string) => {
    if (!user) return;
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => {
        if (r.id !== resourceId) return r;
        const saved = r.bookmarkedBy.includes(user.uid);
        return {
          ...r,
          bookmarkedBy: saved
            ? r.bookmarkedBy.filter((id) => id !== user.uid)
            : [...r.bookmarkedBy, user.uid],
        };
      }),
    }));
  };

  const downloadResource = (resourceId: string) => {
    const res = state.resources.find((r) => r.id === resourceId);
    if (!res) return;
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) =>
        r.id === resourceId ? { ...r, downloads: r.downloads + 1 } : r
      ),
    }));

    if (res.fileUrl && !res.fileUrl.startsWith('#demo')) {
      window.open(res.fileUrl, '_blank', 'noopener,noreferrer');
    } else {
      // Generate a clean downloadable text/summary file in Demo Mode
      const content = `CampusVoice Resource Package\n============================\nTitle: ${res.title}\nSubject: ${res.subject}\nBranch: ${res.branch} (${res.academicYear}, ${res.semester})\nCategory: ${res.category}\nUploaded by: ${res.uploadedByName} (Community Resource)\n\nDescription:\n${res.description}\n\nExtracted Study Notes Preview:\n${res.extractedText || 'Full PDF available when connected to Firebase Storage.'}\n`;
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.fileName.replace(/\.pdf$/i, '.txt');
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const deleteResource = (resourceId: string) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== resourceId),
    }));
  };

  const toggleDeadlineComplete = (deadlineId: string) => {
    if (!user) return;
    setState((prev) => ({
      ...prev,
      deadlines: prev.deadlines.map((d) => {
        if (d.id !== deadlineId) return d;
        const done = d.completedBy.includes(user.uid);
        return {
          ...d,
          completedBy: done
            ? d.completedBy.filter((id) => id !== user.uid)
            : [...d.completedBy, user.uid],
        };
      }),
    }));
  };

  const addPersonalReminder = (input: { title: string; dueDate: string; notes?: string }) => {
    if (!user) return;
    const rem: PersonalReminder = {
      id: `rem-${Date.now()}`,
      userId: user.uid,
      collegeId: user.collegeId,
      title: input.title.trim(),
      dueDate: input.dueDate,
      notes: input.notes?.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, reminders: [rem, ...prev.reminders] }));
  };

  const toggleReminderComplete = (reminderId: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === reminderId ? { ...r, completed: !r.completed } : r
      ),
    }));
  };

  const deleteReminder = (reminderId: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== reminderId),
    }));
  };

  const saveConversation = (conv: AIConversation) => {
    setState((prev) => {
      const exists = prev.conversations.some((c) => c.id === conv.id);
      return {
        ...prev,
        conversations: exists
          ? prev.conversations.map((c) => (c.id === conv.id ? conv : c))
          : [conv, ...prev.conversations],
      };
    });
  };

  const deleteConversation = (convId: string) => {
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.filter((c) => c.id !== convId),
    }));
  };

  const addLog = (action: string, details: string, collegeId?: string): AdminActivityLog | null => {
    if (!user) return null;
    return {
      id: `log-${Date.now()}`,
      collegeId: collegeId || user.collegeId,
      actorId: user.uid,
      actorName: user.name,
      action,
      details,
      createdAt: new Date().toISOString(),
    };
  };

  const submitReport = (input: {
    targetType: 'post' | 'resource' | 'user';
    targetId: string;
    targetTitle: string;
    reason: string;
  }) => {
    if (!user) return;
    const rep: ReportItem = {
      id: `rep-${Date.now()}`,
      collegeId: user.collegeId,
      ...input,
      reportedBy: user.uid,
      reportedByName: user.name,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, reports: [rep, ...prev.reports] }));
  };

  const resolveReport = (reportId: string, status: 'resolved' | 'dismissed') => {
    const log = addLog('Moderation Action', `Marked report ${reportId} as ${status}`);
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const warnUser = (userId: string) => {
    const target = state.users.find((u) => u.uid === userId);
    const log = addLog('Issued Warning', `Issued community warning to ${target?.name || userId}`);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.uid === userId ? { ...u, warningsCount: u.warningsCount + 1 } : u
      ),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const toggleSuspendUser = (userId: string) => {
    const target = state.users.find((u) => u.uid === userId);
    const log = addLog(
      target?.suspended ? 'Unsuspended User' : 'Suspended User',
      `Updated suspension status for ${target?.name || userId}`
    );
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.uid === userId ? { ...u, suspended: !u.suspended } : u
      ),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const updateUserRole = (userId: string, role: UserProfile['role']) => {
    const target = state.users.find((u) => u.uid === userId);
    const log = addLog('Updated Role', `Changed role of ${target?.name || userId} to ${role}`);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.uid === userId ? { ...u, role } : u)),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const uploadOfficialDocument = (input: {
    title: string;
    department: string;
    category: OfficialDocument['category'];
    summary: string;
    fileName: string;
    extractedText?: string;
  }) => {
    if (!user) return;
    const newDoc: OfficialDocument = {
      id: `odoc-${Date.now()}`,
      collegeId: user.collegeId,
      title: input.title,
      department: input.department,
      category: input.category,
      summary: input.summary,
      fileName: input.fileName,
      fileUrl: '#demo-official-doc',
      status: 'uploaded',
      uploadedBy: user.uid,
      uploadedByName: user.name,
      extractedText: input.extractedText || `${input.title}. ${input.summary}`,
      createdAt: new Date().toISOString(),
    };
    const log = addLog('Uploaded Official Document', `Uploaded "${input.title}" (status: uploaded)`);
    setState((prev) => ({
      ...prev,
      officialDocuments: [newDoc, ...prev.officialDocuments],
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const advanceDocumentStatus = (docId: string, status: OfficialDocument['status']) => {
    const target = state.officialDocuments.find((d) => d.id === docId);
    const log = addLog(
      status === 'approved' ? 'Approved Official Document' : 'Reviewed Official Document',
      `Set "${target?.title || docId}" to ${status}`
    );
    setState((prev) => ({
      ...prev,
      officialDocuments: prev.officialDocuments.map((d) =>
        d.id === docId
          ? {
              ...d,
              status,
              approvedBy: status === 'approved' ? user?.uid : d.approvedBy,
              approvedAt: status === 'approved' ? new Date().toISOString() : d.approvedAt,
            }
          : d
      ),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const createNotice = (input: Omit<NoticeItem, 'id' | 'collegeId' | 'publishedAt' | 'publishedBy'>) => {
    if (!user) return;
    const notice: NoticeItem = {
      ...input,
      id: `notice-${Date.now()}`,
      collegeId: user.collegeId,
      publishedAt: new Date().toISOString().slice(0, 10),
      publishedBy: user.name,
    };
    const log = addLog('Published Notice', `Published notice "${input.title}"`);
    setState((prev) => ({
      ...prev,
      notices: [notice, ...prev.notices],
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const createDeadline = (input: Omit<DeadlineItem, 'id' | 'collegeId' | 'completedBy'>) => {
    if (!user) return;
    const dl: DeadlineItem = {
      ...input,
      id: `dl-${Date.now()}`,
      collegeId: user.collegeId,
      completedBy: [],
    };
    const log = addLog('Created Deadline', `Added deadline "${input.title}" due ${input.dueDate}`);
    setState((prev) => ({
      ...prev,
      deadlines: [dl, ...prev.deadlines],
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const updateCollegeBranchesAndYears = (
    collegeId: string,
    branches: string[],
    academicYears: string[]
  ) => {
    const log = addLog('Updated College Structure', `Updated branches & academic years`, collegeId);
    setState((prev) => ({
      ...prev,
      colleges: prev.colleges.map((c) =>
        c.id === collegeId ? { ...c, branches, academicYears } : c
      ),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const value: AppContextValue = {
    isFirebaseMode: isFirebaseConfigured,
    user,
    currentCollege,
    theme: state.theme,
    toggleTheme,
    colleges: state.colleges,
    invitations: state.invitations,
    subcommunities: state.subcommunities,
    posts: state.posts,
    comments: state.comments,
    resources: state.resources,
    officialDocuments: state.officialDocuments,
    notices: state.notices,
    deadlines: state.deadlines,
    reminders: state.reminders,
    conversations: state.conversations,
    reports: state.reports,
    adminLogs: state.adminLogs,
    users: state.users,
    notifications,
    markAllNotificationsRead,
    loginWithEmail,
    loginDemoUser,
    registerUser,
    logout,
    updateProfile,
    acceptGuidelines,
    findDuplicateCollege,
    createCollegeCommunity,
    joinCollege,
    getOrCreateCollegeInvite,
    joinSubcommunity,
    createPost,
    togglePostLike,
    togglePostBookmark,
    addComment,
    deletePost,
    blockUser,
    uploadResource,
    toggleResourceBookmark,
    downloadResource,
    deleteResource,
    toggleDeadlineComplete,
    addPersonalReminder,
    toggleReminderComplete,
    deleteReminder,
    saveConversation,
    deleteConversation,
    submitReport,
    resolveReport,
    warnUser,
    toggleSuspendUser,
    updateUserRole,
    uploadOfficialDocument,
    advanceDocumentStatus,
    createNotice,
    createDeadline,
    updateCollegeBranchesAndYears,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
