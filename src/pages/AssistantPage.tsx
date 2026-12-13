import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Download,
  FileCheck2,
  Globe,
  History,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { queryCampusAssistant } from '@/services/aiService';
import type { AIConversation, ChatMessage } from '@/types';

type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export const AssistantPage: React.FC = () => {
  const {
    user,
    currentCollege,
    officialDocuments,
    notices,
    deadlines,
    resources,
    posts,
    reminders,
    timetable,
    personalNotes,
    notifications,
    conversations,
    saveConversation,
    downloadResource,
  } = useApp();

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [voiceError, setVoiceError] = useState('');
  const [input, setInput] = useState('');
  const [activeConvId, setActiveConvId] = useState<string>(() => `conv-${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lastQuery, setLastQuery] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Load conversation if ?conv= is passed
  useEffect(() => {
    const convId = searchParams.get('conv');
    if (convId) {
      const found = conversations.find((c) => c.id === convId);
      if (found) {
        setActiveConvId(found.id);
        setMessages(found.messages);
        setLanguage(found.language);
      }
    }
  }, [searchParams, conversations]);

  // Handle ?q= from dashboard search
  useEffect(() => {
    const initialQ = searchParams.get('q');
    if (initialQ && messages.length === 0) {
      handleSend(initialQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (voiceState === 'speaking') {
      setVoiceState('idle');
    }
  };

  const speakText = (text: string, lang: 'en' | 'hi') => {
    if (!voiceEnabled || !('speechSynthesis' in window)) {
      setVoiceState('idle');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      const clean = text
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/`/g, '')
        .replace(/[#•]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!clean) {
        setVoiceState('idle');
        return;
      }
      const utterance = new SpeechSynthesisUtterance(clean.slice(0, 750));
      utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.rate = 1.0;
      setVoiceState('speaking');
      utterance.onstart = () => setVoiceState('speaking');
      utterance.onend = () => setVoiceState('idle');
      utterance.onerror = () => setVoiceState('idle');
      window.speechSynthesis.speak(utterance);
    } catch {
      setVoiceState('idle');
    }
  };

  const handleSend = async (customText?: string) => {
    const queryText = (customText ?? input).trim();
    if (!queryText || !user) return;

    setLastQuery(queryText);
    if (!customText) setInput('');
    stopSpeaking();
    setVoiceError('');
    setVoiceState('processing');

    const priorMessages = messagesRef.current;
    const userMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      role: 'user',
      content: queryText,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...priorMessages, userMsg];
    messagesRef.current = nextMessages;
    setMessages(nextMessages);

    try {
      const response = await queryCampusAssistant({
        collegeId: user.collegeId,
        query: queryText,
        language,
        conversationHistory: priorMessages.map((m) => ({ role: m.role, content: m.content })),
        userProfile: user,
        personalData: {
          reminders,
          timetable,
          notes: personalNotes,
          notifications,
        },
        localData: {
          officialDocuments,
          notices,
          deadlines,
          resources,
          posts,
        },
      });

      const assistantMsg: ChatMessage = {
        id: `m-${Date.now() + 1}`,
        role: 'assistant',
        content: response.answer,
        sources: response.sources,
        timestamp: new Date().toISOString(),
      };

      const finalMessages = [...nextMessages, assistantMsg];
      messagesRef.current = finalMessages;
      setMessages(finalMessages);

      if (voiceEnabled) {
        speakText(response.answer, language);
      } else {
        setVoiceState('idle');
      }

      const conv: AIConversation = {
        id: activeConvId,
        userId: user.uid,
        collegeId: user.collegeId,
        title: finalMessages[0]?.content.slice(0, 65) || 'CampusVoice Conversation',
        language,
        messages: finalMessages,
        createdAt: finalMessages[0]?.timestamp || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      saveConversation(conv).catch(() => {});
    } catch (err) {
      setVoiceError(
        err instanceof Error ? err.message : 'Unable to reach Gemini AI. Please retry.'
      );
      setVoiceState('idle');
    }
  };

  const toggleListening = () => {
    setVoiceError('');
    if (voiceState === 'listening') {
      recognitionRef.current?.stop();
      setVoiceState('idle');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError(
        'Voice recognition is not supported in this browser. Please type your question in the chat.'
      );
      return;
    }

    try {
      stopSpeaking();
      const rec = new SpeechRec();
      rec.lang = language === 'hi' ? 'hi-IN' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        try {
          rec.stop();
        } catch {
          // ignore
        }
        if (transcript) {
          handleSend(transcript);
        } else {
          setVoiceState('idle');
        }
      };
      rec.onerror = (event) => {
        setVoiceError(
          event.error === 'not-allowed'
            ? 'Microphone permission denied. Enable mic access or use text input.'
            : `Voice error: ${event.error}`
        );
        setVoiceState('idle');
      };
      rec.onend = () => {
        setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
      };
      recognitionRef.current = rec;
      setVoiceState('listening');
      rec.start();
    } catch {
      setVoiceError('Unable to access microphone. Use text input below.');
      setVoiceState('idle');
    }
  };

  const samplePrompts = [
    'I need second-year CSE DBMS notes.',
    'When is my next assignment deadline?',
    'Find previous year mathematics question papers.',
    'Explain the practical exam notice in simple language.',
  ];

  return (
    <div className="grid lg:grid-cols-12 gap-6 min-h-[calc(100vh-8.5rem)]">
      {/* Left Panel: Voice & Microphone */}
      <div className="lg:col-span-4 bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] p-6 shadow-xs flex flex-col justify-between gap-6">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]">
            <Sparkles className="w-3.5 h-3.5" />
            Gemini Voice AI
          </span>

          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'en' | 'hi')}
              className="text-xs font-semibold bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] rounded-lg px-2 py-1"
              aria-label="Assistant language"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>
        </div>

        {/* Center Mic & Waveform */}
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <button
            onClick={toggleListening}
            className={`w-28 h-28 rounded-full flex items-center justify-center text-white shadow-xl transition-all ${
              voiceState === 'listening'
                ? 'bg-rose-600 shadow-rose-500/35 scale-105 animate-pulse'
                : voiceState === 'processing'
                ? 'bg-amber-500 shadow-amber-500/30'
                : 'bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] shadow-violet-600/35 hover:scale-105'
            }`}
            aria-label={voiceState === 'listening' ? 'Stop listening' : 'Start voice input'}
          >
            {voiceState === 'listening' ? (
              <MicOff className="w-10 h-10" />
            ) : (
              <Mic className="w-10 h-10" />
            )}
          </button>

          {/* Animated Purple Voice Waveform */}
          <div className="flex items-center justify-center gap-1.5 h-12 mt-6">
            {[0.4, 0.7, 1, 0.55, 0.9, 0.45, 0.85, 1, 0.6, 0.75, 0.4].map((h, i) => (
              <span
                key={i}
                className={`w-1.5 rounded-full transition-all ${
                  voiceState === 'listening' || voiceState === 'speaking'
                    ? 'bg-gradient-to-t from-[#6D28D9] to-[#A78BFA] animate-wave-bar'
                    : voiceState === 'processing'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-violet-200 dark:bg-violet-900/50'
                }`}
                style={{
                  height:
                    voiceState === 'idle' ? '10px' : `${Math.round(h * 42)}px`,
                  animationDelay: `${i * 0.08}s`,
                }}
              />
            ))}
          </div>

          <p className="text-sm font-semibold text-slate-900 dark:text-white mt-3">
            {voiceState === 'listening'
              ? 'Listening... Speak your question'
              : voiceState === 'processing'
              ? 'Searching college docs & notes...'
              : voiceState === 'speaking'
              ? 'Speaking response...'
              : 'Tap microphone to speak'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Scoped to {currentCollege?.name}
          </p>

          {voiceError && (
            <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-700 dark:text-amber-300">
              {voiceError}
            </div>
          )}
        </div>

        {/* Voice Controls */}
        <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#E8E4F3] dark:border-[#2B2442]">
          <button
            onClick={() => setVoiceEnabled((v) => !v)}
            className="py-2 px-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#F3EFFE] dark:hover:bg-[#241B3E]"
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#6D28D9]" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{voiceEnabled ? 'Voice On' : 'Muted'}</span>
          </button>
          <button
            onClick={stopSpeaking}
            disabled={voiceState !== 'speaking'}
            className="py-2 px-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <Square className="w-3 h-3" />
            <span>Stop</span>
          </button>
          <button
            onClick={() => lastQuery && handleSend(lastQuery)}
            disabled={!lastQuery}
            className="py-2 px-2 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      </div>

      {/* Right Panel: Conversational Chat */}
      <div className="lg:col-span-8 bg-white dark:bg-[#151221] rounded-3xl border border-[#E8E4F3] dark:border-[#2B2442] shadow-xs flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8E4F3] dark:border-[#2B2442] flex items-center justify-between">
          <div>
            <h1 className="font-bold text-slate-900 dark:text-white">CampusVoice AI Assistant</h1>
            <p className="text-xs text-slate-500">
              Searches Official Docs, Notices, Deadlines, Notes & Discussions
            </p>
          </div>
          <button
            onClick={() => navigate('/history')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#6D28D9]"
          >
            <History className="w-3.5 h-3.5" />
            History
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 max-h-[520px]">
          {messages.length === 0 ? (
            <div className="py-8 text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] mx-auto flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Ask anything about {currentCollege?.name || 'your college'}
                </h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                  I clearly separate verified Official College Documents from Student-Contributed
                  notes, and I never invent dates or policies.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5 max-w-xl mx-auto text-left">
                {samplePrompts.map((p) => (
                  <button
                    key={p}
                    onClick={() => handleSend(p)}
                    className="p-3 rounded-2xl bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] hover:border-[#8B5CF6] text-xs font-medium text-slate-700 dark:text-slate-200 transition"
                  >
                    “{p}”
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#6D28D9] text-white rounded-br-sm'
                      : 'bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-slate-800 dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {m.content}
                </div>

                {/* Source Citations */}
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-2.5 grid sm:grid-cols-2 gap-2 max-w-[92%] w-full">
                    {m.sources.map((src) => (
                      <div
                        key={src.id}
                        className="p-3 rounded-2xl bg-white dark:bg-[#151221] border border-[#E8E4F3] dark:border-[#2B2442] flex items-start justify-between gap-2 shadow-2xs"
                      >
                        <div className="min-w-0">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              src.isOfficial
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                : 'bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD]'
                            }`}
                          >
                            {src.isOfficial ? (
                              <>
                                <FileCheck2 className="w-3 h-3" /> Official Source
                              </>
                            ) : (
                              <>
                                <BookOpen className="w-3 h-3" /> Community Resource
                              </>
                            )}
                          </span>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white mt-1.5 truncate">
                            {src.title}
                          </p>
                          {(src.subject || src.uploadedByName || src.dueDate) && (
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {[src.subject, src.academicYear, src.uploadedByName, src.dueDate]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </div>

                        {src.sourceType === 'community_resource' && (
                          <button
                            onClick={() => downloadResource(src.id)}
                            className="p-2 rounded-xl bg-[#F3EFFE] dark:bg-[#241B3E] text-[#6D28D9] dark:text-[#C4B5FD] hover:bg-violet-200 shrink-0"
                            title="Download Resource"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
          {voiceState === 'processing' && (
            <div className="flex items-start">
              <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-[#FAF8FF] dark:bg-[#1C172B] border border-[#E8E4F3] dark:border-[#2B2442] text-xs font-medium text-[#6D28D9] dark:text-[#C4B5FD] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#6D28D9] animate-ping" />
                Gemini is thinking...
              </div>
            </div>
          )}
          {voiceError && voiceState !== 'processing' && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
              <span>{voiceError}</span>
              {lastQuery && (
                <button
                  onClick={() => handleSend(lastQuery)}
                  className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold shrink-0"
                >
                  Retry
                </button>
              )}
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-[#E8E4F3] dark:border-[#2B2442] flex items-center gap-2.5 bg-[#FAF8FF]/60 dark:bg-[#1C172B]/60"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about notes, deadlines, notices, or admissions..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#E8E4F3] dark:border-[#2B2442] bg-white dark:bg-[#151221] text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
          />
          <button
            type="submit"
            disabled={!input.trim() || voiceState === 'processing'}
            className="px-4 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
