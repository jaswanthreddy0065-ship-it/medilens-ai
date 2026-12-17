import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Send,
  Loader2,
  ShieldAlert,
  MessageSquareText,
  Upload,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import type { AnalyzedReport, ChatMessage, SupportedLanguage } from '../types/medical';

interface AskMediLensChatProps {
  report: AnalyzedReport | null;
  language: SupportedLanguage;
  messages: ChatMessage[];
  onUpdateMessages: (next: ChatMessage[]) => void;
  prefillQuestion: string | null;
  onClearPrefill: () => void;
  onGoToUpload: () => void;
  onLoadDemo: () => void;
}

export function AskMediLensChat({
  report,
  language,
  messages,
  onUpdateMessages,
  prefillQuestion,
  onClearPrefill,
  onGoToUpload,
  onLoadDemo,
}: AskMediLensChatProps) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefillQuestion) {
      setInput(prefillQuestion);
      onClearPrefill();
    }
  }, [prefillQuestion, onClearPrefill]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const suggestedQuestions = useMemo(() => {
    if (!report) return [];
    const flagged = report.parameters.find(
      (p) => p.status === 'above_range' || p.status === 'below_range',
    );
    const focusName = flagged?.testName || report.parameters[0]?.testName || 'this parameter';
    return [
      `What does ${focusName} mean?`,
      `Why is ${focusName} outside the reference range?`,
      'Explain this report in simple English.',
      'Explain this report in Telugu.',
      'What questions should I ask my doctor?',
    ];
  }, [report]);

  if (!report) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-2xl mx-auto my-8">
        <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 mx-auto mb-4">
          <MessageSquareText className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-semibold text-slate-900">Ask MediLens AI</h2>
        <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
          Upload a laboratory report or load the fictional sample report first so the assistant can
          answer questions grounded in your exact test values and reference ranges.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Lab Report</span>
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Load Sample Demo Report</span>
          </button>
        </div>
      </div>
    );
  }

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    setChatError(null);
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
      language,
    };

    const nextMessages = [...messages, userMessage];
    onUpdateMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          report,
          language,
          question: trimmed,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Could not get a response from Ask MediLens AI.');
      }

      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
        language,
      };
      onUpdateMessages([...nextMessages, assistantMessage]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to reach Ask MediLens AI right now.';
      setChatError(msg);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 flex flex-col h-[calc(100vh-11rem)] min-h-[540px]">
      {/* Chat Header */}
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Ask MediLens AI</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Context: <strong className="text-slate-700">{report.reportTitle}</strong>
            {report.isSampleDemo ? ' (Fictional Demo Data)' : ''}
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onUpdateMessages([]);
              setChatError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Conversation</span>
          </button>
        )}
      </div>

      {/* Safety Notice */}
      <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-xs text-slate-600">
        <ShieldAlert className="w-4 h-4 text-sky-700 shrink-0" />
        <span>
          Educational assistant only. MediLens AI does not diagnose diseases, prescribe medications,
          or replace professional medical advice.
        </span>
      </div>

      {/* Messages Viewport */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="max-w-xl mx-auto py-8 text-center">
            <p className="text-sm font-semibold text-slate-900">
              Ask a question about your laboratory report
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Answers stay grounded in your extracted measurements and reference ranges. Try a
              starter question below:
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendQuestion(q)}
                  disabled={isSending}
                  className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-sky-50 hover:text-sky-900 border border-slate-200 hover:border-sky-200 rounded-lg transition-colors cursor-pointer text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-slate-50 border border-slate-200 text-sm text-slate-600 inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-sky-700" />
                  <span>Reviewing your report parameters...</span>
                </div>
              </div>
            )}
          </>
        )}

        {chatError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950"
          >
            <strong>Unable to respond:</strong> {chatError}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts Bar when conversation already started */}
      {messages.length > 0 && (
        <div className="px-5 py-2 border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
          {suggestedQuestions.slice(0, 4).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendQuestion(q)}
              disabled={isSending}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-sky-50 hover:text-sky-900 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 flex items-center gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a test value, reference range, Telugu/Hindi explanation, or doctor questions..."
          disabled={isSending}
          className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
