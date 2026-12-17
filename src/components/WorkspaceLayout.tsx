import { useState } from 'react';
import {
  LayoutDashboard,
  Upload,
  BarChart3,
  MessageSquareText,
  Globe,
  Menu,
  X,
  ArrowLeft,
  Trash2,
  FileText,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ReportUploadCard } from './ReportUploadCard';
import { VisualDashboard } from './VisualDashboard';
import { AskMediLensChat } from './AskMediLensChat';
import type {
  AnalysisHistoryItem,
  AnalyzedReport,
  ChatMessage,
  SupportedLanguage,
} from '../types/medical';

export type WorkspaceTab = 'dashboard' | 'upload' | 'analysis' | 'chat';

interface WorkspaceLayoutProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onBackToLanding: () => void;
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  activeReport: AnalyzedReport | null;
  history: AnalysisHistoryItem[];
  onAnalysisComplete: (report: AnalyzedReport) => void;
  onLoadDemo: () => void;
  onSelectHistoryItem: (id: string) => void;
  onClearSession: () => void;
  isTranslating: boolean;
  translationError: string | null;
  chatMessages: ChatMessage[];
  onUpdateChatMessages: (next: ChatMessage[]) => void;
}

const LANGUAGE_OPTIONS: Array<{ id: SupportedLanguage; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'te', label: 'తెలుగు' },
  { id: 'hi', label: 'हिन्दी' },
];

export function WorkspaceLayout({
  activeTab,
  onSelectTab,
  onBackToLanding,
  language,
  onChangeLanguage,
  activeReport,
  history,
  onAnalysisComplete,
  onLoadDemo,
  onSelectHistoryItem,
  onClearSession,
  isTranslating,
  translationError,
  chatMessages,
  onUpdateChatMessages,
}: WorkspaceLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prefillChat, setPrefillChat] = useState<string | null>(null);

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'upload', label: 'Upload Report', icon: Upload },
    { id: 'analysis', label: 'Visual Analysis', icon: BarChart3 },
    { id: 'chat', label: 'Ask MediLens AI', icon: MessageSquareText },
  ];

  const handleOpenChatWithPrefill = (prefill?: string) => {
    if (prefill) {
      setPrefillChat(prefill);
    }
    onSelectTab('chat');
  };

  const tabTitles: Record<WorkspaceTab, string> = {
    dashboard: 'Workspace Overview',
    upload: 'Medical Report Upload',
    analysis: 'Visual Laboratory Analysis',
    chat: 'Ask MediLens AI Assistant',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-20">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-md cursor-pointer"
          >
            <BrandLogo />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 mb-1">
              <ShieldCheck className="w-4 h-4 text-sky-700" />
              <span>Session-Only Privacy</span>
            </div>
            <p>Reports stay only in active session memory and are cleared on exit.</p>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearSession}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Session Data</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackToLanding}
            className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200 z-50">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onBackToLanding();
                }}
                className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Home</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Workspace Bar */}
        <header className="sticky top-0 z-10 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
              {tabTitles[activeTab]}
            </h1>
          </div>

          {/* Language Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <Globe className="w-4 h-4 text-slate-500 hidden sm:block" />
            <div
              role="group"
              aria-label="Select explanation language"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  disabled={isTranslating}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    language === opt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Welcome Heading */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-sky-700">MediLens AI Workspace</p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
                    Welcome back. Ready to review your lab results?
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Upload a medical report below, explore visual parameter ranges, or ask questions
                    in English, Telugu, or Hindi.
                  </p>
                </div>
                {activeReport && (
                  <button
                    type="button"
                    onClick={() => onSelectTab('analysis')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Active Analysis</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Upload Report Card */}
              <ReportUploadCard
                language={language}
                onAnalysisComplete={onAnalysisComplete}
                onLoadDemo={onLoadDemo}
                compact
              />

              {/* Quick Access & Recent Session Analyses */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-semibold text-slate-900">
                      Recent Session Analyses
                    </h3>
                    <span className="text-xs text-slate-500">Cleared when session ends</span>
                  </div>

                  {history.length === 0 ? (
                    <div className="py-8 text-center bg-slate-50 rounded-xl border border-slate-200 px-4">
                      <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-sm font-medium text-slate-700">
                        No reports analyzed in this session yet
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Upload a PDF/JPG/PNG report above or try the fictional sample demonstration.
                      </p>
                      <button
                        type="button"
                        onClick={onLoadDemo}
                        className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Try Sample Demo</span>
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {history.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectHistoryItem(item.id)}
                          className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {item.reportTitle}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 truncate">
                              {item.fileName} · {item.parameterCount} parameters ·{' '}
                              {item.outOfRangeCount} outside range
                              {item.isSampleDemo ? ' · Fictional Demo' : ''}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-sky-700 whitespace-nowrap shrink-0">
                            View →
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 grid grid-cols-1 gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectTab('analysis')}
                    className="p-6 bg-white rounded-2xl border border-slate-200 hover:border-sky-300 text-left transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 mb-3">
                        <BarChart3 className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Visual Report Analysis
                      </h3>
                      <p className="text-sm text-slate-600 mt-1">
                        Explore charts, reference ranges, simple explanations, and export a PDF
                        summary.
                      </p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-sky-700">
                      {activeReport ? 'Open visual dashboard →' : 'View sample or upload →'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('chat')}
                    className="p-6 bg-white rounded-2xl border border-slate-200 hover:border-sky-300 text-left transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-lg bg-cyan-50 border border-cyan-200 flex items-center justify-center text-cyan-700 mb-3">
                        <MessageSquareText className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Ask MediLens AI Assistant
                      </h3>
                      <p className="text-sm text-slate-600 mt-1">
                        Ask follow-up questions in English, Telugu, or Hindi grounded in your active
                        report.
                      </p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-sky-700">
                      Open conversational assistant →
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'upload' && (
            <div className="max-w-3xl mx-auto">
              <ReportUploadCard
                language={language}
                onAnalysisComplete={onAnalysisComplete}
                onLoadDemo={onLoadDemo}
              />
            </div>
          )}

          {activeTab === 'analysis' && (
            <VisualDashboard
              report={activeReport}
              isTranslating={isTranslating}
              translationError={translationError}
              onGoToUpload={() => onSelectTab('upload')}
              onLoadDemo={onLoadDemo}
              onOpenChat={handleOpenChatWithPrefill}
            />
          )}

          {activeTab === 'chat' && (
            <AskMediLensChat
              report={activeReport}
              language={language}
              messages={chatMessages}
              onUpdateMessages={onUpdateChatMessages}
              prefillQuestion={prefillChat}
              onClearPrefill={() => setPrefillChat(null)}
              onGoToUpload={() => onSelectTab('upload')}
              onLoadDemo={onLoadDemo}
            />
          )}
        </main>
      </div>
    </div>
  );
}
