import { useCallback, useEffect, useRef, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { WorkspaceLayout, type WorkspaceTab } from './components/WorkspaceLayout';
import { LanguageProvider } from './context/LanguageContext';
import { getSampleDemoReport } from './data/sampleReport';
import { getSampleDemoPrescription, getTodayDateString } from './data/samplePrescription';
import { TRANSLATIONS } from './i18n/translations';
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
} from './types/medical';
import {
  buildDoseLogKey,
  getTodayScheduledDoses,
  playGentlePillChime,
} from './utils/pillAlerts';

const PREF_VIEW_MODE_KEY = 'medilens_pref_view_mode';
const PREF_SHOW_TIPS_KEY = 'medilens_pref_show_tips';
const RESUME_STORAGE_KEY = 'medilens_health_resume_v1';
const VITALS_STORAGE_KEY = 'medilens_vital_history_v1';
const PRESCRIPTION_STORAGE_KEY = 'medilens_latest_prescription_v1';
const MEDICATIONS_STORAGE_KEY = 'medilens_medications_v1';
const DOSE_LOGS_STORAGE_KEY = 'medilens_dose_logs_v1';
const ALERT_SETTINGS_KEY = 'medilens_pill_alert_settings_v1';

function createDefaultHealthResume(): PatientHealthResume {
  return {
    patientName: '',
    age: null,
    gender: 'prefer_not_to_say',
    bloodGroup: '',
    heightCm: null,
    weightKg: null,
    spo2Percent: null,
    bpSystolic: null,
    bpDiastolic: null,
    heartRateBpm: null,
    temperatureC: null,
    bloodSugarMgDl: null,
    allergies: '',
    chronicConditions: '',
    emergencyContact: '',
    primaryDoctor: '',
    notes: '',
    updatedAt: '',
  };
}

function createDefaultAlertSettings(): PillAlertSettings {
  return {
    alertsEnabled: true,
    soundEnabled: true,
    browserNotificationsEnabled: false,
    leadMinutes: 15,
  };
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage availability issues
  }
}

function mergeExtractedProfileIntoResume(
  prev: PatientHealthResume,
  extracted: ExtractedHealthProfile,
  overwriteExisting: boolean,
): { next: PatientHealthResume; appliedCount: number } {
  const next: PatientHealthResume = { ...prev };
  let appliedCount = 0;

  const setText = (
    key: 'patientName' | 'bloodGroup' | 'allergies' | 'chronicConditions' | 'primaryDoctor' | 'emergencyContact' | 'notes',
    incoming: string | undefined,
  ) => {
    if (!incoming) return;
    if (overwriteExisting || !prev[key].trim()) {
      next[key] = incoming;
      appliedCount += 1;
    }
  };

  const setNum = (
    key: 'age' | 'heightCm' | 'weightKg' | 'spo2Percent' | 'bpSystolic' | 'bpDiastolic' | 'heartRateBpm' | 'temperatureC' | 'bloodSugarMgDl',
    incoming: number | null | undefined,
  ) => {
    if (incoming === null || incoming === undefined) return;
    if (overwriteExisting || prev[key] === null) {
      next[key] = incoming;
      appliedCount += 1;
    }
  };

  setText('patientName', extracted.patientName);
  setNum('age', extracted.age);
  if (
    extracted.gender &&
    extracted.gender !== 'prefer_not_to_say' &&
    (overwriteExisting || prev.gender === 'prefer_not_to_say')
  ) {
    next.gender = extracted.gender;
    appliedCount += 1;
  }
  setText('bloodGroup', extracted.bloodGroup);
  setNum('heightCm', extracted.heightCm);
  setNum('weightKg', extracted.weightKg);
  setNum('spo2Percent', extracted.spo2Percent);
  setNum('bpSystolic', extracted.bpSystolic);
  setNum('bpDiastolic', extracted.bpDiastolic);
  setNum('heartRateBpm', extracted.heartRateBpm);
  setNum('temperatureC', extracted.temperatureC);
  setNum('bloodSugarMgDl', extracted.bloodSugarMgDl);
  setText('allergies', extracted.allergies);
  setText('chronicConditions', extracted.chronicConditions);
  setText('primaryDoctor', extracted.primaryDoctor);
  setText('emergencyContact', extracted.emergencyContact);
  setText('notes', extracted.notes);

  if (appliedCount > 0) {
    next.updatedAt = new Date().toISOString();
  }
  return { next, appliedCount };
}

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

  // Lab Reports (transient session memory)
  const [reportsById, setReportsById] = useState<Record<string, AnalyzedReport>>({});
  const [translationCache, setTranslationCache] = useState<Record<string, AnalyzedReport>>({});
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [chatByReportId, setChatByReportId] = useState<Record<string, ChatMessage[]>>({});
  const [generalChatMessages, setGeneralChatMessages] = useState<ChatMessage[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  // Patient Health Resume & Vitals (localStorage)
  const [healthResume, setHealthResume] = useState<PatientHealthResume>(() =>
    readJsonStorage(RESUME_STORAGE_KEY, createDefaultHealthResume()),
  );
  const [vitalHistory, setVitalHistory] = useState<VitalHistoryEntry[]>(() =>
    readJsonStorage(VITALS_STORAGE_KEY, []),
  );
  const [autoFilledFromDocNotice, setAutoFilledFromDocNotice] = useState(false);

  // Prescriptions, Medication Timetable & Pill Alerts (localStorage)
  const [latestPrescription, setLatestPrescription] = useState<AnalyzedPrescription | null>(() =>
    readJsonStorage(PRESCRIPTION_STORAGE_KEY, null),
  );
  const [rxTranslationCache, setRxTranslationCache] = useState<Record<string, AnalyzedPrescription>>({});
  const [isTranslatingRx, setIsTranslatingRx] = useState(false);

  const [medications, setMedications] = useState<MedicationScheduleItem[]>(() =>
    readJsonStorage(MEDICATIONS_STORAGE_KEY, []),
  );
  const [doseLogs, setDoseLogs] = useState<Record<string, DoseLogEntry>>(() =>
    readJsonStorage(DOSE_LOGS_STORAGE_KEY, {}),
  );
  const [alertSettings, setAlertSettings] = useState<PillAlertSettings>(() =>
    readJsonStorage(ALERT_SETTINGS_KEY, createDefaultAlertSettings()),
  );
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const notifiedDoseKeysRef = useRef<Set<string>>(new Set());

  const [browserNotifState, setBrowserNotifState] = useState<
    'granted' | 'denied' | 'default' | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      return 'unsupported';
    }
    return Notification.permission;
  });

  useEffect(() => {
    writeJsonStorage(RESUME_STORAGE_KEY, healthResume);
  }, [healthResume]);

  useEffect(() => {
    writeJsonStorage(VITALS_STORAGE_KEY, vitalHistory);
  }, [vitalHistory]);

  useEffect(() => {
    writeJsonStorage(PRESCRIPTION_STORAGE_KEY, latestPrescription);
  }, [latestPrescription]);

  useEffect(() => {
    writeJsonStorage(MEDICATIONS_STORAGE_KEY, medications);
  }, [medications]);

  useEffect(() => {
    writeJsonStorage(DOSE_LOGS_STORAGE_KEY, doseLogs);
  }, [doseLogs]);

  useEffect(() => {
    writeJsonStorage(ALERT_SETTINGS_KEY, alertSettings);
  }, [alertSettings]);

  // Real-time 30s ticker for Pill Reminder Alerts
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowTick(Date.now());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  // Trigger audio chime & optional browser notification once per due dose window
  useEffect(() => {
    if (!alertSettings.alertsEnabled || medications.length === 0) return;

    const dueNow = getTodayScheduledDoses(medications, doseLogs, alertSettings, new Date(nowTick)).filter(
      (d) => d.dueState === 'due_now',
    );
    if (dueNow.length === 0) return;

    const unnotified = dueNow.filter((d) => !notifiedDoseKeysRef.current.has(d.key));
    if (unnotified.length === 0) return;

    for (const d of unnotified) {
      notifiedDoseKeysRef.current.add(d.key);
    }

    if (alertSettings.soundEnabled) {
      playGentlePillChime();
    }

    if (
      alertSettings.browserNotificationsEnabled &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      const first = unnotified[0];
      try {
        new Notification(TRANSLATIONS[language].medications.bannerDueTitle(unnotified.length), {
          body: TRANSLATIONS[language].medications.bannerDueSingle(
            first.medication.name,
            first.medication.dosage,
            first.scheduledTime,
          ),
        });
      } catch {
        // Ignore blocked notifications in sandboxed iframes
      }
    }
  }, [alertSettings, medications, doseLogs, nowTick, language]);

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

  const translatePrescriptionIfNeeded = useCallback(
    async (rx: AnalyzedPrescription, nextLang: SupportedLanguage) => {
      if (rx.isSampleDemo) {
        const localizedDemo = getSampleDemoPrescription(nextLang);
        setLatestPrescription(localizedDemo);
        setMedications((prev) =>
          prev.map((m) => {
            const matched = localizedDemo.medications.find((dm) => dm.id === m.id);
            return matched ? { ...m, frequencyLabel: matched.frequencyLabel, purpose: matched.purpose, instructions: matched.instructions } : m;
          }),
        );
        return;
      }

      if (rx.language === nextLang) return;

      const cacheKey = `${rx.id}:${nextLang}`;
      const cached = rxTranslationCache[cacheKey];
      if (cached) {
        setLatestPrescription(cached);
        setMedications((prev) =>
          prev.map((m) => {
            const matched = cached.medications.find((cm) => cm.id === m.id);
            return matched
              ? {
                  ...m,
                  frequencyLabel: matched.frequencyLabel,
                  purpose: matched.purpose,
                  instructions: matched.instructions,
                }
              : m;
          }),
        );
        return;
      }

      setIsTranslatingRx(true);
      try {
        const response = await fetch('/api/translate-prescription', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prescription: rx,
            targetLanguage: nextLang,
          }),
        });
        const data = (await response.json()) as { prescription?: AnalyzedPrescription };
        if (response.ok && data.prescription) {
          const translated = data.prescription;
          setRxTranslationCache((prev) => ({ ...prev, [cacheKey]: translated }));
          setLatestPrescription(translated);
          setMedications((prev) =>
            prev.map((m) => {
              const matched = translated.medications.find((tm) => tm.id === m.id);
              return matched
                ? {
                    ...m,
                    frequencyLabel: matched.frequencyLabel,
                    purpose: matched.purpose,
                    instructions: matched.instructions,
                  }
                : m;
            }),
          );
        }
      } catch {
        // Keep existing prescription text if network fails
      } finally {
        setIsTranslatingRx(false);
      }
    },
    [rxTranslationCache],
  );

  const handleAnalysisComplete = useCallback((report: AnalyzedReport) => {
    setTranslationError(null);
    setReportsById((prev) => ({ ...prev, [report.id]: report }));
    setTranslationCache((prev) => ({
      ...prev,
      [`${report.id}:${report.language}`]: report,
    }));
    if (report.extractedDemographics) {
      setHealthResume((prev) => {
        const { next, appliedCount } = mergeExtractedProfileIntoResume(
          prev,
          report.extractedDemographics!,
          false,
        );
        if (appliedCount > 0) {
          setAutoFilledFromDocNotice(true);
        }
        return next;
      });
    }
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

      setReportsById((prev) => {
        if (!prev['sample-demo-report']) return prev;
        return {
          ...prev,
          'sample-demo-report': getSampleDemoReport(nextLang),
        };
      });

      const tasks: Promise<void>[] = [];
      if (activeReport && !activeReport.isSampleDemo && activeReport.language !== nextLang) {
        tasks.push(translateReportIfNeeded(activeReport, nextLang));
      }
      if (latestPrescription && latestPrescription.language !== nextLang) {
        tasks.push(translatePrescriptionIfNeeded(latestPrescription, nextLang));
      }
      if (tasks.length > 0) {
        await Promise.all(tasks);
      }
    },
    [activeReport, latestPrescription, translateReportIfNeeded, translatePrescriptionIfNeeded],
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
    setGeneralChatMessages([]);
    setActiveReportId(null);
    setTranslationError(null);
    setActiveTab('dashboard');
  }, []);

  // Health Resume handlers
  const handleAutoFillResume = useCallback(
    (profile: ExtractedHealthProfile): number => {
      const { next, appliedCount } = mergeExtractedProfileIntoResume(healthResume, profile, true);
      if (appliedCount > 0) {
        setHealthResume(next);
        setAutoFilledFromDocNotice(false);
      }
      return appliedCount;
    },
    [healthResume],
  );

  const handleSaveResume = useCallback((next: PatientHealthResume) => {
    setHealthResume(next);
  }, []);

  const handleLogVitals = useCallback(
    (entry: VitalHistoryEntry, updatedResume: PatientHealthResume) => {
      setHealthResume(updatedResume);
      setVitalHistory((prev) => [entry, ...prev].slice(0, 60));
    },
    [],
  );

  const handleDeleteVitalEntry = useCallback((id: string) => {
    setVitalHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleResetResume = useCallback(() => {
    setHealthResume(createDefaultHealthResume());
    setVitalHistory([]);
    setAutoFilledFromDocNotice(false);
  }, []);

  // Prescription & Medication Timetable handlers
  const handleApplyPrescriptionMeds = useCallback((incoming: MedicationScheduleItem[]) => {
    setMedications((prev) => {
      const byId = new Map(prev.map((m) => [m.id, m]));
      for (const item of incoming) {
        byId.set(item.id, item);
      }
      return Array.from(byId.values());
    });
    setNowTick(Date.now());
  }, []);

  const handlePrescriptionAnalyzed = useCallback(
    (rx: AnalyzedPrescription) => {
      setLatestPrescription(rx);
      setRxTranslationCache((prev) => ({ ...prev, [`${rx.id}:${rx.language}`]: rx }));
      handleApplyPrescriptionMeds(rx.medications);
      if (rx.extractedDemographics) {
        setHealthResume((prev) => {
          const { next, appliedCount } = mergeExtractedProfileIntoResume(
            prev,
            rx.extractedDemographics!,
            false,
          );
          if (appliedCount > 0) {
            setAutoFilledFromDocNotice(true);
          }
          return next;
        });
      }
    },
    [handleApplyPrescriptionMeds],
  );

  const handleLoadSamplePrescription = useCallback(() => {
    const sample = getSampleDemoPrescription(language);
    setLatestPrescription(sample);
    handleApplyPrescriptionMeds(sample.medications);
  }, [language, handleApplyPrescriptionMeds]);

  const handleUpsertMedication = useCallback((med: MedicationScheduleItem) => {
    setMedications((prev) => {
      const exists = prev.some((m) => m.id === med.id);
      if (exists) {
        return prev.map((m) => (m.id === med.id ? med : m));
      }
      return [med, ...prev];
    });
    setNowTick(Date.now());
  }, []);

  const handleToggleMedicationActive = useCallback((id: string) => {
    setMedications((prev) =>
      prev.map((m) => (m.id === id ? { ...m, active: !m.active } : m)),
    );
  }, []);

  const handleDeleteMedication = useCallback((id: string) => {
    setMedications((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleDoseAction = useCallback(
    (medicationId: string, scheduledTime: string, status: DoseActionStatus | 'reset') => {
      const today = getTodayDateString();
      const key = buildDoseLogKey(today, medicationId, scheduledTime);
      setDoseLogs((prev) => {
        const next = { ...prev };
        if (status === 'reset') {
          delete next[key];
          notifiedDoseKeysRef.current.delete(key);
        } else {
          next[key] = {
            key,
            date: today,
            medicationId,
            scheduledTime,
            status,
            updatedAt: new Date().toISOString(),
            snoozedUntil:
              status === 'snoozed'
                ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
                : undefined,
          };
        }
        return next;
      });
      setNowTick(Date.now());
    },
    [],
  );

  const handleRequestBrowserNotifications = useCallback(() => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      setBrowserNotifState('unsupported');
      return;
    }
    void Notification.requestPermission()
      .then((perm) => {
        setBrowserNotifState(perm);
        if (perm === 'granted') {
          setAlertSettings((prev) => ({ ...prev, browserNotificationsEnabled: true }));
        }
      })
      .catch(() => {
        setBrowserNotifState('unsupported');
      });
  }, []);

  const activeChatMessages = activeReportId
    ? chatByReportId[activeReportId] ?? []
    : generalChatMessages;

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
            if (activeReportId) {
              setChatByReportId((prev) => ({ ...prev, [activeReportId]: next }));
            } else {
              setGeneralChatMessages(next);
            }
          }}
          defaultViewMode={defaultViewMode}
          onChangeDefaultViewMode={setDefaultViewMode}
          showContextTips={showContextTips}
          onToggleShowContextTips={() => setShowContextTips((prev) => !prev)}
          healthResume={healthResume}
          vitalHistory={vitalHistory}
          autoFilledFromDocNotice={autoFilledFromDocNotice}
          onDismissAutoFillNotice={() => setAutoFilledFromDocNotice(false)}
          onAutoFillResume={handleAutoFillResume}
          onSaveResume={handleSaveResume}
          onLogVitals={handleLogVitals}
          onDeleteVitalEntry={handleDeleteVitalEntry}
          onResetResume={handleResetResume}
          latestPrescription={latestPrescription}
          medications={medications}
          doseLogs={doseLogs}
          alertSettings={alertSettings}
          nowTick={nowTick}
          isTranslatingRx={isTranslatingRx}
          onPrescriptionAnalyzed={handlePrescriptionAnalyzed}
          onLoadSamplePrescription={handleLoadSamplePrescription}
          onApplyPrescriptionMeds={handleApplyPrescriptionMeds}
          onUpsertMedication={handleUpsertMedication}
          onToggleMedicationActive={handleToggleMedicationActive}
          onDeleteMedication={handleDeleteMedication}
          onDoseAction={handleDoseAction}
          onUpdateAlertSettings={setAlertSettings}
          onRequestBrowserNotifications={handleRequestBrowserNotifications}
          browserNotifState={browserNotifState}
        />
      )}
    </LanguageProvider>
  );
}
