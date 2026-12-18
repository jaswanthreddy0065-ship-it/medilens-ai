import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Send,
  ShieldAlert,
  Stethoscope,
  Upload,
  Sparkles,
  RotateCcw,
  Globe,
  FileText,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type {
  AnalyzedReport,
  ChatMessage,
  MedicationScheduleItem,
  PatientHealthResume,
  SupportedLanguage,
} from '../types/medical';

interface AskMediLensChatProps {
  report: AnalyzedReport | null;
  healthResume?: PatientHealthResume;
  medications?: MedicationScheduleItem[];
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
  healthResume,
  medications = [],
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

  const hasResumeVitals = Boolean(
    healthResume &&
      (healthResume.age !== null ||
        healthResume.spo2Percent !== null ||
        healthResume.bpSystolic !== null ||
        healthResume.weightKg !== null),
  );
  const hasAnyContext = Boolean(report || medications.length > 0 || hasResumeVitals);

  const suggestedQuestions = useMemo(() => {
    if (report) {
      const flagged = report.parameters.find(
        (p) => p.status === 'above_range' || p.status === 'below_range',
      );
      const focusName = flagged?.testName || report.parameters[0]?.testName || 'Hb';
      return t.chat.buildSuggestions(focusName);
    }
    if (medications.length > 0) {
      return t.chat.buildSuggestions(medications[0].name);
    }
    return t.chat.buildSuggestions('SpO2 / BP');
  }, [report, medications, t]);

  if (!hasAnyContext) {
    return (
      <div className="bg-white rounded-2xl border border-[#DDE7E5] p-10 text-center max-w-2xl mx-auto my-8">
        <div className="w-12 h-12 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mx-auto mb-4">
          <Stethoscope className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-[#0F2927]">{t.chat.emptyTitle}</h2>
        <p className="text-sm text-[#4E6764] mt-2 max-w-md mx-auto leading-relaxed">
          {t.chat.emptyBody}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t.dashboard.uploadLabReport}</span>
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B4F4A] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] hover:border-[#0E8A7D] rounded-xl transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#0E8A7D]" />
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
          report: report ?? undefined,
          healthResume: hasResumeVitals ? healthResume : undefined,
          medications: medications.length > 0 ? medications : undefined,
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
    <div className="bg-white rounded-2xl border border-[#DDE7E5] flex flex-col h-[calc(100vh-11rem)] min-h-[560px]">
      {/* Chat Header */}
      <div className="p-5 border-b border-[#DDE7E5] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#0F2927]">{t.chat.headerTitle}</h2>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#4E6764] mt-1 min-w-0">
            <FileText className="w-3.5 h-3.5 text-[#0E8A7D] shrink-0" />
            <span className="truncate">
              {report ? (
                <>
                  {t.chat.contextPrefix}:{' '}
                  <strong className="text-[#0F2927]">{report.reportTitle}</strong> ·{' '}
                  {report.parameters.length} {t.workspace.parametersSuffix}
                  {report.isSampleDemo ? ` · ${t.chat.demoTag}` : ''}
                </>
              ) : (
                <>
                  {t.chat.contextPrefix}:{' '}
                  <strong className="text-[#0F2927]">
                    {medications.length > 0
                      ? t.workspace.titlePrescriptions
                      : t.workspace.titleHealthResume}
                  </strong>
                </>
              )}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#F4F8F7] border border-[#DDE7E5] rounded-lg">
            <Globe className="w-3.5 h-3.5 text-[#4E6764]" />
            {languageOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isTranslating || isSending}
                onClick={() => setLanguage(opt.id)}
                className={`px-2 py-0.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  language === opt.id
                    ? 'bg-[#0B4F4A] text-white'
                    : 'text-[#4E6764] hover:text-[#0F2927]'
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F2927] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.chat.clearChat}</span>
            </button>
          )}
        </div>
      </div>

      {/* Safety Notice */}
      <div className="px-5 py-2.5 bg-[#EAF4F2]/60 border-b border-[#DDE7E5] flex items-center gap-2 text-xs text-[#4E6764]">
        <ShieldAlert className="w-4 h-4 text-[#0E8A7D] shrink-0" />
        <span>{t.chat.safetyNotice}</span>
      </div>

      {/* Messages Viewport */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="max-w-xl mx-auto py-8 text-center">
            <p className="text-base font-bold text-[#0F2927]">{t.chat.starterTitle}</p>
            <p className="text-xs text-[#4E6764] mt-1">{t.chat.starterSubtitle}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendQuestion(q)}
                  disabled={isSending}
                  className="px-3.5 py-2 text-xs font-medium text-[#0F2927] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] hover:border-[#0E8A7D] rounded-xl transition-colors cursor-pointer text-left"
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
                      ? 'bg-[#0B4F4A] text-white'
                      : 'bg-[#F4F8F7] border border-[#DDE7E5] text-[#0F2927]'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-[#F4F8F7] border border-[#DDE7E5] text-xs font-medium text-[#4E6764] inline-flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#14B8A6] typing-dot"
                      style={{ animationDelay: '0ms' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#0E8A7D] typing-dot"
                      style={{ animationDelay: '160ms' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#0B4F4A] typing-dot"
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

      {/* Quick Prompts Bar */}
      {messages.length > 0 && (
        <div className="px-5 py-2.5 border-t border-[#DDE7E5]/80 flex items-center gap-2 overflow-x-auto">
          {suggestedQuestions.slice(0, 4).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendQuestion(q)}
              disabled={isSending}
              className="px-3 py-1 text-xs font-medium text-[#0F2927] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-[#DDE7E5] flex items-center gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.chat.inputPlaceholder}
          disabled={isSending}
          className="flex-1 px-4 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{t.chat.sendButton}</span>
        </button>
      </form>
    </div>
  );
}
