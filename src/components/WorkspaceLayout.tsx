import { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Upload,
  FolderHeart,
  Activity,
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
  Stethoscope,
  HeartPulse,
  Pill,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ReportUploadCard } from './ReportUploadCard';
import { VisualDashboard } from './VisualDashboard';
import { AskMediLensChat } from './AskMediLensChat';
import { SettingsPage } from './SettingsPage';
import { HealthResumePage } from './HealthResumePage';
import { PrescriptionsAndSchedulePage } from './PrescriptionsAndSchedulePage';
import { PillAlertBanner } from './PillAlertBanner';
import { useLanguage } from '../context/LanguageContext';
import type {
  AnalysisHistoryItem,
  AnalyzedPrescription,
  AnalyzedReport,
  ChatMessage,
  DoseActionStatus,
  DoseLogEntry,
  ExtractedHealthProfile,
  MedicationScheduleItem,
  PatientHealthResume,
  PillAlertSettings,
  SupportedLanguage,
  VitalHistoryEntry,
} from '../types/medical';
import { getTodayScheduledDoses } from '../utils/pillAlerts';

export type WorkspaceTab =
  | 'dashboard'
  | 'upload'
  | 'resume'
  | 'medications'
  | 'reports'
  | 'analysis'
  | 'chat'
  | 'settings';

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
  // Health Resume
  healthResume: PatientHealthResume;
  vitalHistory: VitalHistoryEntry[];
  autoFilledFromDocNotice: boolean;
  onDismissAutoFillNotice: () => void;
  onAutoFillResume: (profile: ExtractedHealthProfile) => number;
  onSaveResume: (next: PatientHealthResume) => void;
  onLogVitals: (entry: VitalHistoryEntry, updatedResume: PatientHealthResume) => void;
  onDeleteVitalEntry: (id: string) => void;
  onResetResume: () => void;
  // Prescriptions & Pill Timetable
  latestPrescription: AnalyzedPrescription | null;
  medications: MedicationScheduleItem[];
  doseLogs: Record<string, DoseLogEntry>;
  alertSettings: PillAlertSettings;
  nowTick: number;
  isTranslatingRx: boolean;
  onPrescriptionAnalyzed: (rx: AnalyzedPrescription) => void;
  onLoadSamplePrescription: () => void;
  onApplyPrescriptionMeds: (meds: MedicationScheduleItem[]) => void;
  onUpsertMedication: (med: MedicationScheduleItem) => void;
  onToggleMedicationActive: (id: string) => void;
  onDeleteMedication: (id: string) => void;
  onDoseAction: (
    medicationId: string,
    scheduledTime: string,
    status: DoseActionStatus | 'reset',
  ) => void;
  onUpdateAlertSettings: (next: PillAlertSettings) => void;
  onRequestBrowserNotifications: () => void;
  browserNotifState: 'granted' | 'denied' | 'default' | 'unsupported';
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
  healthResume,
  vitalHistory,
  autoFilledFromDocNotice,
  onDismissAutoFillNotice,
  onAutoFillResume,
  onSaveResume,
  onLogVitals,
  onDeleteVitalEntry,
  onResetResume,
  latestPrescription,
  medications,
  doseLogs,
  alertSettings,
  nowTick,
  isTranslatingRx,
  onPrescriptionAnalyzed,
  onLoadSamplePrescription,
  onApplyPrescriptionMeds,
  onUpsertMedication,
  onToggleMedicationActive,
  onDeleteMedication,
  onDoseAction,
  onUpdateAlertSettings,
  onRequestBrowserNotifications,
  browserNotifState,
}: WorkspaceLayoutProps) {
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prefillChat, setPrefillChat] = useState<string | null>(null);

  const dueDoses = useMemo(() => {
    if (!alertSettings.alertsEnabled) return [];
    void nowTick;
    return getTodayScheduledDoses(medications, doseLogs, alertSettings, new Date()).filter(
      (d) => d.dueState === 'due_now',
    );
  }, [medications, doseLogs, alertSettings, nowTick]);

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
    badgeCount?: number;
  }> = [
    { id: 'dashboard', label: t.workspace.navOverview, icon: LayoutDashboard },
    { id: 'resume', label: t.workspace.navHealthResume, icon: HeartPulse },
    {
      id: 'medications',
      label: t.workspace.navPrescriptions,
      icon: Pill,
      badgeCount: dueDoses.length,
    },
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
    resume: t.workspace.titleHealthResume,
    medications: t.workspace.titlePrescriptions,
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
    <div className="min-h-screen bg-[#F4F8F7] text-[#0F2927] flex">
      {/* Desktop Clinical Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#DDE7E5] z-20">
        <div className="h-16 px-5 flex items-center border-b border-[#DDE7E5]">
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8A7D] rounded-md cursor-pointer"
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
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0B4F4A] text-white'
                    : 'text-[#4E6764] hover:bg-[#EAF4F2] hover:text-[#0F2927]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badgeCount && item.badgeCount > 0 ? (
                  <span
                    className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                      active ? 'bg-white text-[#0B4F4A]' : 'bg-[#0E8A7D] text-white'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DDE7E5] space-y-3">
          <div className="p-3.5 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5] text-xs text-[#4E6764]">
            <div className="flex items-center gap-1.5 font-semibold text-[#0F2927] mb-1">
              <ShieldCheck className="w-4 h-4 text-[#0E8A7D] shrink-0" />
              <span>{t.workspace.privacyTitle}</span>
            </div>
            <p className="leading-relaxed">{t.workspace.privacyBody}</p>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearSession}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#0F2927] bg-white hover:bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.common.clearSessionData}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackToLanding}
            className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#4E6764] hover:text-[#0B4F4A] cursor-pointer"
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
            className="fixed inset-0 bg-[#0F2927]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-[#DDE7E5] z-50">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#DDE7E5]">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={t.common.closeNavigation}
                className="p-1.5 text-[#4E6764] hover:text-[#0F2927]"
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
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B4F4A] text-white'
                        : 'text-[#4E6764] hover:bg-[#EAF4F2] hover:text-[#0F2927]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badgeCount && item.badgeCount > 0 ? (
                      <span
                        className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                          active ? 'bg-white text-[#0B4F4A]' : 'bg-[#0E8A7D] text-white'
                        }`}
                      >
                        {item.badgeCount}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#DDE7E5] space-y-2">
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClearSession();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#0F2927] bg-white hover:bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl transition-colors cursor-pointer"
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
                className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#4E6764] hover:text-[#0B4F4A]"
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
        <header className="sticky top-0 z-10 h-16 bg-white/95 backdrop-blur-sm border-b border-[#DDE7E5] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.common.openNavigation}
              className="lg:hidden p-2 text-[#4E6764] hover:text-[#0F2927] rounded-lg hover:bg-[#EAF4F2]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0 text-sm">
              <span className="hidden sm:inline text-[#4E6764] font-medium whitespace-nowrap">
                {t.workspace.breadcrumbRoot}
              </span>
              <span className="hidden sm:inline text-[#CBD8D5]" aria-hidden="true">
                /
              </span>
              {activeTab === 'analysis' && (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectTab('reports')}
                    className="hidden sm:inline text-[#4E6764] hover:text-[#0B4F4A] font-medium whitespace-nowrap cursor-pointer"
                  >
                    {t.workspace.navMyReports}
                  </button>
                  <span className="hidden sm:inline text-[#CBD8D5]" aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <h1 className="text-base sm:text-lg font-bold text-[#0F2927] truncate">
                {tabTitles[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Language Selector */}
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#4E6764] hidden md:block" />
              <div
                role="group"
                aria-label={t.common.languageLabel}
                className="flex items-center gap-1 p-1 bg-[#F4F8F7] border border-[#DDE7E5] rounded-lg"
              >
                {languageOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguage(opt.id)}
                    disabled={isTranslating}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      language === opt.id
                        ? 'bg-[#0B4F4A] text-white'
                        : 'text-[#4E6764] hover:text-[#0F2927]'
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
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.common.uploadReport}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <PillAlertBanner
            dueDoses={dueDoses}
            onDoseAction={(medId, timeStr, status) => onDoseAction(medId, timeStr, status)}
            onOpenTimetable={() => onSelectTab('medications')}
          />
          {/* PAGE 2: OVERVIEW DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Welcome Heading */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#0E8A7D]">{t.workspace.workspaceKicker}</p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2927] mt-1">
                    {t.workspace.welcomeTitle}
                  </h2>
                  <p className="text-sm text-[#4E6764] mt-1 max-w-2xl">
                    {t.workspace.welcomeSubtitle}
                  </p>
                </div>
                {activeReport && (
                  <button
                    type="button"
                    onClick={() => onSelectTab('analysis')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.workspace.openActiveAnalysis}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Analysis Statistics Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-[#DDE7E5] p-5">
                  <p className="text-xs font-medium text-[#4E6764]">{t.workspace.statReportsLabel}</p>
                  <p className="mt-2 text-3xl font-bold text-[#0F2927] font-mono tabular-nums">
                    {sessionStats.reportsCount}
                  </p>
                  <p className="mt-1 text-xs text-[#4E6764]">{t.workspace.statReportsSub}</p>
                </div>
                <div className="bg-white rounded-2xl border border-[#DDE7E5] p-5">
                  <p className="text-xs font-medium text-[#4E6764]">
                    {t.workspace.statParametersLabel}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#0B4F4A] font-mono tabular-nums">
                    {sessionStats.totalParams}
                  </p>
                  <p className="mt-1 text-xs text-[#4E6764]">{t.workspace.statParametersSub}</p>
                </div>
                <div className="bg-white rounded-2xl border border-[#DDE7E5] p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
                    <span>{t.workspace.statWithinLabel}</span>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="mt-2 text-3xl font-bold text-emerald-700 font-mono tabular-nums">
                    {sessionStats.withinCount}
                  </p>
                  <p className="mt-1 text-xs text-[#4E6764]">{t.workspace.statWithinSub}</p>
                </div>
                <div className="bg-white rounded-2xl border border-[#DDE7E5] p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-amber-700">
                    <span>{t.workspace.statOutsideLabel}</span>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="mt-2 text-3xl font-bold text-amber-700 font-mono tabular-nums">
                    {sessionStats.outsideCount}
                  </p>
                  <p className="mt-1 text-xs text-[#4E6764]">{t.workspace.statOutsideSub}</p>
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

                <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DDE7E5] p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-bold text-[#0F2927]">
                      {t.workspace.recentAnalysesTitle}
                    </h3>
                    <span className="text-xs text-[#4E6764]">{t.workspace.recentClearedNote}</span>
                  </div>

                  {history.length === 0 ? (
                    <div className="py-8 text-center bg-[#F4F8F7] rounded-xl border border-[#DDE7E5] px-4">
                      <FileText className="w-8 h-8 text-[#0E8A7D] mx-auto mb-2" />
                      <p className="text-sm font-semibold text-[#0F2927]">
                        {t.workspace.noRecentTitle}
                      </p>
                      <p className="text-xs text-[#4E6764] mt-1 leading-relaxed">
                        {t.workspace.noRecentBody}
                      </p>
                      <button
                        type="button"
                        onClick={onLoadDemo}
                        className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B4F4A] bg-white hover:bg-[#EAF4F2] border border-[#DDE7E5] hover:border-[#0E8A7D] rounded-lg transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#0E8A7D]" />
                        <span>{t.workspace.tryDemoButton}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#DDE7E5]">
                      {history.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectHistoryItem(item.id, 'analysis')}
                          className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F4F8F7] px-2.5 rounded-xl transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F2927] truncate">
                              {item.reportTitle}
                            </p>
                            <p className="text-xs text-[#4E6764] mt-0.5 truncate tabular-nums">
                              {item.fileName} · {item.parameterCount} {t.workspace.parametersSuffix} ·{' '}
                              {item.outOfRangeCount} {t.workspace.outsideRangeSuffix}
                              {item.isSampleDemo ? ` · ${t.workspace.fictionalDemoTag}` : ''}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-[#0B4F4A] whitespace-nowrap shrink-0">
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
                <h3 className="text-sm font-bold text-[#0F2927] mb-3">
                  {t.workspace.quickActionsTitle}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectTab('resume')}
                    className="p-5 bg-white rounded-2xl border border-[#DDE7E5] hover:border-[#0E8A7D] text-left transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mb-3">
                        <HeartPulse className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-bold text-[#0F2927]">
                        {t.workspace.navHealthResume}
                      </h4>
                      <p className="text-sm text-[#4E6764] mt-1">
                        {t.resume.headerSubtitle}
                      </p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-[#0B4F4A]">
                      {t.common.viewArrow}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('medications')}
                    className="p-5 bg-white rounded-2xl border border-[#DDE7E5] hover:border-[#0E8A7D] text-left transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0E8A7D] mb-3">
                        <Pill className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-bold text-[#0F2927]">
                        {t.workspace.navPrescriptions}
                      </h4>
                      <p className="text-sm text-[#4E6764] mt-1">
                        {t.medications.uploadCardSubtitle}
                      </p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-[#0B4F4A]">
                      {t.common.viewArrow}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('upload')}
                    className="p-5 bg-white rounded-2xl border border-[#DDE7E5] hover:border-[#0E8A7D] text-left transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mb-3">
                        <Upload className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-bold text-[#0F2927]">
                        {t.workspace.quickUploadTitle}
                      </h4>
                      <p className="text-sm text-[#4E6764] mt-1">{t.workspace.quickUploadBody}</p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-[#0B4F4A]">
                      {t.workspace.quickUploadAction}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('chat')}
                    className="p-5 bg-white rounded-2xl border border-[#DDE7E5] hover:border-[#0E8A7D] text-left transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0E8A7D] mb-3">
                        <MessageSquareText className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-bold text-[#0F2927]">
                        {t.workspace.quickChatTitle}
                      </h4>
                      <p className="text-sm text-[#4E6764] mt-1">{t.workspace.quickChatBody}</p>
                    </div>
                    <span className="mt-4 text-xs font-semibold text-[#0B4F4A]">
                      {t.workspace.quickChatAction}
                    </span>
                  </button>
                </div>
              </div>

              {/* Helpful Clinical Reference Info */}
              <div className="bg-white rounded-2xl border border-[#DDE7E5] p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Stethoscope className="w-4 h-4 text-[#0E8A7D]" />
                  <h3 className="text-base font-bold text-[#0F2927]">
                    {t.workspace.helpfulInfoTitle}
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="pt-3 border-t border-[#DDE7E5]">
                    <h4 className="text-sm font-semibold text-[#0F2927]">
                      {t.workspace.helpfulCard1Title}
                    </h4>
                    <p className="text-xs text-[#4E6764] mt-1.5 leading-relaxed">
                      {t.workspace.helpfulCard1Body}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#DDE7E5]">
                    <h4 className="text-sm font-semibold text-[#0F2927]">
                      {t.workspace.helpfulCard2Title}
                    </h4>
                    <p className="text-xs text-[#4E6764] mt-1.5 leading-relaxed">
                      {t.workspace.helpfulCard2Body}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#DDE7E5]">
                    <h4 className="text-sm font-semibold text-[#0F2927]">
                      {t.workspace.helpfulCard3Title}
                    </h4>
                    <p className="text-xs text-[#4E6764] mt-1.5 leading-relaxed">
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

          {/* PATIENT HEALTH RESUME */}
          {activeTab === 'resume' && (
            <HealthResumePage
              resume={healthResume}
              vitalHistory={vitalHistory}
              autoFilledFromDocNotice={autoFilledFromDocNotice}
              onDismissAutoFillNotice={onDismissAutoFillNotice}
              onAutoFillResume={onAutoFillResume}
              onSaveResume={onSaveResume}
              onLogVitals={onLogVitals}
              onDeleteVitalEntry={onDeleteVitalEntry}
              onResetResume={onResetResume}
            />
          )}

          {/* PRESCRIPTIONS & PILL TIMETABLE */}
          {activeTab === 'medications' && (
            <PrescriptionsAndSchedulePage
              latestPrescription={latestPrescription}
              medications={medications}
              doseLogs={doseLogs}
              alertSettings={alertSettings}
              nowTick={nowTick}
              isTranslatingRx={isTranslatingRx}
              onPrescriptionAnalyzed={onPrescriptionAnalyzed}
              onLoadSamplePrescription={onLoadSamplePrescription}
              onApplyPrescriptionMeds={onApplyPrescriptionMeds}
              onUpsertMedication={onUpsertMedication}
              onToggleMedicationActive={onToggleMedicationActive}
              onDeleteMedication={onDeleteMedication}
              onDoseAction={onDoseAction}
              onUpdateAlertSettings={onUpdateAlertSettings}
              onRequestBrowserNotifications={onRequestBrowserNotifications}
              browserNotifState={browserNotifState}
            />
          )}

          {/* MY REPORTS DIRECTORY */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#DDE7E5] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0F2927]">{t.workspace.titleReports}</h2>
                  <p className="text-sm text-[#4E6764] mt-1">{t.workspace.myReportsSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('upload')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{t.common.uploadReport}</span>
                </button>
              </div>

              {history.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DDE7E5] p-10 text-center max-w-2xl mx-auto">
                  <div className="w-12 h-12 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mx-auto mb-4">
                    <FolderHeart className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F2927]">{t.workspace.noRecentTitle}</h3>
                  <p className="text-sm text-[#4E6764] mt-2 max-w-md mx-auto">
                    {t.workspace.noRecentBody}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectTab('upload')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{t.dashboard.uploadLabReport}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onLoadDemo}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B4F4A] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] rounded-xl transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#0E8A7D]" />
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
                          isActive ? 'border-[#0E8A7D]' : 'border-[#DDE7E5]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-[#4E6764] tabular-nums">
                            {item.fileName} · {item.parameterCount} {t.workspace.parametersSuffix} ·{' '}
                            {item.outOfRangeCount} {t.workspace.outsideRangeSuffix}
                            {item.isSampleDemo ? ` · ${t.workspace.fictionalDemoTag}` : ''}
                          </p>
                          <h3 className="text-base sm:text-lg font-bold text-[#0F2927] mt-1 truncate">
                            {item.reportTitle}
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSelectHistoryItem(item.id, 'chat')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F2927] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <MessageSquareText className="w-3.5 h-3.5 text-[#0E8A7D]" />
                            <span>{t.workspace.askReportButton}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectHistoryItem(item.id, 'analysis')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Activity className="w-3.5 h-3.5" />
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
              healthResume={healthResume}
              medications={medications}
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
