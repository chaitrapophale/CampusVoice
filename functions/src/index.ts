import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pdfParse from 'pdf-parse';

admin.initializeApp();
const db = admin.firestore();
const geminiApiKey = defineSecret('GEMINI_API_KEY');

interface SourceCitation {
  id: string;
  title: string;
  sourceType: 'official_document' | 'notice' | 'deadline' | 'community_resource' | 'community_post';
  isOfficial: boolean;
  subject?: string;
  academicYear?: string;
  uploadedByName?: string;
  fileUrl?: string;
  dueDate?: string;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function keywordScore(query: string, text: string): number {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9\u0900-\u097f]+/)
    .filter((t) => t.length > 1);
  if (!tokens.length) return 0;
  const lower = text.toLowerCase();
  let hits = 0;
  for (const token of tokens) {
    if (lower.includes(token)) hits += 1;
  }
  return hits / tokens.length;
}

export const extractAndEmbedDocument = onCall(
  { secrets: [geminiApiKey], cors: true },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Authentication required.');
    }
    const { collectionName, documentId, storagePath } = request.data as {
      collectionName: 'officialDocuments' | 'resources';
      documentId: string;
      storagePath: string;
    };

    if (!['officialDocuments', 'resources'].includes(collectionName) || !documentId || !storagePath) {
      throw new HttpsError('invalid-argument', 'Missing required document metadata.');
    }

    const bucket = admin.storage().bucket();
    const [buffer] = await bucket.file(storagePath).download();
    const parsed = await pdfParse(buffer);
    const extractedText = (parsed.text || '').slice(0, 24000);

    let embedding: number[] = [];
    const apiKey = geminiApiKey.value() || process.env.GEMINI_API_KEY;
    if (apiKey && extractedText.trim().length > 0) {
      const genAI = new GoogleGenerativeAI(apiKey);
      const embedModel = genAI.getGenerativeModel({ model: 'text-embedding-004' });
      const result = await embedModel.embedContent(extractedText.slice(0, 8000));
      embedding = result.embedding.values;
    }

    await db.collection(collectionName).doc(documentId).update({
      extractedText,
      embedding,
      processedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { ok: true, charCount: extractedText.length };
  }
);

export const askCampusAssistant = onCall(
  { secrets: [geminiApiKey], cors: true },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Please sign in to use CampusVoice AI.');
    }

    // Strictly use verified Firebase Auth UID from request.auth
    const uid = request.auth.uid;
    const {
      collegeId,
      query,
      language = 'en',
      conversationHistory = [],
    } = request.data as {
      collegeId: string;
      query: string;
      language?: 'en' | 'hi';
      conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
    };

    if (!collegeId || !query?.trim()) {
      throw new HttpsError('invalid-argument', 'collegeId and query are required.');
    }

    const apiKey = geminiApiKey.value() || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new HttpsError('failed-precondition', 'GEMINI_API_KEY is not configured on the server.');
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    let queryEmbedding: number[] = [];
    try {
      const embedModel = genAI.getGenerativeModel({ model: 'text-embedding-004' });
      const embedRes = await embedModel.embedContent(query);
      queryEmbedding = embedRes.embedding.values;
    } catch {
      queryEmbedding = [];
    }

    // Fetch authenticated user's PRIVATE data + SHARED college data in parallel
    const [
      userSnap,
      userRemindersSubSnap,
      userTimetableSnap,
      userNotesSnap,
      officialSnap,
      noticesSnap,
      deadlinesSnap,
      resourcesSnap,
      postsSnap,
    ] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('users').doc(uid).collection('personalReminders').get(),
      db.collection('users').doc(uid).collection('timetable').get(),
      db.collection('users').doc(uid).collection('personalNotes').get(),
      db.collection('officialDocuments').where('collegeId', '==', collegeId).where('status', '==', 'approved').limit(40).get(),
      db.collection('notices').where('collegeId', '==', collegeId).limit(30).get(),
      db.collection('deadlines').where('collegeId', '==', collegeId).limit(30).get(),
      db.collection('resources').where('collegeId', '==', collegeId).limit(50).get(),
      db.collection('posts').where('collegeId', '==', collegeId).limit(30).get(),
    ]);

    const userData = userSnap.data();
    const personalLines: string[] = [];
    if (userData) {
      personalLines.push(
        `Student Profile: ${userData.name} | College: ${userData.collegeName} | Branch: ${userData.branch} | Year: ${userData.academicYear}`
      );
    }

    personalLines.push('\n[PERSONAL ASSIGNMENTS, EXAMS, DEADLINES & REMINDERS]');
    if (userRemindersSubSnap.empty) {
      personalLines.push('No personal deadlines or assignments saved yet.');
    } else {
      userRemindersSubSnap.forEach((doc) => {
        const d = doc.data();
        personalLines.push(
          `- "${d.title}" | Category: ${d.category || 'reminder'}${
            d.subject ? ` | Subject: ${d.subject}` : ''
          } | Due: ${d.dueDate} | Completed: ${d.completed ? 'Yes' : 'No'}${
            d.notes ? ` | Notes: ${d.notes}` : ''
          }`
        );
      });
    }

    personalLines.push('\n[PERSONAL TIMETABLE]');
    if (userTimetableSnap.empty) {
      personalLines.push('No timetable entries saved yet.');
    } else {
      userTimetableSnap.forEach((doc) => {
        const d = doc.data();
        personalLines.push(
          `- ${d.day} ${d.startTime}-${d.endTime}: ${d.subject}${d.room ? ` (Room ${d.room})` : ''}`
        );
      });
    }

    personalLines.push('\n[PERSONAL NOTES & STUDY PLANS]');
    if (userNotesSnap.empty) {
      personalLines.push('No personal notes saved yet.');
    } else {
      userNotesSnap.forEach((doc) => {
        const d = doc.data();
        personalLines.push(
          `- ${d.isStudyPlan ? '[Study Plan] ' : ''}"${d.title}"${
            d.subject ? ` (${d.subject})` : ''
          }: ${(d.content || '').slice(0, 350)}`
        );
      });
    }

    type ScoredItem = {
      score: number;
      contextBlock: string;
      citation: SourceCitation;
    };

    const scored: ScoredItem[] = [];

    officialSnap.forEach((doc) => {
      const d = doc.data();
      const text = `${d.title} ${d.category} ${d.department || ''} ${d.summary || ''} ${d.extractedText || ''}`;
      const sim = d.embedding && queryEmbedding.length ? cosineSimilarity(queryEmbedding, d.embedding) : 0;
      const kw = keywordScore(query, text);
      const score = sim * 0.65 + kw * 0.35 + 0.12;
      scored.push({
        score,
        contextBlock: `[OFFICIAL DOCUMENT] Title: ${d.title} | Department: ${d.department || 'General'} | Content: ${(d.extractedText || d.summary || '').slice(0, 1200)}`,
        citation: {
          id: doc.id,
          title: d.title,
          sourceType: 'official_document',
          isOfficial: true,
          fileUrl: d.fileUrl,
        },
      });
    });

    noticesSnap.forEach((doc) => {
      const d = doc.data();
      const text = `${d.title} ${d.category} ${d.department} ${d.content}`;
      const score = keywordScore(query, text) + 0.08;
      scored.push({
        score,
        contextBlock: `[OFFICIAL NOTICE] Title: ${d.title} | Category: ${d.category} | Date: ${d.publishedAt} | Details: ${d.content}`,
        citation: {
          id: doc.id,
          title: d.title,
          sourceType: 'notice',
          isOfficial: true,
          fileUrl: d.pdfUrl,
        },
      });
    });

    deadlinesSnap.forEach((doc) => {
      const d = doc.data();
      const text = `${d.title} ${d.category} ${d.subject || ''} ${d.description || ''} ${d.dueDate}`;
      const score = keywordScore(query, text) + 0.08;
      scored.push({
        score,
        contextBlock: `[OFFICIAL DEADLINE] Title: ${d.title} | Category: ${d.category} | Due: ${d.dueDate} | Subject: ${d.subject || 'N/A'} | Details: ${d.description || ''}`,
        citation: {
          id: doc.id,
          title: d.title,
          sourceType: 'deadline',
          isOfficial: true,
          dueDate: d.dueDate,
          subject: d.subject,
        },
      });
    });

    resourcesSnap.forEach((doc) => {
      const d = doc.data();
      const text = `${d.title} ${d.subject} ${d.branch} ${d.academicYear} ${d.category} ${d.description} ${d.extractedText || ''}`;
      const sim = d.embedding && queryEmbedding.length ? cosineSimilarity(queryEmbedding, d.embedding) : 0;
      const kw = keywordScore(query, text);
      const score = sim * 0.65 + kw * 0.35;
      scored.push({
        score,
        contextBlock: `[COMMUNITY RESOURCE - Student Contributed] Title: ${d.title} | Subject: ${d.subject} | Branch: ${d.branch} | Year: ${d.academicYear} | Uploaded By: ${d.uploadedByName} | Description: ${d.description}`,
        citation: {
          id: doc.id,
          title: d.title,
          sourceType: 'community_resource',
          isOfficial: false,
          subject: d.subject,
          academicYear: d.academicYear,
          uploadedByName: d.uploadedByName,
          fileUrl: d.fileUrl,
        },
      });
    });

    postsSnap.forEach((doc) => {
      const d = doc.data();
      const text = `${d.title} ${d.category} ${d.content}`;
      const score = keywordScore(query, text) * 0.9;
      scored.push({
        score,
        contextBlock: `[COMMUNITY DISCUSSION - Student Post] Title: ${d.title} | Author: ${d.authorName} (${d.authorBranch}, ${d.authorYear}) | Content: ${d.content}`,
        citation: {
          id: doc.id,
          title: d.title,
          sourceType: 'community_post',
          isOfficial: false,
          uploadedByName: d.authorName,
        },
      });
    });

    const topItems = scored
      .filter((item) => item.score > 0.08)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    const collegeContext = topItems.length
      ? topItems.map((i, idx) => `(${idx + 1}) ${i.contextBlock}`).join('\n')
      : 'No matching official documents, notices, or community resources found.';

    const systemPrompt = `You are CampusVoice AI, an intelligent, context-aware academic and campus assistant.
Strict Rules:
1. For questions about the student's personal deadlines, assignments, timetable, or notes, ONLY use the retrieved Personal Student Data below. NEVER invent deadlines or claim something is saved when it is not.
2. For questions about college policies, notices, or shared resources, use the retrieved College Context below and distinguish between OFFICIAL COLLEGE SOURCES and COMMUNITY-SHARED STUDENT RESOURCES.
3. For general academic questions (concepts, programming help, study notes, revision plans), use your general academic knowledge and clearly note it as general academic guidance.
4. Maintain conversational context across follow-up questions.
5. Respond in ${language === 'hi' ? 'Hindi (Devanagari script)' : 'English'}.`;

    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash-lite',
      systemInstruction: systemPrompt,
    });

    const contents = conversationHistory.slice(-10).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));

    contents.push({
      role: 'user',
      parts: [
        {
          text: `Current Date: ${new Date().toISOString().slice(0, 10)}\n\n=== PERSONAL STUDENT DATA (Private to UID ${uid}) ===\n${personalLines.join('\n')}\n\n=== SHARED COLLEGE CONTEXT ===\n${collegeContext}\n\n=== STUDENT QUESTION ===\n${query}`,
        },
      ],
    });

    const completion = await model.generateContent({ contents });
    const answer = completion.response.text();

    return {
      answer,
      sources: topItems.map((i) => i.citation),
      language,
    };
  }
);
