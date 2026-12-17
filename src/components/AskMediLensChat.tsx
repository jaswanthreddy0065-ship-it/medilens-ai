import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Send,
  ShieldAlert,
  MessageSquareText,
  Upload,
  Sparkles,
  RotateCcw,
  Globe,
  FileText,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { AnalyzedReport, ChatMessage, SupportedLanguage } from '../types/medical';

interface AskMediLensChatProps {
  report: AnalyzedReport | null;
  isTranslating?: boolean;
  messages: ChatMessage[];
  onUpdateMessages: (next: ChatMessage[]) => void;
  prefillQuestion: string | null;
  onClearPrefill: () => void;
  onGoToUpload: () => void;
  onLoadDemo: () => void;
}

export function AskMediLensChat({
  report,
  isTranslating = false,
  messages,
  onUpdateMessages,
  prefillQuestion,
  onClearPrefill,
  onGoToUpload,
  onLoadDemo,
}: AskMediLensChatProps) {
  const { language, setLanguage, t } = useLanguage();
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const languageOptions: Array<{ id: SupportedLanguage; label: string }> = [
    { id: 'en', label: t.common.english },
    { id: 'te', label: t.common.telugu },
    { id: 'hi', label: t.common.hindi },
  ];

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
    const focusName = flagged?.testName || report.parameters[0]?.testName || 'Hb';
    return t.chat.buildSuggestions(focusName);
  }, [report, t]);

  if (!report) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-2xl mx-auto my-8">
        <div className="w-12 h-12 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#173B67] mx-auto mb-4">
          <MessageSquareText className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-[#172B4D]">{t.chat.emptyTitle}</h2>
        <p className="text-sm text-[#718096] mt-2 max-w-md mx-auto leading-relaxed">
          {t.chat.emptyBody}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-xl transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t.dashboard.uploadLabReport}</span>
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#173B67] bg-[#F6F9FC] hover:bg-sky-50 border border-slate-200 hover:border-[#4DA8DA] rounded-xl transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#20B8C5]" />
            <span>{t.common.loadSampleDemo}</span>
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

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
        errorCategory?: keyof typeof t.errors;
      };
      if (!response.ok || !data.reply) {
        const localized =
          data.errorCategory && t.errors[data.errorCategory]
            ? t.errors[data.errorCategory]
            : data.error || t.errors.unknown_upstream;
        throw new Error(localized);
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
        err instanceof TypeError
          ? t.errors.network_failure
          : err instanceof Error
            ? err.message
            : t.errors.unknown_upstream;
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
    <div className="bg-white rounded-2xl border border-slate-200 flex flex-col h-[calc(100vh-11rem)] min-h-[560px]">
      {/* Chat Header with Report Context Indicator, Language Selector, and Clear Chat */}
      <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#172B4D]">{t.chat.headerTitle}</h2>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#718096] mt-1 min-w-0">
            <FileText className="w-3.5 h-3.5 text-[#4DA8DA] shrink-0" />
            <span className="truncate">
              {t.chat.contextPrefix}:{' '}
              <strong className="text-[#172B4D]">{report.reportTitle}</strong> ·{' '}
              {report.parameters.length} {t.workspace.parametersSuffix}
              {report.isSampleDemo ? ` · ${t.chat.demoTag}` : ''}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Assistant Language Selector */}
          <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#F6F9FC] border border-slate-200 rounded-lg">
            <Globe className="w-3.5 h-3.5 text-[#718096]" />
            {languageOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isTranslating || isSending}
                onClick={() => setLanguage(opt.id)}
                className={`px-2 py-0.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  language === opt.id
                    ? 'bg-[#173B67] text-white'
                    : 'text-[#718096] hover:text-[#172B4D]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onUpdateMessages([]);
                setChatError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#172B4D] bg-[#F6F9FC] hover:bg-slate-200/70 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.chat.clearChat}</span>
            </button>
          )}
        </div>
      </div>

      {/* Safety Notice */}
      <div className="px-5 py-2.5 bg-[#F6F9FC] border-b border-slate-200 flex items-center gap-2 text-xs text-[#718096]">
        <ShieldAlert className="w-4 h-4 text-[#4DA8DA] shrink-0" />
        <span>{t.chat.safetyNotice}</span>
      </div>

      {/* Messages Viewport */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="max-w-xl mx-auto py-8 text-center">
            <p className="text-base font-bold text-[#172B4D]">{t.chat.starterTitle}</p>
            <p className="text-xs text-[#718096] mt-1">{t.chat.starterSubtitle}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendQuestion(q)}
                  disabled={isSending}
                  className="px-3.5 py-2 text-xs font-medium text-[#172B4D] bg-[#F6F9FC] hover:bg-sky-50 border border-slate-200 hover:border-[#4DA8DA] rounded-xl transition-colors cursor-pointer text-left"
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
                      ? 'bg-[#173B67] text-white'
                      : 'bg-[#F6F9FC] border border-slate-200 text-[#172B4D]'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-[#F6F9FC] border border-slate-200 text-xs font-medium text-[#718096] inline-flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#20B8C5] typing-dot"
                      style={{ animationDelay: '0ms' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#4DA8DA] typing-dot"
                      style={{ animationDelay: '160ms' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#173B67] typing-dot"
                      style={{ animationDelay: '320ms' }}
                    />
                  </span>
                  <span>{t.chat.loadingMessage}</span>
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
            <strong>{t.chat.errorPrefix}:</strong> {chatError}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts Bar when conversation already started */}
      {messages.length > 0 && (
        <div className="px-5 py-2.5 border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
          {suggestedQuestions.slice(0, 4).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendQuestion(q)}
              disabled={isSending}
              className="px-3 py-1 text-xs font-medium text-[#172B4D] bg-[#F6F9FC] hover:bg-sky-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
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
          placeholder={t.chat.inputPlaceholder}
          disabled={isSending}
          className="flex-1 px-4 py-2.5 text-sm bg-[#F6F9FC] border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4DA8DA] disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{t.chat.sendButton}</span>
        </button>
      </form>
    </div>
  );
}
