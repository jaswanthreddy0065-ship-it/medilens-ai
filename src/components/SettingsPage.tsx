import { useState } from 'react';
import {
  Globe,
  Check,
  ShieldCheck,
  Lock,
  EyeOff,
  Trash2,
  LayoutGrid,
  Table as TableIcon,
  SlidersHorizontal,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { SupportedLanguage } from '../types/medical';

interface SettingsPageProps {
  defaultViewMode: 'cards' | 'table';
  onChangeDefaultViewMode: (mode: 'cards' | 'table') => void;
  showContextTips: boolean;
  onToggleShowContextTips: () => void;
  hasSessionData: boolean;
  onClearSession: () => void;
  isTranslating: boolean;
}

export function SettingsPage({
  defaultViewMode,
  onChangeDefaultViewMode,
  showContextTips,
  onToggleShowContextTips,
  hasSessionData,
  onClearSession,
  isTranslating,
}: SettingsPageProps) {
  const { language, setLanguage, t } = useLanguage();
  const [clearedNotice, setClearedNotice] = useState(false);

  const languageCards: Array<{
    id: SupportedLanguage;
    title: string;
    subtitle: string;
  }> = [
    { id: 'en', title: t.common.english, subtitle: t.settings.enDesc },
    { id: 'te', title: t.common.telugu, subtitle: t.settings.teDesc },
    { id: 'hi', title: t.common.hindi, subtitle: t.settings.hiDesc },
  ];

  const handleClear = () => {
    onClearSession();
    setClearedNotice(true);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-xl sm:text-2xl font-bold text-[#172B4D]">{t.settings.headerTitle}</h2>
        <p className="text-sm text-[#718096] mt-1">{t.settings.headerSubtitle}</p>
      </div>

      {/* Language Selection */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#173B67] shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#172B4D]">{t.settings.languageTitle}</h3>
            <p className="text-sm text-[#718096] mt-0.5 leading-relaxed">
              {t.settings.languageBody}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {languageCards.map((opt) => {
            const selected = language === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={isTranslating}
                onClick={() => setLanguage(opt.id)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  selected
                    ? 'border-[#173B67] bg-[#F6F9FC] ring-1 ring-[#173B67]'
                    : 'border-slate-200 bg-white hover:border-[#4DA8DA]'
                } disabled:opacity-60`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold text-[#172B4D]">{opt.title}</span>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                      selected
                        ? 'bg-[#173B67] border-[#173B67] text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                  </span>
                </div>
                <p className="text-xs text-[#718096] leading-relaxed">{opt.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Application Preferences */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#4DA8DA] shrink-0">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#172B4D]">{t.settings.appPrefsTitle}</h3>
            <p className="text-sm text-[#718096] mt-0.5">{t.settings.appPrefsBody}</p>
          </div>
        </div>

        <div className="divide-y divide-slate-200 border-t border-slate-200">
          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#172B4D]">{t.settings.defaultViewLabel}</p>
              <p className="text-xs text-[#718096] mt-0.5">{t.settings.defaultViewDesc}</p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-[#F6F9FC] border border-slate-200 rounded-lg shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => onChangeDefaultViewMode('cards')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  defaultViewMode === 'cards'
                    ? 'bg-[#173B67] text-white'
                    : 'text-[#718096] hover:text-[#172B4D]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{t.settings.viewCards}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeDefaultViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  defaultViewMode === 'table'
                    ? 'bg-[#173B67] text-white'
                    : 'text-[#718096] hover:text-[#172B4D]'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>{t.settings.viewTable}</span>
              </button>
            </div>
          </div>

          <div className="py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#172B4D]">{t.settings.showTipsLabel}</p>
              <p className="text-xs text-[#718096] mt-0.5">{t.settings.showTipsDesc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showContextTips}
              onClick={onToggleShowContextTips}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8DA] ${
                showContextTips ? 'bg-[#20B8C5]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  showContextTips ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Privacy Information */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#20B8C5] shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#172B4D]">{t.settings.privacyTitle}</h3>
            <p className="text-sm text-[#718096] mt-0.5">{t.settings.privacyBody}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#F6F9FC] border border-slate-200/80">
            <ShieldCheck className="w-4 h-4 text-[#173B67] mb-2" />
            <p className="text-sm font-semibold text-[#172B4D]">{t.settings.privacy1Title}</p>
            <p className="text-xs text-[#718096] mt-1 leading-relaxed">{t.settings.privacy1Body}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#F6F9FC] border border-slate-200/80">
            <Lock className="w-4 h-4 text-[#4DA8DA] mb-2" />
            <p className="text-sm font-semibold text-[#172B4D]">{t.settings.privacy2Title}</p>
            <p className="text-xs text-[#718096] mt-1 leading-relaxed">{t.settings.privacy2Body}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#F6F9FC] border border-slate-200/80">
            <EyeOff className="w-4 h-4 text-[#20B8C5] mb-2" />
            <p className="text-sm font-semibold text-[#172B4D]">{t.settings.privacy3Title}</p>
            <p className="text-xs text-[#718096] mt-1 leading-relaxed">{t.settings.privacy3Body}</p>
          </div>
        </div>
      </section>

      {/* Session Data Management */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[#172B4D]">{t.settings.sessionTitle}</h3>
          <p className="text-sm text-[#718096] mt-0.5">{t.settings.sessionBody}</p>
          {clearedNotice && (
            <p className="text-xs font-semibold text-emerald-700 mt-2">
              {t.settings.sessionClearedNotice}
            </p>
          )}
          {!hasSessionData && !clearedNotice && (
            <p className="text-xs text-[#718096] mt-2">{t.settings.sessionEmptyNote}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleClear}
          disabled={!hasSessionData}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#172B4D] bg-[#F6F9FC] hover:bg-slate-200/70 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          <span>{t.common.clearSessionData}</span>
        </button>
      </section>
    </div>
  );
}
