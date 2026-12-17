import { useCallback, useEffect, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { WorkspaceLayout, type WorkspaceTab } from './components/WorkspaceLayout';
import { LanguageProvider } from './context/LanguageContext';
import { getSampleDemoReport } from './data/sampleReport';
import { TRANSLATIONS } from './i18n/translations';
import type {
  AnalysisHistoryItem,
  AnalyzedReport,
  ChatMessage,
  SupportedLanguage,
} from './types/medical';

const PREF_VIEW_MODE_KEY = 'medilens_pref_view_mode';
const PREF_SHOW_TIPS_KEY = 'medilens_pref_show_tips';

export default function App() {
  const [view, setView] = useState<'landing' | 'workspace'>('landing');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  const [defaultViewMode, setDefaultViewMode] = useState<'cards' | 'table'>(() => {
    try {
      const saved = localStorage.getItem(PREF_VIEW_MODE_KEY);
      return saved === 'table' ? 'table' : 'cards';
    } catch {
      return 'cards';
    }
  });

  const [showContextTips, setShowContextTips] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(PREF_SHOW_TIPS_KEY);
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(PREF_VIEW_MODE_KEY, defaultViewMode);
    } catch {
      // Ignore storage availability issues
    }
  }, [defaultViewMode]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_SHOW_TIPS_KEY, String(showContextTips));
    } catch {
      // Ignore storage availability issues
    }
  }, [showContextTips]);

  // Session-only in-memory storage (never persisted permanently)
  const [reportsById, setReportsById] = useState<Record<string, AnalyzedReport>>({});
  const [translationCache, setTranslationCache] = useState<Record<string, AnalyzedReport>>({});
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [chatByReportId, setChatByReportId] = useState<Record<string, ChatMessage[]>>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const activeReport = activeReportId ? reportsById[activeReportId] ?? null : null;
  const allReports = Object.values(reportsById).sort(
    (a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime(),
  );

  const history: AnalysisHistoryItem[] = allReports.map((r) => ({
    id: r.id,
    reportTitle: r.reportTitle,
    fileName: r.fileName,
    analyzedAt: r.analyzedAt,
    parameterCount: r.parameters.length,
    outOfRangeCount: r.parameters.filter(
      (p) => p.status === 'above_range' || p.status === 'below_range',
    ).length,
    isSampleDemo: r.isSampleDemo,
    language: r.language,
  }));

  const translateReportIfNeeded = useCallback(
    async (report: AnalyzedReport, nextLang: SupportedLanguage) => {
      if (report.isSampleDemo) {
        const localizedDemo = getSampleDemoReport(nextLang);
        setReportsById((prev) => ({ ...prev, 'sample-demo-report': localizedDemo }));
        return;
      }

      if (report.language === nextLang) return;

      const cacheKey = `${report.id}:${nextLang}`;
      const cached = translationCache[cacheKey];
      if (cached) {
        setReportsById((prev) => ({ ...prev, [cached.id]: cached }));
        return;
      }

      setIsTranslating(true);
      setTranslationError(null);
      try {
        const response = await fetch('/api/translate-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            report,
            targetLanguage: nextLang,
          }),
        });
        const data = (await response.json()) as {
          report?: AnalyzedReport;
          error?: string;
        };
        if (!response.ok || !data.report) {
          throw new Error(data.error || TRANSLATIONS[nextLang].errors.unknown_upstream);
        }

        const translated = data.report;
        setTranslationCache((prev) => ({ ...prev, [cacheKey]: translated }));
        setReportsById((prev) => ({ ...prev, [translated.id]: translated }));
      } catch (err: unknown) {
        setTranslationError(
          err instanceof TypeError
            ? TRANSLATIONS[nextLang].errors.network_failure
            : err instanceof Error
              ? err.message
              : TRANSLATIONS[nextLang].errors.unknown_upstream,
        );
      } finally {
        setIsTranslating(false);
      }
    },
    [translationCache],
  );

  const handleAnalysisComplete = useCallback((report: AnalyzedReport) => {
    setTranslationError(null);
    setReportsById((prev) => ({ ...prev, [report.id]: report }));
    setTranslationCache((prev) => ({
      ...prev,
      [`${report.id}:${report.language}`]: report,
    }));
    setActiveReportId(report.id);
    setView('workspace');
    setActiveTab('analysis');
  }, []);

  const handleLoadDemo = useCallback(() => {
    setTranslationError(null);
    const demo = getSampleDemoReport(language);
    setReportsById((prev) => ({ ...prev, [demo.id]: demo }));
    setTranslationCache((prev) => ({
      ...prev,
      [`${demo.id}:${language}`]: demo,
    }));
    setActiveReportId(demo.id);
    setView('workspace');
    setActiveTab('analysis');
  }, [language]);

  const handleChangeLanguage = useCallback(
    async (nextLang: SupportedLanguage) => {
      setLanguage(nextLang);
      setTranslationError(null);

      // Keep sample demo localized in state whenever it exists in session
      setReportsById((prev) => {
        if (!prev['sample-demo-report']) return prev;
        return {
          ...prev,
          'sample-demo-report': getSampleDemoReport(nextLang),
        };
      });

      if (!activeReport || activeReport.isSampleDemo || activeReport.language === nextLang) {
        return;
      }

      await translateReportIfNeeded(activeReport, nextLang);
    },
    [activeReport, translateReportIfNeeded],
  );

  const handleSelectHistoryItem = useCallback(
    (id: string, targetTab: 'analysis' | 'chat' = 'analysis') => {
      const found = reportsById[id];
      if (found) {
        setActiveReportId(id);
        setActiveTab(targetTab);
        if (found.language !== language) {
          void translateReportIfNeeded(found, language);
        }
      }
    },
    [reportsById, language, translateReportIfNeeded],
  );

  const handleClearSession = useCallback(() => {
    setReportsById({});
    setTranslationCache({});
    setChatByReportId({});
    setActiveReportId(null);
    setTranslationError(null);
    setActiveTab('dashboard');
  }, []);

  const activeChatMessages = activeReportId ? chatByReportId[activeReportId] ?? [] : [];

  return (
    <LanguageProvider
      language={language}
      onChangeLanguage={(lang) => {
        void handleChangeLanguage(lang);
      }}
    >
      {view === 'landing' ? (
        <LandingPage
          onStartAnalyze={() => {
            setView('workspace');
            setActiveTab('upload');
          }}
          onLoadDemo={handleLoadDemo}
          onOpenDashboard={() => {
            setView('workspace');
            setActiveTab('dashboard');
          }}
        />
      ) : (
        <WorkspaceLayout
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onBackToLanding={() => setView('landing')}
          activeReport={activeReport}
          allReports={allReports}
          history={history}
          onAnalysisComplete={handleAnalysisComplete}
          onLoadDemo={handleLoadDemo}
          onSelectHistoryItem={handleSelectHistoryItem}
          onClearSession={handleClearSession}
          isTranslating={isTranslating}
          translationError={translationError}
          chatMessages={activeChatMessages}
          onUpdateChatMessages={(next) => {
            if (!activeReportId) return;
            setChatByReportId((prev) => ({ ...prev, [activeReportId]: next }));
          }}
          defaultViewMode={defaultViewMode}
          onChangeDefaultViewMode={setDefaultViewMode}
          showContextTips={showContextTips}
          onToggleShowContextTips={() => setShowContextTips((prev) => !prev)}
        />
      )}
    </LanguageProvider>
  );
}
