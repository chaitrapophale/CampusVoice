import { httpsCallable } from 'firebase/functions';
import { auth, functions, isFirebaseConfigured } from '@/lib/firebase';
import type {
  AcademicResource,
  AISourceCitation,
  CommunityPost,
  DeadlineItem,
  NoticeItem,
  NotificationItem,
  OfficialDocument,
  PersonalNote,
  PersonalReminder,
  TimetableEntry,
  UserProfile,
} from '@/types';

export interface AskAIParams {
  collegeId: string;
  query: string;
  language: 'en' | 'hi';
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
  userProfile: UserProfile | null;
  personalData: {
    reminders: PersonalReminder[];
    timetable: TimetableEntry[];
    notes: PersonalNote[];
    notifications: NotificationItem[];
  };
  localData: {
    officialDocuments: OfficialDocument[];
    notices: NoticeItem[];
    deadlines: DeadlineItem[];
    resources: AcademicResource[];
    posts: CommunityPost[];
  };
}

export interface AskAIResponse {
  answer: string;
  sources: AISourceCitation[];
  mode: 'firebase-gemini' | 'gemini-server' | 'local-rag';
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9\u0900-\u097f]+/)
    .filter((t) => t.length > 1);
}

function scoreMatch(queryTokens: string[], targetText: string): number {
  if (!queryTokens.length) return 0;
  const lower = targetText.toLowerCase();
  let score = 0;
  for (const token of queryTokens) {
    if (lower.includes(token)) {
      score += 1;
    }
  }
  return score / queryTokens.length;
}

function collectRelevantCitations(params: AskAIParams): AISourceCitation[] {
  const qTokens = tokenize(params.query);
  const qLower = params.query.toLowerCase();
  const approvedDocs = params.localData.officialDocuments.filter(
    (d) => d.collegeId === params.collegeId && d.status === 'approved'
  );
  const notices = params.localData.notices.filter((n) => n.collegeId === params.collegeId);
  const deadlines = params.localData.deadlines.filter((d) => d.collegeId === params.collegeId);
  const resources = params.localData.resources.filter((r) => r.collegeId === params.collegeId);

  const scored: Array<{ score: number; citation: AISourceCitation }> = [];

  for (const doc of approvedDocs) {
    const s = scoreMatch(qTokens, `${doc.title} ${doc.category} ${doc.department} ${doc.summary}`);
    if (s > 0.15 || qLower.includes('policy') || qLower.includes('admission')) {
      scored.push({
        score: s + 0.1,
        citation: {
          id: doc.id,
          title: doc.title,
          sourceType: 'official_document',
          isOfficial: true,
          fileUrl: doc.fileUrl,
        },
      });
    }
  }

  for (const n of notices) {
    const s = scoreMatch(qTokens, `${n.title} ${n.category} ${n.department} ${n.content}`);
    if (s > 0.15 || qLower.includes('notice')) {
      scored.push({
        score: s + 0.08,
        citation: {
          id: n.id,
          title: n.title,
          sourceType: 'notice',
          isOfficial: true,
          fileUrl: n.pdfUrl,
        },
      });
    }
  }

  for (const dl of deadlines) {
    const s = scoreMatch(qTokens, `${dl.title} ${dl.category} ${dl.subject || ''} ${dl.dueDate}`);
    if (s > 0.15 || qLower.includes('deadline') || qLower.includes('due')) {
      scored.push({
        score: s + 0.08,
        citation: {
          id: dl.id,
          title: dl.title,
          sourceType: 'deadline',
          isOfficial: true,
          dueDate: dl.dueDate,
          subject: dl.subject,
        },
      });
    }
  }

  for (const res of resources) {
    const s = scoreMatch(
      qTokens,
      `${res.title} ${res.subject} ${res.branch} ${res.academicYear} ${res.category}`
    );
    if (s > 0.15 || qLower.includes('note') || qLower.includes('paper')) {
      scored.push({
        score: s,
        citation: {
          id: res.id,
          title: res.title,
          sourceType: 'community_resource',
          isOfficial: false,
          subject: res.subject,
          academicYear: res.academicYear,
          uploadedByName: res.uploadedByName,
          fileUrl: res.fileUrl,
        },
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.citation);
}

function buildLiveContextSummary(params: AskAIParams): string {
  const { userProfile, personalData, localData, collegeId } = params;
  const uid = userProfile?.uid || '';
  const today = new Date().toISOString().slice(0, 10);

  const lines: string[] = [];
  lines.push(`Current Date: ${today}`);

  if (userProfile) {
    lines.push(
      `Authenticated Student Profile: Name=${userProfile.name}, Email=${userProfile.email}, College=${userProfile.collegeName} (${userProfile.collegeId}), Branch=${userProfile.branch}, Year=${userProfile.academicYear}, Role=${userProfile.role}`
    );
  }

  // Personal assignments, exams, deadlines, study tasks
  const userReminders = [...personalData.reminders].sort((a, b) =>
    a.dueDate.localeCompare(b.dueDate)
  );
  lines.push('\n[PERSONAL ASSIGNMENTS, EXAMS, DEADLINES & REMINDERS (User-Added)]');
  if (userReminders.length === 0) {
    lines.push('None saved yet by this student.');
  } else {
    for (const r of userReminders) {
      lines.push(
        `- Title: "${r.title}" | Category: ${r.category || 'reminder'}${
          r.subject ? ` | Subject: ${r.subject}` : ''
        } | Due Date: ${r.dueDate} | Status: ${r.completed ? 'Completed' : 'Pending'}${
          r.notes ? ` | Notes: ${r.notes}` : ''
        }`
      );
    }
  }

  // Personal timetable
  lines.push('\n[PERSONAL TIMETABLE]');
  if (personalData.timetable.length === 0) {
    lines.push('No timetable entries added yet.');
  } else {
    for (const t of personalData.timetable) {
      lines.push(
        `- ${t.day} ${t.startTime}-${t.endTime}: ${t.subject}${t.room ? ` (Room: ${t.room})` : ''}${
          t.instructor ? ` — ${t.instructor}` : ''
        }`
      );
    }
  }

  // Personal notes & study plans
  lines.push('\n[PERSONAL NOTES & STUDY PLANS]');
  if (personalData.notes.length === 0) {
    lines.push('No personal notes or study plans saved yet.');
  } else {
    for (const n of personalData.notes) {
      lines.push(
        `- ${n.isStudyPlan ? '[Study Plan] ' : ''}"${n.title}"${
          n.subject ? ` (${n.subject})` : ''
        }: ${n.content.slice(0, 350)}`
      );
    }
  }

  // Saved posts & resources
  const savedPosts = localData.posts.filter(
    (p) => p.collegeId === collegeId && p.bookmarkedBy.includes(uid)
  );
  const savedResources = localData.resources.filter(
    (r) => r.collegeId === collegeId && r.bookmarkedBy.includes(uid)
  );
  if (savedPosts.length > 0 || savedResources.length > 0) {
    lines.push('\n[SAVED / BOOKMARKED BY STUDENT]');
    savedPosts.forEach((p) => lines.push(`- Saved Post: "${p.title}" (${p.category})`));
    savedResources.forEach((r) =>
      lines.push(`- Saved Resource: "${r.title}" (${r.subject}, ${r.branch})`)
    );
  }

  // Notifications
  if (personalData.notifications.length > 0) {
    lines.push('\n[RECENT NOTIFICATIONS]');
    personalData.notifications
      .slice(0, 5)
      .forEach((n) => lines.push(`- ${n.title}: ${n.body} (${n.time})`));
  }

  // Shared Official College Deadlines
  const collegeDeadlines = localData.deadlines
    .filter((d) => d.collegeId === collegeId)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  lines.push('\n[OFFICIAL COLLEGE DEADLINES]');
  collegeDeadlines.forEach((d) =>
    lines.push(
      `- "${d.title}" | Category: ${d.category} | Due: ${d.dueDate}${
        d.subject ? ` | Subject: ${d.subject}` : ''
      } | Completed by user: ${d.completedBy.includes(uid) ? 'Yes' : 'No'} | ${d.description}`
    )
  );

  // Official Notices
  const collegeNotices = localData.notices.filter((n) => n.collegeId === collegeId);
  lines.push('\n[OFFICIAL COLLEGE NOTICES]');
  collegeNotices.forEach((n) =>
    lines.push(
      `- "${n.title}" (${n.category}, ${n.department}, Published ${n.publishedAt}, Priority: ${n.priority}): ${n.content}`
    )
  );

  // Approved Official Documents
  const approvedDocs = localData.officialDocuments.filter(
    (d) => d.collegeId === collegeId && d.status === 'approved'
  );
  lines.push('\n[APPROVED OFFICIAL DOCUMENTS]');
  approvedDocs.forEach((d) =>
    lines.push(`- "${d.title}" (${d.department}): ${(d.extractedText || d.summary).slice(0, 600)}`)
  );

  // Community Resources
  const collegeResources = localData.resources.filter((r) => r.collegeId === collegeId);
  lines.push('\n[COMMUNITY-SHARED STUDENT RESOURCES (Not Official)]');
  collegeResources.forEach((r) =>
    lines.push(
      `- "${r.title}" | Subject: ${r.subject} | Branch: ${r.branch} | Year: ${r.academicYear} | Category: ${r.category} | Uploaded by: ${r.uploadedByName} | ${r.description}`
    )
  );

  // Recent Community Discussions
  const collegePosts = localData.posts.filter((p) => p.collegeId === collegeId).slice(0, 10);
  lines.push('\n[RECENT COMMUNITY DISCUSSIONS]');
  collegePosts.forEach((p) =>
    lines.push(`- "${p.title}" (${p.category}) by ${p.authorName}: ${p.content.slice(0, 220)}`)
  );

  return lines.join('\n');
}

export async function queryCampusAssistant(params: AskAIParams): Promise<AskAIResponse> {
  const contextSummary = buildLiveContextSummary(params);
  const citations = collectRelevantCitations(params);

  if (isFirebaseConfigured && auth?.currentUser) {
    const idToken = await auth.currentUser.getIdToken();

    // 1. Try secure local/preview Node Gemini endpoint (/api/ask-assistant) first when available
    try {
      const apiRes = await fetch('/api/ask-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          query: params.query,
          language: params.language,
          conversationHistory: params.conversationHistory,
          contextSummary,
        }),
      });

      if (apiRes.ok) {
        const data = (await apiRes.json()) as { answer: string };
        return {
          answer: data.answer,
          sources: citations,
          mode: 'gemini-server',
        };
      }

      // If the local server responded with a real API/auth error (not 404 Not Found), surface it directly
      if (apiRes.status !== 404) {
        const errPayload = (await apiRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || `AI server error (${apiRes.status})`);
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('Failed to fetch')) {
        throw err;
      }
      // Fall through to Firebase Cloud Function only if /api/ask-assistant is not mounted
    }

    // 2. Try Firebase Cloud Function askCampusAssistant
    if (functions) {
      const callable = httpsCallable<
        {
          collegeId: string;
          query: string;
          language: 'en' | 'hi';
          conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
          clientPersonalContext?: string;
        },
        { answer: string; sources: AISourceCitation[] }
      >(functions, 'askCampusAssistant');

      const res = await callable({
        collegeId: params.collegeId,
        query: params.query,
        language: params.language,
        conversationHistory: params.conversationHistory,
        clientPersonalContext: contextSummary,
      });

      return {
        answer: res.data.answer,
        sources: res.data.sources?.length ? res.data.sources : citations,
        mode: 'firebase-gemini',
      };
    }

    throw new Error('AI backend is currently unreachable. Please check your connection and retry.');
  }

  // Fallback only when Firebase is NOT configured at all
  const qTokens = tokenize(params.query);
  const matchingPersonal = params.personalData.reminders.filter(
    (r) => scoreMatch(qTokens, `${r.title} ${r.subject || ''} ${r.dueDate}`) > 0.1
  );

  if (matchingPersonal.length > 0) {
    const summary = matchingPersonal
      .map((r) => `• **${r.title}** (${r.category || 'personal'}) — Due: ${r.dueDate}`)
      .join('\n');
    return {
      answer: `From your **Personal CampusVoice Account**:\n${summary}`,
      sources: citations,
      mode: 'local-rag',
    };
  }

  return {
    answer:
      'Please sign in with Firebase Authentication to use the live Gemini AI assistant, or check your saved deadlines and notices directly.',
    sources: citations,
    mode: 'local-rag',
  };
}
