import { httpsCallable } from 'firebase/functions';
import { functions, isFirebaseConfigured } from '@/lib/firebase';
import type {
  AcademicResource,
  AISourceCitation,
  CommunityPost,
  DeadlineItem,
  NoticeItem,
  OfficialDocument,
} from '@/types';

export interface AskAIParams {
  collegeId: string;
  query: string;
  language: 'en' | 'hi';
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
  // Local authorized college dataset for Demo Mode retrieval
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
  mode: 'firebase-gemini' | 'local-rag';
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

export async function queryCampusAssistant(params: AskAIParams): Promise<AskAIResponse> {
  if (isFirebaseConfigured && functions) {
    try {
      const callable = httpsCallable<
        {
          collegeId: string;
          query: string;
          language: 'en' | 'hi';
          conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
        },
        { answer: string; sources: AISourceCitation[] }
      >(functions, 'askCampusAssistant');

      const res = await callable({
        collegeId: params.collegeId,
        query: params.query,
        language: params.language,
        conversationHistory: params.conversationHistory,
      });
      return {
        answer: res.data.answer,
        sources: res.data.sources || [],
        mode: 'firebase-gemini',
      };
    } catch (err) {
      console.warn('Cloud Function askCampusAssistant unavailable, falling back to local RAG:', err);
    }
  }

  // Local authorized retrieval (only searches items belonging to params.collegeId)
  const qTokens = tokenize(params.query);
  const qLower = params.query.toLowerCase();

  const approvedDocs = params.localData.officialDocuments.filter(
    (d) => d.collegeId === params.collegeId && d.status === 'approved'
  );
  const notices = params.localData.notices.filter((n) => n.collegeId === params.collegeId);
  const deadlines = params.localData.deadlines.filter((d) => d.collegeId === params.collegeId);
  const resources = params.localData.resources.filter((r) => r.collegeId === params.collegeId);
  const posts = params.localData.posts.filter((p) => p.collegeId === params.collegeId);

  const scored: Array<{ score: number; citation: AISourceCitation; snippet: string }> = [];

  for (const doc of approvedDocs) {
    const text = `${doc.title} ${doc.category} ${doc.department} ${doc.summary} ${doc.extractedText || ''}`;
    const s = scoreMatch(qTokens, text) + (qLower.includes('official') || qLower.includes('policy') || qLower.includes('admission') ? 0.15 : 0);
    if (s > 0.12) {
      scored.push({
        score: s + 0.12,
        citation: {
          id: doc.id,
          title: doc.title,
          sourceType: 'official_document',
          isOfficial: true,
          fileUrl: doc.fileUrl,
        },
        snippet: doc.extractedText || doc.summary,
      });
    }
  }

  for (const n of notices) {
    const text = `${n.title} ${n.category} ${n.department} ${n.content}`;
    const s = scoreMatch(qTokens, text) + (qLower.includes('notice') || qLower.includes('exam') ? 0.15 : 0);
    if (s > 0.12) {
      scored.push({
        score: s + 0.1,
        citation: {
          id: n.id,
          title: n.title,
          sourceType: 'notice',
          isOfficial: true,
          fileUrl: n.pdfUrl,
        },
        snippet: `${n.content} (Published: ${n.publishedAt}, Dept: ${n.department})`,
      });
    }
  }

  for (const dl of deadlines) {
    const text = `${dl.title} ${dl.category} ${dl.subject || ''} ${dl.description} ${dl.dueDate}`;
    const s = scoreMatch(qTokens, text) + (qLower.includes('deadline') || qLower.includes('due') || qLower.includes('assignment') || qLower.includes('when') ? 0.18 : 0);
    if (s > 0.12) {
      scored.push({
        score: s + 0.1,
        citation: {
          id: dl.id,
          title: dl.title,
          sourceType: 'deadline',
          isOfficial: true,
          dueDate: dl.dueDate,
          subject: dl.subject,
        },
        snippet: `Due on ${dl.dueDate}. ${dl.description}`,
      });
    }
  }

  for (const res of resources) {
    const text = `${res.title} ${res.subject} ${res.branch} ${res.academicYear} ${res.category} ${res.description} ${res.extractedText || ''}`;
    const s = scoreMatch(qTokens, text) + (qLower.includes('note') || qLower.includes('paper') || qLower.includes('pyq') || qLower.includes('pdf') ? 0.12 : 0);
    if (s > 0.12) {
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
        snippet: res.description,
      });
    }
  }

  for (const post of posts) {
    const text = `${post.title} ${post.category} ${post.content}`;
    const s = scoreMatch(qTokens, text);
    if (s > 0.18) {
      scored.push({
        score: s * 0.85,
        citation: {
          id: post.id,
          title: post.title,
          sourceType: 'community_post',
          isOfficial: false,
          uploadedByName: post.authorName,
        },
        snippet: post.content,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 6);

  if (top.length === 0) {
    const missingMsg =
      params.language === 'hi'
        ? 'क्षमा करें, आपके कॉलेज के वर्तमान आधिकारिक दस्तावेज़ों, सूचनाओं या समुदाय संसाधनों में इस प्रश्न से संबंधित जानकारी नहीं मिली। कृपया अधिक स्पष्ट कीवर्ड (जैसे विषय का नाम, शाखा या नोटिस शीर्षक) के साथ पूछें।'
        : 'I could not find matching verified official documents, notices, deadlines, or community resources in your college for that query. I will not guess dates or policies—try searching with a specific subject name, branch, or notice topic.';
    return {
      answer: missingMsg,
      sources: [],
      mode: 'local-rag',
    };
  }

  const officialMatches = top.filter((t) => t.citation.isOfficial);
  const communityMatches = top.filter((t) => !t.citation.isOfficial);

  const lines: string[] = [];

  if (params.language === 'hi') {
    lines.push(`आपके कॉलेज समुदाय में मुझे **${top.length}** संबंधित स्रोत मिले हैं:\n`);
    if (officialMatches.length > 0) {
      lines.push('### आधिकारिक कॉलेज जानकारी (Verified Official Sources)');
      officialMatches.forEach((m) => {
        lines.push(`- **${m.citation.title}**${m.citation.dueDate ? ` (अंतिम तिथि: ${m.citation.dueDate})` : ''}: ${m.snippet}`);
      });
      lines.push('');
    }
    if (communityMatches.length > 0) {
      lines.push('### छात्र समुदाय संसाधन (Community-Shared — आधिकारिक नहीं)');
      communityMatches.forEach((m) => {
        lines.push(
          `- **${m.citation.title}**${m.citation.uploadedByName ? ` — अपलोडकर्ता: ${m.citation.uploadedByName}` : ''}: ${m.snippet}`
        );
      });
    }
  } else {
    lines.push(`I found **${top.length}** relevant ${top.length === 1 ? 'result' : 'results'} in your college ecosystem:\n`);
    if (officialMatches.length > 0) {
      lines.push('**Official College Information (Verified):**');
      officialMatches.forEach((m) => {
        lines.push(
          `• **${m.citation.title}**${m.citation.dueDate ? ` (Due: ${m.citation.dueDate})` : ''}\n  ${m.snippet}`
        );
      });
      lines.push('');
    }
    if (communityMatches.length > 0) {
      lines.push('**Community-Shared Student Resources (Not Official Material):**');
      communityMatches.forEach((m) => {
        lines.push(
          `• **${m.citation.title}**${m.citation.subject ? ` · ${m.citation.subject}` : ''}${m.citation.academicYear ? ` (${m.citation.academicYear})` : ''}${m.citation.uploadedByName ? ` — Uploaded by ${m.citation.uploadedByName}` : ''}\n  ${m.snippet}`
        );
      });
    }
  }

  return {
    answer: lines.join('\n'),
    sources: top.map((t) => t.citation),
    mode: 'local-rag',
  };
}
