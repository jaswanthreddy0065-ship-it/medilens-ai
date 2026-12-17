import { useCallback, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { WorkspaceLayout, type WorkspaceTab } from './components/WorkspaceLayout';
import { getSampleDemoReport } from './data/sampleReport';
import type {
  AnalysisHistoryItem,
  AnalyzedReport,
  ChatMessage,
  SupportedLanguage,
} from './types/medical';

export default function App() {
  const [view, setView] = useState<'landing' | 'workspace'>('landing');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  // Session-only in-memory storage (never persisted permanently)
  const [reportsById, setReportsById] = useState<Record<string, AnalyzedReport>>({});
  const [translationCache, setTranslationCache] = useState<Record<string, AnalyzedReport>>({});
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [chatByReportId, setChatByReportId] = useState<Record<string, ChatMessage[]>>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const activeReport = activeReportId ? reportsById[activeReportId] ?? null : null;

  const history: AnalysisHistoryItem[] = Object.values(reportsById)
    .sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime())
    .map((r) => ({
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

      if (!activeReport) return;

      if (activeReport.isSampleDemo) {
        const localizedDemo = getSampleDemoReport(nextLang);
        setReportsById((prev) => ({ ...prev, [localizedDemo.id]: localizedDemo }));
        setActiveReportId(localizedDemo.id);
        return;
      }

      if (activeReport.language === nextLang) return;

      const cacheKey = `${activeReport.id}:${nextLang}`;
      const cached = translationCache[cacheKey];
      if (cached) {
        setReportsById((prev) => ({ ...prev, [cached.id]: cached }));
        return;
      }

      setIsTranslating(true);
      try {
        const response = await fetch('/api/translate-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            report: activeReport,
            targetLanguage: nextLang,
          }),
        });
        const data = (await response.json()) as {
          report?: AnalyzedReport;
          error?: string;
        };
        if (!response.ok || !data.report) {
          throw new Error(data.error || 'Could not translate report explanations.');
        }

        const translated = data.report;
        setTranslationCache((prev) => ({ ...prev, [cacheKey]: translated }));
        setReportsById((prev) => ({ ...prev, [translated.id]: translated }));
      } catch (err: unknown) {
        setTranslationError(
          err instanceof Error
            ? err.message
            : 'Unable to translate report explanations right now.',
        );
      } finally {
        setIsTranslating(false);
      }
    },
    [activeReport, translationCache],
  );

  const handleSelectHistoryItem = useCallback(
    (id: string) => {
      const found = reportsById[id];
      if (found) {
        setActiveReportId(id);
        setLanguage(found.language);
        setActiveTab('analysis');
      }
    },
    [reportsById],
  );

  const handleClearSession = useCallback(() => {
    setReportsById({});
    setTranslationCache({});
    setChatByReportId({});
    setActiveReportId(null);
    setTranslationError(null);
    setActiveTab('dashboard');
  }, []);

  if (view === 'landing') {
    return (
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
    );
  }

  const activeChatMessages = activeReportId ? chatByReportId[activeReportId] ?? [] : [];

  return (
    <WorkspaceLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackToLanding={() => setView('landing')}
      language={language}
      onChangeLanguage={(lang) => {
        void handleChangeLanguage(lang);
      }}
      activeReport={activeReport}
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
    />
  );
}
