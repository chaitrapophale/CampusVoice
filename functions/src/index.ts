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

    const uid = request.auth.uid;
    const { collegeId, query, language = 'en', conversationHistory = [] } = request.data as {
      collegeId: string;
      query: string;
      language?: 'en' | 'hi';
      conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
    };

    if (!collegeId || !query?.trim()) {
      throw new HttpsError('invalid-argument', 'collegeId and query are required.');
    }

    // Verify membership or super_admin
    const userSnap = await db.collection('users').doc(uid).get();
    const userRole = userSnap.data()?.role;
    const memberSnap = await db.collection('collegeMembers').doc(`${collegeId}_${uid}`).get();
    if (!memberSnap.exists && userRole !== 'super_admin') {
      throw new HttpsError('permission-denied', 'You do not have access to this college community.');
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

    // Fetch authorized college records in parallel
    const [officialSnap, noticesSnap, deadlinesSnap, resourcesSnap, postsSnap] = await Promise.all([
      db.collection('officialDocuments').where('collegeId', '==', collegeId).where('status', '==', 'approved').limit(40).get(),
      db.collection('notices').where('collegeId', '==', collegeId).limit(30).get(),
      db.collection('deadlines').where('collegeId', '==', collegeId).limit(30).get(),
      db.collection('resources').where('collegeId', '==', collegeId).limit(50).get(),
      db.collection('posts').where('collegeId', '==', collegeId).limit(30).get(),
    ]);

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
      const score = sim * 0.65 + kw * 0.35 + 0.12; // slight boost for official verified docs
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

    const contextText = topItems.length
      ? topItems.map((i, idx) => `(${idx + 1}) ${i.contextBlock}`).join('\n')
      : 'No matching official documents, notices, deadlines, or community resources were found in this college.';

    const systemPrompt = `You are CampusVoice AI, a trusted academic and campus assistant for a specific college community.
Strict Rules:
1. Only answer using the retrieved context below. Never invent dates, deadlines, admission rules, or document contents.
2. If information is missing from the retrieved context, clearly state that it is not available in the current college records.
3. Explicitly distinguish between OFFICIAL COLLEGE SOURCES (Official Documents, Notices, Deadlines) and COMMUNITY-SHARED STUDENT RESOURCES (Notes, PYQs, Discussions).
4. Respond in ${language === 'hi' ? 'Hindi (Devanagari script, clear and helpful)' : 'English'}.
5. Cite relevant source titles concisely.`;

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: systemPrompt,
    });

    const historyPrompt = conversationHistory
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Student' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = `${historyPrompt ? `Recent conversation:\n${historyPrompt}\n\n` : ''}Retrieved College Context:\n${contextText}\n\nStudent Question: ${query}`;

    const completion = await model.generateContent(prompt);
    const answer = completion.response.text();

    return {
      answer,
      sources: topItems.map((i) => i.citation),
      language,
    };
  }
);
