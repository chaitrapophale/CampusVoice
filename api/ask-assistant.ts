import type { IncomingMessage, ServerResponse } from 'http';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: 'Method not allowed' }));
  }

  const sendJson = (statusCode: number, payload: unknown) => {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(payload));
  };

  try {
    const authHeader = req.headers.authorization || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!idToken) {
      return sendJson(401, { error: 'Authentication required. Please sign in.' });
    }

    const firebaseApiKey = process.env.VITE_FIREBASE_API_KEY || '';
    const geminiKey = process.env.GEMINI_API_KEY || '';

    if (firebaseApiKey) {
      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );
      if (!verifyRes.ok) {
        return sendJson(401, { error: 'Invalid or expired Firebase session.' });
      }
      const verifyData = (await verifyRes.json()) as { users?: Array<{ localId: string }> };
      if (!verifyData.users || verifyData.users.length === 0) {
        return sendJson(401, { error: 'Authenticated user not found.' });
      }
    }

    if (!geminiKey) {
      return sendJson(503, { error: 'GEMINI_API_KEY is not configured on the server.' });
    }

    let body = req.body as
      | {
          query?: string;
          language?: 'en' | 'hi';
          conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
          contextSummary?: string;
        }
      | undefined;

    if (!body || typeof body !== 'object') {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    }

    if (!body?.query?.trim()) {
      return sendJson(400, { error: 'Query is required.' });
    }

    const language = body.language === 'hi' ? 'hi' : 'en';
    const systemInstruction = `You are CampusVoice AI, an intelligent, helpful, and context-aware academic & campus assistant.

CRITICAL RULES:
1. You have access to the authenticated student's ACTUAL CampusVoice data in the context below (their profile, personal assignments, deadlines, exams, timetable, personal notes, study plans, saved posts/resources, notifications, AND their college's notices, official deadlines, approved official documents, community resources, and discussions).
2. Always answer questions about the student's deadlines, assignments, timetable, notes, or college notices using ONLY the retrieved context. NEVER invent deadlines, dates, grades, or claim something is saved when it is not in the context.
3. If the student asks about personal data (e.g., "When is my next assignment due?") and none is saved in their context, clearly tell them they have no matching saved assignments/deadlines yet and offer to help once they add one.
4. Clearly distinguish between:
   - **Your Personal CampusVoice Data** (their own added assignments, timetable, notes, reminders)
   - **Official College Information** (verified notices, official documents, official deadlines)
   - **Community-Shared Resources** (student-uploaded notes, PYQs, discussions)
   - **General Academic Knowledge** (when answering general study, coding, concept, or revision-plan questions)
5. Maintain conversational context across follow-up questions (e.g., "Which one is first?", "Help me prepare for it").
6. Respond in ${language === 'hi' ? 'Hindi (clear Devanagari script)' : 'English'}. Be concise, structured, and encouraging.`;

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    const history = (body.conversationHistory || []).slice(-10);
    for (const msg of history) {
      contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }],
      });
    }

    contents.push({
      role: 'user',
      parts: [
        {
          text: `=== LIVE CAMPUSVOICE CONTEXT (Authenticated Student + College Data) ===
${body.contextSummary || 'No additional context provided.'}

=== STUDENT QUESTION ===
${body.query}`,
        },
      ],
    });

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1400,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return sendJson(geminiRes.status, { error: `Gemini API error: ${errText}` });
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const answer =
      geminiJson.candidates?.[0]?.content?.parts?.[0]?.text ||
      'I could not generate a response right now. Please try again.';

    return sendJson(200, { answer, language, mode: 'gemini-server' });
  } catch (err) {
    return sendJson(500, {
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}
