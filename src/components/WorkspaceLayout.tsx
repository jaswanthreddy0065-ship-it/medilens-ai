import { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Upload,
  FolderHeart,
  BarChart3,
  MessageSquareText,
  Settings,
  Globe,
  Menu,
  X,
  ArrowLeft,
  Trash2,
  FileText,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ReportUploadCard } from './ReportUploadCard';
import { VisualDashboard } from './VisualDashboard';
import { AskMediLensChat } from './AskMediLensChat';
import { SettingsPage } from './SettingsPage';
import { useLanguage } from '../context/LanguageContext';
import type {
  AnalysisHistoryItem,
  AnalyzedReport,
  ChatMessage,
  SupportedLanguage,
} from '../types/medical';

export type WorkspaceTab = 'dashboard' | 'upload' | 'reports' | 'analysis' | 'chat' | 'settings';

interface WorkspaceLayoutProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onBackToLanding: () => void;
  activeReport: AnalyzedReport | null;
  allReports: AnalyzedReport[];
  history: AnalysisHistoryItem[];
  onAnalysisComplete: (report: AnalyzedReport) => void;
  onLoadDemo: () => void;
  onSelectHistoryItem: (id: string, targetTab?: 'analysis' | 'chat') => void;
  onClearSession: () => void;
  isTranslating: boolean;
  translationError: string | null;
  chatMessages: ChatMessage[];
  onUpdateChatMessages: (next: ChatMessage[]) => void;
  defaultViewMode: 'cards' | 'table';
  onChangeDefaultViewMode: (mode: 'cards' | 'table') => void;
  showContextTips: boolean;
  onToggleShowContextTips: () => void;
}

export function WorkspaceLayout({
  activeTab,
  onSelectTab,
  onBackToLanding,
  activeReport,
  allReports,
  history,
  onAnalysisComplete,
  onLoadDemo,
  onSelectHistoryItem,
  onClearSession,
  isTranslating,
  translationError,
  chatMessages,
  onUpdateChatMessages,
  defaultViewMode,
  onChangeDefaultViewMode,
  showContextTips,
  onToggleShowContextTips,
}: WorkspaceLayoutProps) {
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prefillChat, setPrefillChat] = useState<string | null>(null);

  const languageOptions: Array<{ id: SupportedLanguage; label: string }> = [
    { id: 'en', label: t.common.english },
    { id: 'te', label: t.common.telugu },
    { id: 'hi', label: t.common.hindi },
  ];

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof LayoutDashboard;
    matches?: WorkspaceTab[];
  }> = [
    { id: 'dashboard', label: t.workspace.navOverview, icon: LayoutDashboard },
    { id: 'upload', label: t.workspace.navAnalyzeReport, icon: Upload },
    {
      id: 'reports',
      label: t.workspace.navMyReports,
      icon: FolderHeart,
      matches: ['reports', 'analysis'],
    },
    { id: 'chat', label: t.workspace.navAssistant, icon: MessageSquareText },
    { id: 'settings', label: t.workspace.navSettings, icon: Settings },
  ];

  const handleOpenChatWithPrefill = (prefill?: string) => {
    if (prefill) {
      setPrefillChat(prefill);
    }
    onSelectTab('chat');
  };

  const tabTitles: Record<WorkspaceTab, string> = {
    dashboard: t.workspace.titleOverview,
    upload: t.workspace.titleUpload,
    reports: t.workspace.titleReports,
    analysis: t.workspace.titleAnalysis,
    chat: t.workspace.titleChat,
    settings: t.workspace.titleSettings,
  };

  const sessionStats = useMemo(() => {
    let totalParams = 0;
    let withinCount = 0;
    let outsideCount = 0;

    for (const r of allReports) {
      totalParams += r.parameters.length;
      for (const p of r.parameters) {
        if (p.status === 'within_range') withinCount += 1;
        if (p.status === 'above_range' || p.status === 'below_range') outsideCount += 1;
      }
    }

    return {
      reportsCount: allReports.length,
      totalParams,
      withinCount,
      outsideCount,
    };
  }, [allReports]);

  return (
    <div className="min-h-screen bg-[#F6F9FC] text-[#172B4D] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-20">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8DA] rounded-md cursor-pointer"
          >
            <BrandLogo />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.matches ? item.matches.includes(activeTab) : activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#173B67] text-white'
                    : 'text-[#718096] hover:bg-[#F6F9FC] hover:text-[#172B4D]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="p-3.5 rounded-xl bg-[#F6F9FC] border border-slate-200 text-xs text-[#718096]">
            <div className="flex items-center gap-1.5 font-semibold text-[#172B4D] mb-1">
              <ShieldCheck className="w-4 h-4 text-[#20B8C5] shrink-0" />
              <span>{t.workspace.privacyTitle}</span>
            </div>
            <p className="leading-relaxed">{t.workspace.privacyBody}</p>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearSession}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#172B4D] bg-white hover:bg-[#F6F9FC] border border-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.common.clearSessionData}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackToLanding}
            className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#718096] hover:text-[#173B67] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.common.backToHome}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#172B4D]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200 z-50">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={t.common.closeNavigation}
                className="p-1.5 text-[#718096] hover:text-[#172B4D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.matches ? item.matches.includes(activeTab) : activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#173B67] text-white'
                        : 'text-[#718096] hover:bg-[#F6F9FC] hover:text-[#172B4D]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-2">
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClearSession();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#172B4D] bg-white hover:bg-[#F6F9FC] border border-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.common.clearSessionData}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onBackToLanding();
                }}
                className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#718096] hover:text-[#173B67]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.common.backToHome}</span>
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
              aria-label={t.common.openNavigation}
              className="lg:hidden p-2 text-[#718096] hover:text-[#172B4D] rounded-lg hover:bg-[#F6F9FC]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0 text-sm">
              <span className="hidden sm:inline text-[#718096] font-medium whitespace-nowrap">
                {t.workspace.breadcrumbRoot}
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              {activeTab === 'analysis' && (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectTab('reports')}
                    className="hidden sm:inline text-[#718096] hover:text-[#173B67] font-medium whitespace-nowrap cursor-pointer"
                  >
                    {t.workspace.navMyReports}
                  </button>
                  <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <h1 className="text-base sm:text-lg font-bold text-[#172B4D] truncate">
                {tabTitles[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Language Selector */}
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#718096] hidden md:block" />
              <div
                role="group"
                aria-label={t.common.languageLabel}
                className="flex items-center gap-1 p-1 bg-[#F6F9FC] border border-slate-200 rounded-lg"
              >
                {languageOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguage(opt.id)}
                    disabled={isTranslating}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      language === opt.id
                        ? 'bg-[#173B67] text-white'
                        : 'text-[#718096] hover:text-[#172B4D]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTab !== 'upload' && (
              <button
                type="button"
                onClick={() => onSelectTab('upload')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.common.uploadReport}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* PAGE 2: OVERVIEW DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Welcome Heading */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#4DA8DA]">{t.workspace.workspaceKicker}</p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172B4D] mt-1">
                    {t.workspace.welcomeTitle}
                  </h2>
                  <p className="text-sm text-[#718096] mt-1 max-w-2xl">
                    {t.workspace.welcomeSubtitle}
                  </p>
                </div>
                {activeReport && (
                  <button
                    type="button"
                    onClick={() => onSelectTab('analysis')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.workspace.openActiveAnalysis}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Analysis Statistics Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <p className="text-xs font-medium text-[#718096]">{t.workspace.statReportsLabel}</p>
                  <p className="mt-2 text-3xl font-bold text-[#172B4D] font-mono tabular-nums">
                    {sessionStats.reportsCount}
                  </p>
                  <p className="mt-1 text-xs text-[#718096]">{t.workspace.statReportsSub}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <p className="text-xs font-medium text-[#718096]">
                    {t.workspace.statParametersLabel}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#173B67] font-mono tabular-nums">
                    {sessionStats.totalParams}
                  </p>
                  <p className="mt-1 text-xs text-[#718096]">{t.workspace.statParametersSub}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
                    <span>{t.workspace.statWithinLabel}</span>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="mt-2 text-3xl font-bold text-emerald-700 font-mono tabular-nums">
                    {sessionStats.withinCount}
                  </p>
                  <p className="mt-1 text-xs text-[#718096]">{t.workspace.statWithinSub}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-amber-700">
                    <span>{t.workspace.statOutsideLabel}</span>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="mt-2 text-3xl font-bold text-amber-700 font-mono tabular-nums">
                    {sessionStats.outsideCount}
                  </p>
                  <p className="mt-1 text-xs text-[#718096]">{t.workspace.statOutsideSub}</p>
                </div>
              </div>

              {/* Upload Report Card + Recent Reports Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7">
                  <ReportUploadCard
                    onAnalysisComplete={onAnalysisComplete}
                    onLoadDemo={onLoadDemo}
                    compact
                  />
                </div>

                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-bold text-[#172B4D]">
                      {t.workspace.recentAnalysesTitle}
                    </h3>
                    <span className="text-xs text-[#718096]">{t.workspace.recentClearedNote}</span>
                  </div>

                  {history.length === 0 ? (
                    <div className="py-8 text-center bg-[#F6F9FC] rounded-xl border border-slate-200 px-4">
                      <FileText className="w-8 h-8 text-[#4DA8DA] mx-auto mb-2" />
                      <p className="text-sm font-semibold text-[#172B4D]">
                        {t.workspace.noRecentTitle}
                      </p>
                      <p className="text-xs text-[#718096] mt-1 leading-relaxed">
                        {t.workspace.noRecentBody}
                      </p>
                      <button
                        type="button"
                        onClick={onLoadDemo}
                        className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#173B67] bg-white hover:bg-sky-50 border border-slate-200 hover:border-[#4DA8DA] rounded-lg transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#20B8C5]" />
                        <span>{t.workspace.tryDemoButton}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {history.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectHistoryItem(item.id, 'analysis')}
                          className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F6F9FC] px-2.5 rounded-xl transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#172B4D] truncate">
                              {item.reportTitle}
                            </p>
                            <p className="text-xs text-[#718096] mt-0.5 truncate tabular-nums">
                              {item.fileName} · {item.parameterCount} {t.workspace.parametersSuffix} ·{' '}
                              {item.outOfRangeCount} {t.workspace.outsideRangeSuffix}
                              {item.isSampleDemo ? ` · ${t.workspace.fictionalDemoTag}` : ''}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-[#173B67] whitespace-nowrap shrink-0">
                            {t.common.viewArrow}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div>
                <h3 className="text-sm font-bold text-[#172B4D] mb-3">
                  {t.workspace.quickActionsTitle}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectTab('upload')}
                    className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-[#4DA8DA] text-left transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#173B67] mb-3">
                        <Upload className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-bold text-[#172B4D]">
                        {t.workspace.quickUploadTitle}
                      </h4>
                      <p className="text-sm text-[#718096] mt-1">{t.workspace.quickUploadBody}</p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-[#173B67]">
                      {t.workspace.quickUploadAction}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('analysis')}
                    className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-[#4DA8DA] text-left transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#4DA8DA] mb-3">
                        <BarChart3 className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-bold text-[#172B4D]">
                        {t.workspace.quickAnalysisTitle}
                      </h4>
                      <p className="text-sm text-[#718096] mt-1">{t.workspace.quickAnalysisBody}</p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-[#173B67]">
                      {activeReport ? t.workspace.quickAnalysisOpen : t.workspace.quickAnalysisEmpty}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('chat')}
                    className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-[#20B8C5] text-left transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#20B8C5] mb-3">
                        <MessageSquareText className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-bold text-[#172B4D]">
                        {t.workspace.quickChatTitle}
                      </h4>
                      <p className="text-sm text-[#718096] mt-1">{t.workspace.quickChatBody}</p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-[#173B67]">
                      {t.workspace.quickChatAction}
                    </span>
                  </button>
                </div>
              </div>

              {/* Helpful Information */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="w-4 h-4 text-[#4DA8DA]" />
                  <h3 className="text-base font-bold text-[#172B4D]">
                    {t.workspace.helpfulInfoTitle}
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="pt-3 border-t border-slate-200">
                    <h4 className="text-sm font-semibold text-[#172B4D]">
                      {t.workspace.helpfulCard1Title}
                    </h4>
                    <p className="text-xs text-[#718096] mt-1.5 leading-relaxed">
                      {t.workspace.helpfulCard1Body}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-200">
                    <h4 className="text-sm font-semibold text-[#172B4D]">
                      {t.workspace.helpfulCard2Title}
                    </h4>
                    <p className="text-xs text-[#718096] mt-1.5 leading-relaxed">
                      {t.workspace.helpfulCard2Body}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-200">
                    <h4 className="text-sm font-semibold text-[#172B4D]">
                      {t.workspace.helpfulCard3Title}
                    </h4>
                    <p className="text-xs text-[#718096] mt-1.5 leading-relaxed">
                      {t.workspace.helpfulCard3Body}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAGE 3: REPORT UPLOAD */}
          {activeTab === 'upload' && (
            <div className="max-w-3xl mx-auto">
              <ReportUploadCard
                onAnalysisComplete={onAnalysisComplete}
                onLoadDemo={onLoadDemo}
              />
            </div>
          )}

          {/* MY REPORTS DIRECTORY */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#172B4D]">{t.workspace.titleReports}</h2>
                  <p className="text-sm text-[#718096] mt-1">{t.workspace.myReportsSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('upload')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{t.common.uploadReport}</span>
                </button>
              </div>

              {history.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-2xl mx-auto">
                  <div className="w-12 h-12 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#4DA8DA] mx-auto mb-4">
                    <FolderHeart className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-[#172B4D]">{t.workspace.noRecentTitle}</h3>
                  <p className="text-sm text-[#718096] mt-2 max-w-md mx-auto">
                    {t.workspace.noRecentBody}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectTab('upload')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-xl transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{t.dashboard.uploadLabReport}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onLoadDemo}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#173B67] bg-[#F6F9FC] hover:bg-sky-50 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#20B8C5]" />
                      <span>{t.common.loadSampleDemo}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {history.map((item) => {
                    const isActive = activeReport?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`bg-white rounded-2xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                          isActive ? 'border-[#4DA8DA]' : 'border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-[#718096] tabular-nums">
                            {item.fileName} · {item.parameterCount} {t.workspace.parametersSuffix} ·{' '}
                            {item.outOfRangeCount} {t.workspace.outsideRangeSuffix}
                            {item.isSampleDemo ? ` · ${t.workspace.fictionalDemoTag}` : ''}
                          </p>
                          <h3 className="text-base sm:text-lg font-bold text-[#172B4D] mt-1 truncate">
                            {item.reportTitle}
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSelectHistoryItem(item.id, 'chat')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#172B4D] bg-[#F6F9FC] hover:bg-slate-200/70 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <MessageSquareText className="w-3.5 h-3.5 text-[#20B8C5]" />
                            <span>{t.workspace.askReportButton}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectHistoryItem(item.id, 'analysis')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                            <span>{t.workspace.openReportButton}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PAGE 4: ANALYSIS DASHBOARD */}
          {activeTab === 'analysis' && (
            <VisualDashboard
              report={activeReport}
              isTranslating={isTranslating}
              translationError={translationError}
              defaultViewMode={defaultViewMode}
              showContextTips={showContextTips}
              onGoToUpload={() => onSelectTab('upload')}
              onLoadDemo={onLoadDemo}
              onOpenChat={handleOpenChatWithPrefill}
            />
          )}

          {/* PAGE 5: AI ASSISTANT */}
          {activeTab === 'chat' && (
            <AskMediLensChat
              report={activeReport}
              isTranslating={isTranslating}
              messages={chatMessages}
              onUpdateMessages={onUpdateChatMessages}
              prefillQuestion={prefillChat}
              onClearPrefill={() => setPrefillChat(null)}
              onGoToUpload={() => onSelectTab('upload')}
              onLoadDemo={onLoadDemo}
            />
          )}

          {/* PAGE 6: SETTINGS */}
          {activeTab === 'settings' && (
            <SettingsPage
              defaultViewMode={defaultViewMode}
              onChangeDefaultViewMode={onChangeDefaultViewMode}
              showContextTips={showContextTips}
              onToggleShowContextTips={onToggleShowContextTips}
              hasSessionData={history.length > 0 || chatMessages.length > 0}
              onClearSession={onClearSession}
              isTranslating={isTranslating}
            />
          )}
        </main>
      </div>
    </div>
  );
}
