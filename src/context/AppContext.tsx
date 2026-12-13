import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '@/lib/firebase';
import {
  buildDefaultSubcommunities,
  DEMO_ADMIN_LOGS,
  DEMO_COLLEGES,
  DEMO_COMMENTS,
  DEMO_DEADLINES,
  DEMO_INVITATIONS,
  DEMO_NOTICES,
  DEMO_OFFICIAL_DOCS,
  DEMO_POSTS,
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
  PersonalNote,
  PersonalReminder,
  PostComment,
  ReportItem,
  Subcommunity,
  TimetableEntry,
  UserProfile,
} from '@/types';

const SHARED_STORAGE_KEY = 'campusvoice_shared_v1';
const THEME_STORAGE_KEY = 'campusvoice_theme_v1';

export function normalizeInstitutionText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mergeById<T extends { id: string }>(base: T[], remote: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of base) map.set(item.id, item);
  for (const item of remote) map.set(item.id, item);
  return Array.from(map.values());
}

interface SharedState {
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
  reports: ReportItem[];
  adminLogs: AdminActivityLog[];
}

interface PersonalState {
  reminders: PersonalReminder[];
  timetable: TimetableEntry[];
  personalNotes: PersonalNote[];
  conversations: AIConversation[];
}

function loadSharedState(): SharedState {
  try {
    const raw = localStorage.getItem(SHARED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SharedState>;
      return {
        users: parsed.users?.length ? parsed.users : DEMO_USERS,
        colleges: mergeById(DEMO_COLLEGES, parsed.colleges || []),
        invitations: parsed.invitations?.length ? parsed.invitations : DEMO_INVITATIONS,
        subcommunities: mergeById(DEMO_SUBCOMMUNITIES, parsed.subcommunities || []),
        posts: mergeById(DEMO_POSTS, parsed.posts || []),
        comments: mergeById(DEMO_COMMENTS, parsed.comments || []),
        resources: mergeById(DEMO_RESOURCES, parsed.resources || []),
        officialDocuments: mergeById(DEMO_OFFICIAL_DOCS, parsed.officialDocuments || []),
        notices: mergeById(DEMO_NOTICES, parsed.notices || []),
        deadlines: mergeById(DEMO_DEADLINES, parsed.deadlines || []),
        reports: parsed.reports || DEMO_REPORTS,
        adminLogs: parsed.adminLogs || DEMO_ADMIN_LOGS,
      };
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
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
    reports: DEMO_REPORTS,
    adminLogs: DEMO_ADMIN_LOGS,
  };
}

function loadPersonalState(uid: string): PersonalState {
  try {
    const raw = localStorage.getItem(`campusvoice_personal_${uid}`);
    if (raw) {
      return JSON.parse(raw) as PersonalState;
    }
  } catch {
    // ignore
  }
  return {
    reminders: [],
    timetable: [],
    personalNotes: [],
    conversations: [],
  };
}

function savePersonalStateLocal(uid: string, data: PersonalState) {
  try {
    localStorage.setItem(`campusvoice_personal_${uid}`, JSON.stringify(data));
  } catch {
    // ignore
  }
}

interface AppContextValue {
  isFirebaseMode: boolean;
  authLoading: boolean;
  user: UserProfile | null;
  currentCollege: College | null;
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Shared Platform Data
  colleges: College[];
  invitations: Invitation[];
  subcommunities: Subcommunity[];
  posts: CommunityPost[];
  comments: PostComment[];
  resources: AcademicResource[];
  officialDocuments: OfficialDocument[];
  notices: NoticeItem[];
  deadlines: DeadlineItem[];
  reports: ReportItem[];
  adminLogs: AdminActivityLog[];
  users: UserProfile[];

  // Personal User Data (strictly scoped to authenticated user)
  reminders: PersonalReminder[];
  timetable: TimetableEntry[];
  personalNotes: PersonalNote[];
  conversations: AIConversation[];
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;

  // Auth
  loginWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginDemoUser: (role: 'student' | 'admin' | 'super_admin') => void;
  registerUser: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  completeOnboarding: (input: {
    collegeId: string;
    collegeName: string;
    educationCategory: string;
    course: string;
    branch: string;
    academicYear: string;
  }) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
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
  uploadResource: (
    input: Omit<
      AcademicResource,
      | 'id'
      | 'collegeId'
      | 'uploadedBy'
      | 'uploadedByName'
      | 'isOfficial'
      | 'downloads'
      | 'bookmarkedBy'
      | 'createdAt'
    >
  ) => void;
  toggleResourceBookmark: (resourceId: string) => void;
  downloadResource: (resourceId: string) => void;
  deleteResource: (resourceId: string) => void;

  // Deadlines, Personal Reminders, Timetable & Notes
  toggleDeadlineComplete: (deadlineId: string) => void;
  addPersonalReminder: (input: {
    title: string;
    dueDate: string;
    category?: PersonalReminder['category'];
    subject?: string;
    notes?: string;
  }) => Promise<void>;
  updatePersonalReminder: (
    reminderId: string,
    updates: Partial<PersonalReminder>
  ) => Promise<void>;
  toggleReminderComplete: (reminderId: string) => Promise<void>;
  deleteReminder: (reminderId: string) => Promise<void>;

  addTimetableEntry: (input: Omit<TimetableEntry, 'id' | 'userId'>) => Promise<void>;
  deleteTimetableEntry: (entryId: string) => Promise<void>;

  addPersonalNote: (input: {
    title: string;
    subject?: string;
    content: string;
    isStudyPlan?: boolean;
  }) => Promise<void>;
  deletePersonalNote: (noteId: string) => Promise<void>;

  // Conversations
  saveConversation: (conv: AIConversation) => Promise<void>;
  deleteConversation: (convId: string) => Promise<void>;

  // Moderation & Admin & Super Admin
  submitReport: (input: {
    targetType: 'post' | 'resource' | 'user';
    targetId: string;
    targetTitle: string;
    reason: string;
  }) => void;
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
  updateCollegeBranchesAndYears: (
    collegeId: string,
    branches: string[],
    academicYears: string[]
  ) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [shared, setShared] = useState<SharedState>(loadSharedState);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [personal, setPersonal] = useState<PersonalState>({
    reminders: [],
    timetable: [],
    personalNotes: [],
    conversations: [],
  });
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem(THEME_STORAGE_KEY) as 'light' | 'dark') || 'light';
  });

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
  ]);

  // Persist shared state locally
  useEffect(() => {
    try {
      localStorage.setItem(SHARED_STORAGE_KEY, JSON.stringify(shared));
    } catch {
      // ignore quota errors
    }
  }, [shared]);

  // Persist personal state and profile per UID locally
  useEffect(() => {
    if (currentUser?.uid) {
      savePersonalStateLocal(currentUser.uid, personal);
      try {
        localStorage.setItem(`campusvoice_profile_${currentUser.uid}`, JSON.stringify(currentUser));
      } catch {
        // ignore quota errors
      }
    }
  }, [personal, currentUser]);

  // Apply theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  // Load shared Firestore collections and user's private Firestore subcollections
  const hydrateFromFirestore = async (uid: string) => {
    if (!db) return;
    try {
      const [
        collegesSnap,
        postsSnap,
        commentsSnap,
        resourcesSnap,
        noticesSnap,
        deadlinesSnap,
        officialSnap,
        remSnap,
        ttSnap,
        notesSnap,
        convSnap,
      ] = await Promise.all([
        getDocs(collection(db, 'colleges')).catch(() => null),
        getDocs(collection(db, 'posts')).catch(() => null),
        getDocs(collection(db, 'comments')).catch(() => null),
        getDocs(collection(db, 'resources')).catch(() => null),
        getDocs(collection(db, 'notices')).catch(() => null),
        getDocs(collection(db, 'deadlines')).catch(() => null),
        getDocs(collection(db, 'officialDocuments')).catch(() => null),
        getDocs(collection(db, 'users', uid, 'personalReminders')).catch(() => null),
        getDocs(collection(db, 'users', uid, 'timetable')).catch(() => null),
        getDocs(collection(db, 'users', uid, 'personalNotes')).catch(() => null),
        getDocs(collection(db, 'users', uid, 'conversations')).catch(() => null),
      ]);

      setShared((prev) => ({
        ...prev,
        colleges: collegesSnap
          ? mergeById(
              prev.colleges,
              collegesSnap.docs.map((d) => ({ id: d.id, ...d.data() } as College))
            )
          : prev.colleges,
        posts: postsSnap
          ? mergeById(
              prev.posts,
              postsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as CommunityPost))
            )
          : prev.posts,
        comments: commentsSnap
          ? mergeById(
              prev.comments,
              commentsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as PostComment))
            )
          : prev.comments,
        resources: resourcesSnap
          ? mergeById(
              prev.resources,
              resourcesSnap.docs.map((d) => ({ id: d.id, ...d.data() } as AcademicResource))
            )
          : prev.resources,
        notices: noticesSnap
          ? mergeById(
              prev.notices,
              noticesSnap.docs.map((d) => ({ id: d.id, ...d.data() } as NoticeItem))
            )
          : prev.notices,
        deadlines: deadlinesSnap
          ? mergeById(
              prev.deadlines,
              deadlinesSnap.docs.map((d) => ({ id: d.id, ...d.data() } as DeadlineItem))
            )
          : prev.deadlines,
        officialDocuments: officialSnap
          ? mergeById(
              prev.officialDocuments,
              officialSnap.docs.map((d) => ({ id: d.id, ...d.data() } as OfficialDocument))
            )
          : prev.officialDocuments,
      }));

      const localPersonal = loadPersonalState(uid);
      const remoteReminders = remSnap
        ? remSnap.docs.map((d) => ({ id: d.id, ...d.data() } as PersonalReminder))
        : [];
      const remoteTimetable = ttSnap
        ? ttSnap.docs.map((d) => ({ id: d.id, ...d.data() } as TimetableEntry))
        : [];
      const remoteNotes = notesSnap
        ? notesSnap.docs.map((d) => ({ id: d.id, ...d.data() } as PersonalNote))
        : [];
      const remoteConvs = convSnap
        ? convSnap.docs.map((d) => ({ id: d.id, ...d.data() } as AIConversation))
        : [];

      setPersonal({
        reminders: remoteReminders.length ? remoteReminders : localPersonal.reminders,
        timetable: remoteTimetable.length ? remoteTimetable : localPersonal.timetable,
        personalNotes: remoteNotes.length ? remoteNotes : localPersonal.personalNotes,
        conversations: remoteConvs.length ? remoteConvs : localPersonal.conversations,
      });
    } catch (err) {
      console.warn('Firestore hydration partial fallback:', err);
    }
  };

  // Real Firebase Authentication Listener
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setPersonal({ reminders: [], timetable: [], personalNotes: [], conversations: [] });
        setAuthLoading(false);
        return;
      }

      let cachedProfile: UserProfile | null = null;
      try {
        const rawCached = localStorage.getItem(`campusvoice_profile_${fbUser.uid}`);
        if (rawCached) {
          cachedProfile = JSON.parse(rawCached) as UserProfile;
        }
      } catch {
        cachedProfile = null;
      }

      const fallbackProfile: UserProfile = cachedProfile || {
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
        email: fbUser.email || '',
        loginType: 'personal',
        role: 'student',
        collegeId: '',
        collegeName: '',
        branch: '',
        academicYear: '',
        onboardingCompleted: false,
        guidelinesAccepted: false,
        blockedUserIds: [],
        warningsCount: 0,
        createdAt: new Date().toISOString(),
      };

      let profile: UserProfile | null = null;
      try {
        if (db) {
          const snap = await getDoc(doc(db, 'users', fbUser.uid));
          if (snap.exists()) {
            profile = snap.data() as UserProfile;
          } else {
            profile = fallbackProfile;
            await setDoc(doc(db, 'users', fbUser.uid), profile).catch((writeErr) => {
              console.warn('Could not persist initial profile to Firestore:', writeErr);
            });
          }
        }
      } catch (err) {
        console.warn('Firestore profile load failed, keeping authenticated session:', err);
      }

      const resolvedProfile = profile || fallbackProfile;
      setCurrentUser(resolvedProfile);
      setPersonal(loadPersonalState(fbUser.uid));
      setAuthLoading(false);

      // Hydrate shared & personal collections in the background without blocking navigation
      hydrateFromFirestore(fbUser.uid).catch((err) => {
        console.warn('Background Firestore hydration warning:', err);
      });
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentCollege = useMemo(
    () => (currentUser ? shared.colleges.find((c) => c.id === currentUser.collegeId) || null : null),
    [shared.colleges, currentUser]
  );

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const formatFirebaseAuthError = (err: unknown, fallback: string) => {
    const msg = err instanceof Error ? err.message : fallback;
    if (msg.includes('auth/configuration-not-found')) {
      return 'Firebase Email/Password authentication is not enabled yet. In Firebase Console (campusvc-37a13) → Authentication → Sign-in method, enable Email/Password.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
      return 'Invalid email or password.';
    }
    return msg;
  };

  const loginWithEmail = async (email: string, password: string) => {
    if (isFirebaseConfigured && auth) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const fbUser = cred.user;

        let cachedProfile: UserProfile | null = null;
        try {
          const rawCached = localStorage.getItem(`campusvoice_profile_${fbUser.uid}`);
          if (rawCached) cachedProfile = JSON.parse(rawCached) as UserProfile;
        } catch {
          cachedProfile = null;
        }

        let profile: UserProfile | null = null;
        if (db) {
          try {
            const snap = await getDoc(doc(db, 'users', fbUser.uid));
            if (snap.exists()) {
              profile = snap.data() as UserProfile;
            }
          } catch (err) {
            console.warn('Firestore profile fetch after login failed, using fallback:', err);
          }
        }

        const resolvedProfile: UserProfile = profile || cachedProfile || {
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
          email: fbUser.email || '',
          loginType: 'personal',
          role: 'student',
          collegeId: '',
          collegeName: '',
          branch: '',
          academicYear: '',
          onboardingCompleted: false,
          guidelinesAccepted: false,
          blockedUserIds: [],
          warningsCount: 0,
          createdAt: new Date().toISOString(),
        };

        setCurrentUser(resolvedProfile);
        setPersonal(loadPersonalState(fbUser.uid));
        setAuthLoading(false);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatFirebaseAuthError(err, 'Authentication failed.') };
      }
    }

    const found = shared.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      return { ok: false, error: 'No account found with that email.' };
    }
    setCurrentUser(found);
    setPersonal(loadPersonalState(found.uid));
    return { ok: true };
  };

  const loginDemoUser = (role: 'student' | 'admin' | 'super_admin') => {
    if (isFirebaseConfigured) return; // Disabled when real Firebase Auth is active
    const target = shared.users.find((u) => u.role === role) || DEMO_USERS[0];
    setCurrentUser({ ...target, onboardingCompleted: true });
    setPersonal(loadPersonalState(target.uid));
  };

  const registerUser = async (input: {
    name: string;
    email: string;
    password: string;
  }) => {
    let uid = `user-${Date.now()}`;

    if (isFirebaseConfigured && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
        uid = cred.user.uid;
        await firebaseUpdateProfile(cred.user, { displayName: input.name.trim() });
      } catch (err) {
        return { ok: false, error: formatFirebaseAuthError(err, 'Registration failed.') };
      }
    } else if (shared.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const newUser: UserProfile = {
      uid,
      name: input.name.trim(),
      email: input.email.trim(),
      loginType: 'personal',
      role: 'student',
      collegeId: '',
      collegeName: '',
      branch: '',
      academicYear: '',
      onboardingCompleted: false,
      guidelinesAccepted: false,
      blockedUserIds: [],
      warningsCount: 0,
      createdAt: new Date().toISOString(),
    };

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', uid), newUser).catch((err) => {
        console.warn('Could not write user profile to Firestore during registration:', err);
      });
    }

    setCurrentUser(newUser);
    setPersonal({ reminders: [], timetable: [], personalNotes: [], conversations: [] });
    setShared((prev) => ({
      ...prev,
      users: [...prev.users.filter((u) => u.uid !== uid), newUser],
    }));

    return { ok: true };
  };

  const completeOnboarding = async (input: {
    collegeId: string;
    collegeName: string;
    educationCategory: string;
    course: string;
    branch: string;
    academicYear: string;
  }) => {
    if (!currentUser) return;
    const updated: UserProfile = {
      ...currentUser,
      collegeId: input.collegeId,
      collegeName: input.collegeName,
      educationCategory: input.educationCategory,
      course: input.course,
      branch: input.branch,
      academicYear: input.academicYear,
      onboardingCompleted: true,
    };

    // Immediately persist in state & localStorage so navigation never stalls
    setCurrentUser(updated);
    try {
      localStorage.setItem(`campusvoice_profile_${currentUser.uid}`, JSON.stringify(updated));
    } catch {
      // ignore quota errors
    }
    setShared((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.uid === currentUser.uid ? updated : u)),
    }));

    if (isFirebaseConfigured && db) {
      // Use setDoc with merge:true so it succeeds even if users/{uid} doc didn't exist yet
      Promise.race([
        setDoc(doc(db, 'users', currentUser.uid), updated, { merge: true }),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]).catch((err) => {
        console.warn('Firestore onboarding save warning:', err);
      });

      if (input.collegeId && input.collegeId !== 'custom-college') {
        setDoc(doc(db, 'collegeMembers', `${input.collegeId}_${currentUser.uid}`), {
          collegeId: input.collegeId,
          userId: currentUser.uid,
          joinedAt: new Date().toISOString(),
        }).catch(() => {});
      }
    }
  };

  const sendPasswordReset = async (email: string) => {
    if (!email.trim()) return { ok: false, error: 'Please enter your email address.' };
    if (isFirebaseConfigured && auth) {
      try {
        await sendPasswordResetEmail(auth, email.trim());
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Could not send reset email.' };
      }
    }
    return { ok: true };
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
    }
    setCurrentUser(null);
    setPersonal({ reminders: [], timetable: [], personalNotes: [], conversations: [] });
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...updates };
    setCurrentUser(updated);
    try {
      localStorage.setItem(`campusvoice_profile_${currentUser.uid}`, JSON.stringify(updated));
    } catch {
      // ignore quota errors
    }
    setShared((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.uid === currentUser.uid ? updated : u)),
    }));
    if (isFirebaseConfigured && db) {
      await Promise.race([
        setDoc(doc(db, 'users', currentUser.uid), updated, { merge: true }),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]).catch((err) => {
        console.warn('Firestore profile update warning:', err);
      });
    }
  };

  const acceptGuidelines = () => {
    if (!currentUser) return;
    updateProfile({ guidelinesAccepted: true, guidelinesAcceptedAt: new Date().toISOString() });
  };

  const findDuplicateCollege = (name: string, location: string) => {
    const normName = normalizeInstitutionText(name);
    const normLoc = normalizeInstitutionText(location);
    return shared.colleges.find(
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
      createdBy: currentUser?.uid || 'anonymous',
      createdAt: new Date().toISOString(),
      verified: false,
    };

    const newInvite: Invitation = {
      code: inviteCode,
      collegeId: id,
      collegeName: newCollege.name,
      createdBy: currentUser?.uid || 'anonymous',
      joinedCount: 0,
      createdAt: new Date().toISOString(),
    };

    const newSubs = buildDefaultSubcommunities(id, input.branches, input.academicYears);

    if (isFirebaseConfigured && db) {
      setDoc(doc(db, 'colleges', id), newCollege).catch(() => {});
    }

    setShared((prev) => ({
      ...prev,
      colleges: [newCollege, ...prev.colleges],
      invitations: [newInvite, ...prev.invitations],
      subcommunities: [...prev.subcommunities, ...newSubs],
    }));

    if (currentUser) {
      updateProfile({
        collegeId: newCollege.id,
        collegeName: newCollege.name,
        branch: input.branches[0] || currentUser.branch,
        academicYear: input.academicYears[0] || currentUser.academicYear,
      });
    }

    return { ok: true, college: newCollege };
  };

  const joinCollege = (collegeId: string, inviteCode?: string) => {
    const college = shared.colleges.find((c) => c.id === collegeId);
    if (!college) return;

    setShared((prev) => ({
      ...prev,
      colleges: prev.colleges.map((c) =>
        c.id === collegeId ? { ...c, memberCount: c.memberCount + 1 } : c
      ),
      invitations: inviteCode
        ? prev.invitations.map((inv) =>
            inv.code === inviteCode ? { ...inv, joinedCount: inv.joinedCount + 1 } : inv
          )
        : prev.invitations,
    }));

    if (currentUser) {
      updateProfile({
        collegeId: college.id,
        collegeName: college.name,
        branch: college.branches.includes(currentUser.branch)
          ? currentUser.branch
          : college.branches[0] || 'CSE',
        academicYear: college.academicYears.includes(currentUser.academicYear)
          ? currentUser.academicYear
          : college.academicYears[0] || 'First Year',
      });
    }
  };

  const getOrCreateCollegeInvite = (collegeId: string): Invitation | null => {
    const existing = shared.invitations.find((inv) => inv.collegeId === collegeId);
    if (existing) return existing;
    const college = shared.colleges.find((c) => c.id === collegeId);
    if (!college) return null;
    const created: Invitation = {
      code: college.inviteCode,
      collegeId: college.id,
      collegeName: college.name,
      createdBy: currentUser?.uid || 'admin',
      joinedCount: 0,
      createdAt: new Date().toISOString(),
    };
    setShared((prev) => ({ ...prev, invitations: [...prev.invitations, created] }));
    return created;
  };

  const joinSubcommunity = (subId: string) => {
    if (!currentUser) return;
    setShared((prev) => ({
      ...prev,
      subcommunities: prev.subcommunities.map((s) => {
        if (s.id !== subId) return s;
        return s.memberIds.includes(currentUser.uid)
          ? s
          : { ...s, memberIds: [...s.memberIds, currentUser.uid], memberCount: s.memberCount + 1 };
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
    if (!currentUser) return;
    const newPost: CommunityPost = {
      id: `post-${Date.now()}`,
      collegeId: currentUser.collegeId,
      subcommunityId: input.subcommunityId,
      authorId: currentUser.uid,
      authorName: currentUser.name,
      authorBranch: currentUser.branch,
      authorYear: currentUser.academicYear,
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
    if (isFirebaseConfigured && db) {
      setDoc(doc(db, 'posts', newPost.id), newPost).catch(() => {});
    }
    setShared((prev) => ({ ...prev, posts: [newPost, ...prev.posts] }));
  };

  const togglePostLike = (postId: string) => {
    if (!currentUser) return;
    setShared((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const liked = p.likes.includes(currentUser.uid);
        const likes = liked
          ? p.likes.filter((id) => id !== currentUser.uid)
          : [...p.likes, currentUser.uid];
        if (isFirebaseConfigured && db) {
          updateDoc(doc(db, 'posts', postId), { likes }).catch(() => {});
        }
        return { ...p, likes };
      }),
    }));
  };

  const togglePostBookmark = (postId: string) => {
    if (!currentUser) return;
    setShared((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const saved = p.bookmarkedBy.includes(currentUser.uid);
        const bookmarkedBy = saved
          ? p.bookmarkedBy.filter((id) => id !== currentUser.uid)
          : [...p.bookmarkedBy, currentUser.uid];
        if (isFirebaseConfigured && db) {
          updateDoc(doc(db, 'posts', postId), { bookmarkedBy }).catch(() => {});
        }
        return { ...p, bookmarkedBy };
      }),
    }));
  };

  const addComment = (postId: string, content: string, parentId?: string) => {
    if (!currentUser || !content.trim()) return;
    const newComment: PostComment = {
      id: `comment-${Date.now()}`,
      postId,
      collegeId: currentUser.collegeId,
      authorId: currentUser.uid,
      authorName: currentUser.name,
      authorBranch: currentUser.branch,
      authorYear: currentUser.academicYear,
      content: content.trim(),
      parentId,
      createdAt: new Date().toISOString(),
    };
    if (isFirebaseConfigured && db) {
      setDoc(doc(db, 'comments', newComment.id), newComment).catch(() => {});
    }
    setShared((prev) => ({
      ...prev,
      comments: [...prev.comments, newComment],
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p
      ),
    }));
  };

  const deletePost = (postId: string) => {
    if (isFirebaseConfigured && db) {
      deleteDoc(doc(db, 'posts', postId)).catch(() => {});
    }
    setShared((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
      comments: prev.comments.filter((c) => c.postId !== postId),
    }));
  };

  const blockUser = (targetUserId: string) => {
    if (!currentUser) return;
    updateProfile({
      blockedUserIds: Array.from(new Set([...currentUser.blockedUserIds, targetUserId])),
    });
  };

  const uploadResource = (
    input: Omit<
      AcademicResource,
      | 'id'
      | 'collegeId'
      | 'uploadedBy'
      | 'uploadedByName'
      | 'isOfficial'
      | 'downloads'
      | 'bookmarkedBy'
      | 'createdAt'
    >
  ) => {
    if (!currentUser) return;
    const newRes: AcademicResource = {
      ...input,
      id: `res-${Date.now()}`,
      collegeId: currentUser.collegeId,
      uploadedBy: currentUser.uid,
      uploadedByName: currentUser.name,
      isOfficial: false,
      downloads: 0,
      bookmarkedBy: [],
      extractedText: `${input.title} ${input.subject} ${input.branch} ${input.academicYear} ${input.description}`,
      createdAt: new Date().toISOString(),
    };
    if (isFirebaseConfigured && db) {
      setDoc(doc(db, 'resources', newRes.id), newRes).catch(() => {});
    }
    setShared((prev) => ({ ...prev, resources: [newRes, ...prev.resources] }));
  };

  const toggleResourceBookmark = (resourceId: string) => {
    if (!currentUser) return;
    setShared((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => {
        if (r.id !== resourceId) return r;
        const saved = r.bookmarkedBy.includes(currentUser.uid);
        const bookmarkedBy = saved
          ? r.bookmarkedBy.filter((id) => id !== currentUser.uid)
          : [...r.bookmarkedBy, currentUser.uid];
        if (isFirebaseConfigured && db) {
          updateDoc(doc(db, 'resources', resourceId), { bookmarkedBy }).catch(() => {});
        }
        return { ...r, bookmarkedBy };
      }),
    }));
  };

  const downloadResource = (resourceId: string) => {
    const res = shared.resources.find((r) => r.id === resourceId);
    if (!res) return;
    setShared((prev) => ({
      ...prev,
      resources: prev.resources.map((r) =>
        r.id === resourceId ? { ...r, downloads: r.downloads + 1 } : r
      ),
    }));

    if (res.fileUrl && !res.fileUrl.startsWith('#demo')) {
      window.open(res.fileUrl, '_blank', 'noopener,noreferrer');
    } else {
      const content = `CampusVoice Resource Package\n============================\nTitle: ${res.title}\nSubject: ${res.subject}\nBranch: ${res.branch} (${res.academicYear}, ${res.semester})\nCategory: ${res.category}\nUploaded by: ${res.uploadedByName} (Community Resource)\n\nDescription:\n${res.description}\n`;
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
    if (isFirebaseConfigured && db) {
      deleteDoc(doc(db, 'resources', resourceId)).catch(() => {});
    }
    setShared((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== resourceId),
    }));
  };

  const toggleDeadlineComplete = (deadlineId: string) => {
    if (!currentUser) return;
    setShared((prev) => ({
      ...prev,
      deadlines: prev.deadlines.map((d) => {
        if (d.id !== deadlineId) return d;
        const done = d.completedBy.includes(currentUser.uid);
        return {
          ...d,
          completedBy: done
            ? d.completedBy.filter((id) => id !== currentUser.uid)
            : [...d.completedBy, currentUser.uid],
        };
      }),
    }));
  };

  // Personal Reminders / Assignments / Exams / Study Tasks (scoped to UID)
  const addPersonalReminder = async (input: {
    title: string;
    dueDate: string;
    category?: PersonalReminder['category'];
    subject?: string;
    notes?: string;
  }) => {
    if (!currentUser) return;
    const rem: PersonalReminder = {
      id: `rem-${Date.now()}`,
      userId: currentUser.uid,
      collegeId: currentUser.collegeId,
      title: input.title.trim(),
      category: input.category || 'assignment',
      subject: input.subject?.trim(),
      dueDate: input.dueDate,
      notes: input.notes?.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setPersonal((prev) => ({ ...prev, reminders: [rem, ...prev.reminders] }));
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', currentUser.uid, 'personalReminders', rem.id), rem).catch(
        () => {}
      );
    }
  };

  const updatePersonalReminder = async (
    reminderId: string,
    updates: Partial<PersonalReminder>
  ) => {
    if (!currentUser) return;
    const patched = { ...updates, updatedAt: new Date().toISOString() };
    setPersonal((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === reminderId ? { ...r, ...patched } : r)),
    }));
    if (isFirebaseConfigured && db) {
      await updateDoc(
        doc(db, 'users', currentUser.uid, 'personalReminders', reminderId),
        patched
      ).catch(() => {});
    }
  };

  const toggleReminderComplete = async (reminderId: string) => {
    const existing = personal.reminders.find((r) => r.id === reminderId);
    if (!existing) return;
    await updatePersonalReminder(reminderId, { completed: !existing.completed });
  };

  const deleteReminder = async (reminderId: string) => {
    if (!currentUser) return;
    setPersonal((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== reminderId),
    }));
    if (isFirebaseConfigured && db) {
      await deleteDoc(
        doc(db, 'users', currentUser.uid, 'personalReminders', reminderId)
      ).catch(() => {});
    }
  };

  // Personal Timetable
  const addTimetableEntry = async (input: Omit<TimetableEntry, 'id' | 'userId'>) => {
    if (!currentUser) return;
    const entry: TimetableEntry = {
      ...input,
      id: `tt-${Date.now()}`,
      userId: currentUser.uid,
    };
    setPersonal((prev) => ({ ...prev, timetable: [...prev.timetable, entry] }));
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', currentUser.uid, 'timetable', entry.id), entry).catch(
        () => {}
      );
    }
  };

  const deleteTimetableEntry = async (entryId: string) => {
    if (!currentUser) return;
    setPersonal((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((t) => t.id !== entryId),
    }));
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'users', currentUser.uid, 'timetable', entryId)).catch(() => {});
    }
  };

  // Personal Notes & Study Plans
  const addPersonalNote = async (input: {
    title: string;
    subject?: string;
    content: string;
    isStudyPlan?: boolean;
  }) => {
    if (!currentUser) return;
    const now = new Date().toISOString();
    const note: PersonalNote = {
      id: `note-${Date.now()}`,
      userId: currentUser.uid,
      title: input.title.trim(),
      subject: input.subject?.trim(),
      content: input.content.trim(),
      isStudyPlan: Boolean(input.isStudyPlan),
      createdAt: now,
      updatedAt: now,
    };
    setPersonal((prev) => ({ ...prev, personalNotes: [note, ...prev.personalNotes] }));
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', currentUser.uid, 'personalNotes', note.id), note).catch(
        () => {}
      );
    }
  };

  const deletePersonalNote = async (noteId: string) => {
    if (!currentUser) return;
    setPersonal((prev) => ({
      ...prev,
      personalNotes: prev.personalNotes.filter((n) => n.id !== noteId),
    }));
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'users', currentUser.uid, 'personalNotes', noteId)).catch(() => {});
    }
  };

  // Conversations (scoped to UID)
  const saveConversation = async (conv: AIConversation) => {
    if (!currentUser) return;
    setPersonal((prev) => {
      const exists = prev.conversations.some((c) => c.id === conv.id);
      return {
        ...prev,
        conversations: exists
          ? prev.conversations.map((c) => (c.id === conv.id ? conv : c))
          : [conv, ...prev.conversations],
      };
    });
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', currentUser.uid, 'conversations', conv.id), conv).catch(
        () => {}
      );
    }
  };

  const deleteConversation = async (convId: string) => {
    if (!currentUser) return;
    setPersonal((prev) => ({
      ...prev,
      conversations: prev.conversations.filter((c) => c.id !== convId),
    }));
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'users', currentUser.uid, 'conversations', convId)).catch(() => {});
    }
  };

  const addLog = (action: string, details: string, collegeId?: string): AdminActivityLog | null => {
    if (!currentUser) return null;
    return {
      id: `log-${Date.now()}`,
      collegeId: collegeId || currentUser.collegeId,
      actorId: currentUser.uid,
      actorName: currentUser.name,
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
    if (!currentUser) return;
    const rep: ReportItem = {
      id: `rep-${Date.now()}`,
      collegeId: currentUser.collegeId,
      ...input,
      reportedBy: currentUser.uid,
      reportedByName: currentUser.name,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setShared((prev) => ({ ...prev, reports: [rep, ...prev.reports] }));
  };

  const resolveReport = (reportId: string, status: 'resolved' | 'dismissed') => {
    const log = addLog('Moderation Action', `Marked report ${reportId} as ${status}`);
    setShared((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const warnUser = (userId: string) => {
    const target = shared.users.find((u) => u.uid === userId);
    const log = addLog('Issued Warning', `Issued community warning to ${target?.name || userId}`);
    setShared((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.uid === userId ? { ...u, warningsCount: u.warningsCount + 1 } : u
      ),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const toggleSuspendUser = (userId: string) => {
    const target = shared.users.find((u) => u.uid === userId);
    const log = addLog(
      target?.suspended ? 'Unsuspended User' : 'Suspended User',
      `Updated suspension status for ${target?.name || userId}`
    );
    setShared((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.uid === userId ? { ...u, suspended: !u.suspended } : u
      ),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const updateUserRole = (userId: string, role: UserProfile['role']) => {
    const target = shared.users.find((u) => u.uid === userId);
    const log = addLog('Updated Role', `Changed role of ${target?.name || userId} to ${role}`);
    setShared((prev) => ({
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
    if (!currentUser) return;
    const newDoc: OfficialDocument = {
      id: `odoc-${Date.now()}`,
      collegeId: currentUser.collegeId,
      title: input.title,
      department: input.department,
      category: input.category,
      summary: input.summary,
      fileName: input.fileName,
      fileUrl: '#demo-official-doc',
      status: 'uploaded',
      uploadedBy: currentUser.uid,
      uploadedByName: currentUser.name,
      extractedText: input.extractedText || `${input.title}. ${input.summary}`,
      createdAt: new Date().toISOString(),
    };
    const log = addLog('Uploaded Official Document', `Uploaded "${input.title}" (status: uploaded)`);
    setShared((prev) => ({
      ...prev,
      officialDocuments: [newDoc, ...prev.officialDocuments],
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const advanceDocumentStatus = (docId: string, status: OfficialDocument['status']) => {
    const target = shared.officialDocuments.find((d) => d.id === docId);
    const log = addLog(
      status === 'approved' ? 'Approved Official Document' : 'Reviewed Official Document',
      `Set "${target?.title || docId}" to ${status}`
    );
    setShared((prev) => ({
      ...prev,
      officialDocuments: prev.officialDocuments.map((d) =>
        d.id === docId
          ? {
              ...d,
              status,
              approvedBy: status === 'approved' ? currentUser?.uid : d.approvedBy,
              approvedAt: status === 'approved' ? new Date().toISOString() : d.approvedAt,
            }
          : d
      ),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const createNotice = (
    input: Omit<NoticeItem, 'id' | 'collegeId' | 'publishedAt' | 'publishedBy'>
  ) => {
    if (!currentUser) return;
    const notice: NoticeItem = {
      ...input,
      id: `notice-${Date.now()}`,
      collegeId: currentUser.collegeId,
      publishedAt: new Date().toISOString().slice(0, 10),
      publishedBy: currentUser.name,
    };
    if (isFirebaseConfigured && db) {
      setDoc(doc(db, 'notices', notice.id), notice).catch(() => {});
    }
    const log = addLog('Published Notice', `Published notice "${input.title}"`);
    setShared((prev) => ({
      ...prev,
      notices: [notice, ...prev.notices],
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const createDeadline = (input: Omit<DeadlineItem, 'id' | 'collegeId' | 'completedBy'>) => {
    if (!currentUser) return;
    const dl: DeadlineItem = {
      ...input,
      id: `dl-${Date.now()}`,
      collegeId: currentUser.collegeId,
      completedBy: [],
    };
    if (isFirebaseConfigured && db) {
      setDoc(doc(db, 'deadlines', dl.id), dl).catch(() => {});
    }
    const log = addLog('Created Deadline', `Added deadline "${input.title}" due ${input.dueDate}`);
    setShared((prev) => ({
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
    setShared((prev) => ({
      ...prev,
      colleges: prev.colleges.map((c) =>
        c.id === collegeId ? { ...c, branches, academicYears } : c
      ),
      adminLogs: log ? [log, ...prev.adminLogs] : prev.adminLogs,
    }));
  };

  const value: AppContextValue = {
    isFirebaseMode: isFirebaseConfigured,
    authLoading,
    user: currentUser,
    currentCollege,
    theme,
    toggleTheme,
    colleges: shared.colleges,
    invitations: shared.invitations,
    subcommunities: shared.subcommunities,
    posts: shared.posts,
    comments: shared.comments,
    resources: shared.resources,
    officialDocuments: shared.officialDocuments,
    notices: shared.notices,
    deadlines: shared.deadlines,
    reports: shared.reports,
    adminLogs: shared.adminLogs,
    users: shared.users,
    reminders: personal.reminders,
    timetable: personal.timetable,
    personalNotes: personal.personalNotes,
    conversations: personal.conversations,
    notifications,
    markAllNotificationsRead,
    loginWithEmail,
    loginDemoUser,
    registerUser,
    completeOnboarding,
    sendPasswordReset,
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
    updatePersonalReminder,
    toggleReminderComplete,
    deleteReminder,
    addTimetableEntry,
    deleteTimetableEntry,
    addPersonalNote,
    deletePersonalNote,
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
