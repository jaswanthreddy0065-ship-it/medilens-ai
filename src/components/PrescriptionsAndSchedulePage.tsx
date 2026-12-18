import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Pill,
  Clock,
  Bell,
  Volume2,
  VolumeX,
  Plus,
  Pencil,
  Trash2,
  PauseCircle,
  PlayCircle,
  Check,
  AlarmClock,
  SkipForward,
  RotateCcw,
  Utensils,
  CalendarClock,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type {
  AnalyzedPrescription,
  DoseActionStatus,
  DoseLogEntry,
  MealTiming,
  MedicationForm,
  MedicationScheduleItem,
  PillAlertSettings,
} from '../types/medical';
import {
  formatBytes,
  getFriendlyFormat,
  isImageFile,
  isPdfFile,
  uploadDocumentWithProgress,
  validateMedicalUploadFile,
  type UploadRequestError,
} from '../utils/fileUpload';
import { getTodayDateString } from '../data/samplePrescription';
import {
  formatTimeDisplay,
  getTodayScheduledDoses,
  playGentlePillChime,
} from '../utils/pillAlerts';

interface PrescriptionsAndSchedulePageProps {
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

const MED_FORMS: MedicationForm[] = [
  'tablet',
  'capsule',
  'syrup',
  'injection',
  'drops',
  'inhaler',
  'ointment',
  'other',
];

const MEAL_TIMINGS: MealTiming[] = [
  'before_food',
  'after_food',
  'with_food',
  'empty_stomach',
  'bedtime',
  'anytime',
];

function createEmptyMedicationDraft(): MedicationScheduleItem {
  return {
    id: `med-manual-${Date.now()}`,
    prescriptionId: null,
    name: '',
    dosage: '',
    form: 'tablet',
    frequencyLabel: 'Once daily',
    scheduleTimes: ['09:00'],
    mealTiming: 'after_food',
    durationDays: null,
    startDate: getTodayDateString(),
    purpose: '',
    instructions: '',
    active: true,
  };
}

export function PrescriptionsAndSchedulePage({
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
}: PrescriptionsAndSchedulePageProps) {
  const { language, t } = useLanguage();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isSubmittingRef = useRef(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationErrorKey, setValidationErrorKey] = useState<
    'errUnsupportedType' | 'errEmptyFile' | 'errFileTooLarge' | null
  >(null);
  const [uploadState, setUploadState] = useState<
    'idle' | 'uploading' | 'analyzing' | 'success' | 'error'
  >('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [serverError, setServerError] = useState<{
    category?: keyof typeof t.errors;
    fallbackMessage: string;
  } | null>(null);
  const [appliedNotice, setAppliedNotice] = useState(false);

  // Add / Edit Medication modal state
  const [editingMed, setEditingMed] = useState<MedicationScheduleItem | null>(null);
  const [newTimeInput, setNewTimeInput] = useState('08:00');

  useEffect(() => {
    if (!selectedFile || !isImageFile(selectedFile)) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const validateAndSelect = (file: File | undefined) => {
    if (isSubmittingRef.current) return;
    setValidationErrorKey(null);
    setServerError(null);
    setUploadState('idle');
    if (!file) return;

    const err = validateMedicalUploadFile(file);
    if (err) {
      setSelectedFile(null);
      setValidationErrorKey(err);
      return;
    }
    setSelectedFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    validateAndSelect(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    validateAndSelect(e.dataTransfer.files?.[0]);
  };

  const handleAnalyzeRx = async () => {
    if (!selectedFile || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setValidationErrorKey(null);
    setServerError(null);
    setAppliedNotice(false);
    setUploadState('uploading');
    setUploadProgress(0);

    try {
      const data = await uploadDocumentWithProgress<{ prescription?: AnalyzedPrescription }>(
        '/api/analyze-prescription',
        'prescription',
        selectedFile,
        language,
        {
          onProgress: (pct) => setUploadProgress(pct),
          onAnalyzing: () => setUploadState('analyzing'),
        },
      );

      if (!data.prescription) {
        setUploadState('error');
        setServerError({
          category: 'malformed_response',
          fallbackMessage: t.errors.malformed_response,
        });
        return;
      }

      setUploadState('success');
      setUploadProgress(100);
      onPrescriptionAnalyzed(data.prescription);
      setAppliedNotice(true);
      window.setTimeout(() => {
        setUploadState('idle');
        setUploadProgress(0);
        setSelectedFile(null);
      }, 800);
    } catch (err: unknown) {
      const uploadErr = err as UploadRequestError | undefined;
      setUploadState('error');
      if (uploadErr?.fileTooLarge) {
        setServerError({ fallbackMessage: t.upload.errFileTooLarge });
      } else {
        const category =
          uploadErr?.category && uploadErr.category in t.errors
            ? (uploadErr.category as keyof typeof t.errors)
            : undefined;
        setServerError({
          category,
          fallbackMessage: uploadErr?.message || t.upload.errGenericUpload,
        });
      }
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const isBusy = uploadState === 'uploading' || uploadState === 'analyzing';

  const resolvedErrorMessage = validationErrorKey
    ? t.upload[validationErrorKey]
    : serverError
      ? serverError.category && t.errors[serverError.category]
        ? t.errors[serverError.category]
        : serverError.fallbackMessage
      : null;

  // Today's calculated doses
  const todayDoses = useMemo(() => {
    void nowTick;
    return getTodayScheduledDoses(medications, doseLogs, alertSettings, new Date());
  }, [medications, doseLogs, alertSettings, nowTick]);

  const takenCount = useMemo(
    () => todayDoses.filter((d) => d.dueState === 'taken').length,
    [todayDoses],
  );

  const nextUpcomingDose = useMemo(
    () =>
      todayDoses.find(
        (d) =>
          d.dueState === 'due_now' || d.dueState === 'upcoming' || d.dueState === 'snoozed',
      ) ?? null,
    [todayDoses],
  );

  const groupedByPeriod = useMemo(() => {
    const groups: Record<'morning' | 'afternoon' | 'evening' | 'night', typeof todayDoses> = {
      morning: [],
      afternoon: [],
      evening: [],
      night: [],
    };
    for (const dose of todayDoses) {
      groups[dose.period].push(dose);
    }
    return groups;
  }, [todayDoses]);

  const handleSaveMedModal = (e: FormEvent) => {
    e.preventDefault();
    if (!editingMed || !editingMed.name.trim()) return;
    const cleanedTimes = Array.from(
      new Set(editingMed.scheduleTimes.filter((tm) => /^\d{2}:\d{2}$/.test(tm))),
    ).sort();
    onUpsertMedication({
      ...editingMed,
      name: editingMed.name.trim(),
      dosage: editingMed.dosage.trim() || 'As directed',
      frequencyLabel: editingMed.frequencyLabel.trim() || 'As scheduled',
      scheduleTimes: cleanedTimes.length > 0 ? cleanedTimes : ['09:00'],
    });
    setEditingMed(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-[#DDE7E5] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E8A7D]">{t.medications.headerKicker}</p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F2927] mt-1">
            {t.medications.headerTitle}
          </h2>
          <p className="text-sm text-[#4E6764] mt-1 max-w-2xl">
            {t.medications.headerSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onLoadSamplePrescription}
            disabled={isBusy}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#0B4F4A] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] hover:border-[#0E8A7D] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-[#0E8A7D]" />
            <span>{t.medications.trySampleRx}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingMed(createEmptyMedicationDraft());
              setNewTimeInput('08:00');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.medications.addManualButton}</span>
          </button>
        </div>
      </div>

      {/* Alert & Sound Controls Bar */}
      <section className="bg-white rounded-2xl border border-[#DDE7E5] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0F2927]">{t.medications.alertsBarTitle}</h3>
            <p className="text-xs text-[#4E6764] tabular-nums">
              {todayDoses.length > 0
                ? t.medications.todayProgressLabel(takenCount, todayDoses.length)
                : t.medications.noDosesScheduled}
              {nextUpcomingDose
                ? ` · ${t.medications.nextDoseLabel}: ${nextUpcomingDose.medication.name} (${formatTimeDisplay(nextUpcomingDose.scheduledTime)})`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* In-app Alerts Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={alertSettings.alertsEnabled}
            onClick={() =>
              onUpdateAlertSettings({
                ...alertSettings,
                alertsEnabled: !alertSettings.alertsEnabled,
              })
            }
            className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
              alertSettings.alertsEnabled
                ? 'bg-[#0B4F4A] text-white border-[#0B4F4A]'
                : 'bg-[#F4F8F7] text-[#4E6764] border-[#DDE7E5]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{t.medications.alertsToggleLabel}</span>
          </button>

          {/* Sound Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={alertSettings.soundEnabled}
            onClick={() =>
              onUpdateAlertSettings({
                ...alertSettings,
                soundEnabled: !alertSettings.soundEnabled,
              })
            }
            className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
              alertSettings.soundEnabled
                ? 'bg-[#EAF4F2] text-[#0B4F4A] border-[#0E8A7D]'
                : 'bg-[#F4F8F7] text-[#4E6764] border-[#DDE7E5]'
            }`}
          >
            {alertSettings.soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#0E8A7D]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{t.medications.soundToggleLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => playGentlePillChime()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F2927] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{t.medications.testSoundButton}</span>
          </button>

          {browserNotifState !== 'unsupported' && (
            <button
              type="button"
              onClick={onRequestBrowserNotifications}
              disabled={browserNotifState === 'granted'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                browserNotifState === 'granted'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-[#F4F8F7] hover:bg-[#EAF4F2] text-[#0B4F4A] border-[#DDE7E5] cursor-pointer'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {browserNotifState === 'granted'
                  ? t.medications.browserNotifEnabled
                  : t.medications.browserNotifEnable}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Prescription Upload + Extracted Viewer Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Upload Card */}
        <section className="xl:col-span-5 bg-white rounded-2xl border border-[#DDE7E5] p-6">
          <h3 className="text-base font-bold text-[#0F2927]">{t.medications.uploadCardTitle}</h3>
          <p className="text-xs text-[#4E6764] mt-1 mb-4">{t.medications.uploadCardSubtitle}</p>

          <div
            role="button"
            tabIndex={0}
            onClick={() => !isBusy && inputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isBusy) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!isDragging) setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(false);
            }}
            className={`rounded-2xl border-2 border-dashed transition-all px-5 py-8 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8A7D] ${
              isDragging
                ? 'border-[#0E8A7D] bg-[#EAF4F2]/70'
                : 'border-[#C5D6D3] bg-[#F4F8F7] hover:border-[#0E8A7D] hover:bg-[#EAF4F2]/40'
            } ${isBusy ? 'pointer-events-none opacity-75' : ''}`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/jpg,image/pjpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mx-auto mb-3">
              <UploadCloud className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#0F2927]">
              {t.medications.dropPromptPrefix}{' '}
              <span className="text-[#0B4F4A] underline underline-offset-2 decoration-[#0E8A7D]">
                {t.medications.browseFiles}
              </span>
            </p>
            <p className="text-xs text-[#4E6764] mt-1">{t.medications.dropHint}</p>
          </div>

          {selectedFile && (
            <div className="mt-4 p-3.5 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-white border border-[#DDE7E5] flex items-center justify-center overflow-hidden shrink-0">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt={t.upload.previewLabel}
                        className="w-full h-full object-cover"
                      />
                    ) : isPdfFile(selectedFile) ? (
                      <FileText className="w-5 h-5 text-[#0B4F4A]" />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-[#0E8A7D]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F2927] truncate">{selectedFile.name}</p>
                    <p className="text-[11px] text-[#4E6764] tabular-nums">
                      {getFriendlyFormat(selectedFile)} · {formatBytes(selectedFile.size)}
                    </p>
                  </div>
                </div>
                {!isBusy && (
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    aria-label={t.upload.removeFileAria}
                    className="p-1.5 text-[#4E6764] hover:text-[#0F2927] rounded-lg hover:bg-[#DDE7E5]/60 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handleAnalyzeRx()}
                disabled={isBusy}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {uploadState === 'uploading'
                        ? t.medications.uploadingRx
                        : t.medications.analyzingRx}
                    </span>
                  </>
                ) : (
                  <span>{t.medications.analyzeRxButton}</span>
                )}
              </button>
            </div>
          )}

          {isBusy && (
            <div className="mt-4 p-3.5 rounded-xl bg-[#EAF4F2] border border-[#0E8A7D]/30">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F2927] mb-1.5">
                <span>
                  {uploadState === 'uploading'
                    ? t.medications.uploadingRx
                    : t.medications.analyzingRx}
                </span>
                <span className="font-mono tabular-nums">{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-[#DDE7E5]">
                <div
                  className={`h-full bg-[#0E8A7D] transition-all duration-200 ${
                    uploadState === 'analyzing' ? 'animate-pulse' : ''
                  }`}
                  style={{ width: `${uploadState === 'uploading' ? uploadProgress : 100}%` }}
                />
              </div>
            </div>
          )}

          {uploadState === 'success' && (
            <div
              role="status"
              className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-950"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{t.medications.rxSuccessHeading}</p>
                <p className="mt-0.5 text-emerald-800">{t.medications.rxSuccessBody}</p>
              </div>
            </div>
          )}

          {resolvedErrorMessage && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-950"
            >
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{t.medications.rxErrorHeading}</p>
                <p className="mt-0.5">{resolvedErrorMessage}</p>
              </div>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-[#DDE7E5] flex items-center gap-2 text-[11px] text-[#4E6764]">
            <ShieldCheck className="w-4 h-4 text-[#0E8A7D] shrink-0" />
            <span>{t.upload.privacyFootnote}</span>
          </div>
        </section>

        {/* Extracted Prescription Summary OR Today's Quick Overview */}
        <section className="xl:col-span-7 bg-white rounded-2xl border border-[#DDE7E5] p-6 space-y-5">
          {latestPrescription ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DDE7E5]">
                <div>
                  <p className="text-xs font-semibold text-[#0E8A7D]">
                    {t.medications.extractedTitle}
                    {isTranslatingRx ? ` · ${t.medications.analyzingRx}` : ''}
                  </p>
                  <h3 className="text-lg font-bold text-[#0F2927] mt-0.5">
                    {latestPrescription.clinicOrDoctorLabel}
                  </h3>
                  <p className="text-xs text-[#4E6764] mt-0.5 tabular-nums">
                    {t.medications.dateLabel}: {latestPrescription.prescriptionDate} ·{' '}
                    {latestPrescription.medications.length} {t.workspace.parametersSuffix}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onApplyPrescriptionMeds(latestPrescription.medications);
                    setAppliedNotice(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CalendarClock className="w-4 h-4" />
                  <span>{t.medications.applyToTimetable}</span>
                </button>
              </div>

              {appliedNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs font-medium text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{t.medications.appliedNotice}</span>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5]">
                <p className="text-[11px] font-semibold text-[#4E6764]">
                  {t.medications.focusLabel}
                </p>
                <p className="text-sm font-semibold text-[#0F2927] mt-0.5">
                  {latestPrescription.diagnosisOrFocus}
                </p>
              </div>

              <div className="space-y-2.5">
                {latestPrescription.medications.map((med) => (
                  <div
                    key={med.id}
                    className="p-3.5 rounded-xl border border-[#DDE7E5] bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill className="w-4 h-4 text-[#0E8A7D] shrink-0" />
                        <span className="text-sm font-bold text-[#0F2927]">{med.name}</span>
                        <span className="text-xs font-mono font-semibold text-[#0B4F4A] bg-[#EAF4F2] px-2 py-0.5 rounded-md tabular-nums">
                          {med.dosage}
                        </span>
                        <span className="text-[11px] font-medium text-[#4E6764]">
                          {t.medications.forms[med.form]}
                        </span>
                      </div>
                      <p className="text-xs text-[#4E6764]">{med.purpose}</p>
                      <p className="text-xs font-medium text-[#0F2927]">{med.instructions}</p>
                    </div>
                    <div className="sm:text-right shrink-0 space-y-1">
                      <p className="text-xs font-semibold text-[#0B4F4A] tabular-nums">
                        {med.scheduleTimes.map(formatTimeDisplay).join(' · ')}
                      </p>
                      <p className="text-[11px] text-[#4E6764]">
                        {t.medications.mealTimings[med.mealTiming]} ·{' '}
                        {med.durationDays
                          ? `${med.durationDays} ${t.medications.daysSuffix}`
                          : t.medications.ongoingLabel}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {latestPrescription.generalAdvice.length > 0 && (
                <div className="pt-2 border-t border-[#DDE7E5]">
                  <p className="text-xs font-bold text-[#0F2927] mb-2">
                    {t.medications.adviceTitle}
                  </p>
                  <ul className="space-y-1 text-xs text-[#4E6764] list-disc pl-4">
                    {latestPrescription.generalAdvice.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-[11px] text-[#4E6764] leading-relaxed">
                {latestPrescription.medicalDisclaimer}
              </p>
            </>
          ) : (
            <div className="py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mx-auto">
                <Pill className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#0F2927]">
                {t.medications.noDosesScheduled}
              </h3>
              <p className="text-xs text-[#4E6764] max-w-md mx-auto leading-relaxed">
                {t.medications.noDosesBody}
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onLoadSamplePrescription}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B4F4A] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] rounded-xl cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#0E8A7D]" />
                  <span>{t.medications.trySampleRx}</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Today's Medication Timetable */}
      <section className="bg-white rounded-2xl border border-[#DDE7E5] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DDE7E5]">
          <div>
            <h3 className="text-lg font-bold text-[#0F2927]">
              {t.medications.todayScheduleTitle}
            </h3>
            <p className="text-xs text-[#4E6764] mt-0.5 tabular-nums">
              {todayDoses.length > 0
                ? t.medications.todayProgressLabel(takenCount, todayDoses.length)
                : t.medications.noDosesScheduled}
            </p>
          </div>
          {todayDoses.length > 0 && (
            <div className="w-full sm:w-56">
              <div className="w-full h-2.5 bg-[#F4F8F7] rounded-full overflow-hidden border border-[#DDE7E5]">
                <div
                  className="h-full bg-[#0E8A7D] transition-all duration-300"
                  style={{
                    width: `${Math.round((takenCount / todayDoses.length) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {todayDoses.length === 0 ? (
          <div className="py-8 text-center bg-[#F4F8F7] rounded-xl border border-[#DDE7E5] px-4">
            <p className="text-sm text-[#4E6764]">{t.medications.noDosesBody}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(['morning', 'afternoon', 'evening', 'night'] as const).map((periodKey) => {
              const items = groupedByPeriod[periodKey];
              if (items.length === 0) return null;
              return (
                <div
                  key={periodKey}
                  className="rounded-2xl border border-[#DDE7E5] bg-[#F4F8F7]/60 p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0B4F4A]">
                    <Clock className="w-4 h-4 text-[#0E8A7D]" />
                    <span>{t.medications.periods[periodKey]}</span>
                  </div>

                  <div className="space-y-2.5">
                    {items.map((dose) => {
                      const isDone = dose.dueState === 'taken';
                      const isSkipped = dose.dueState === 'skipped';
                      const isDue = dose.dueState === 'due_now';
                      const isSnoozed = dose.dueState === 'snoozed';

                      return (
                        <div
                          key={dose.key}
                          className={`rounded-xl border p-3.5 bg-white transition-colors ${
                            isDue
                              ? 'border-[#0E8A7D] ring-1 ring-[#0E8A7D]/30'
                              : isDone
                                ? 'border-emerald-200 bg-emerald-50/30'
                                : 'border-[#DDE7E5]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-bold text-[#0B4F4A] bg-[#EAF4F2] px-2 py-0.5 rounded-md tabular-nums">
                                  {formatTimeDisplay(dose.scheduledTime)}
                                </span>
                                <span className="text-sm font-bold text-[#0F2927]">
                                  {dose.medication.name}
                                </span>
                                <span className="text-xs font-medium text-[#4E6764]">
                                  {dose.medication.dosage}
                                </span>
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-[#4E6764]">
                                <span className="inline-flex items-center gap-1">
                                  <Utensils className="w-3 h-3 text-[#0E8A7D]" />
                                  {t.medications.mealTimings[dose.medication.mealTiming]}
                                </span>
                                <span
                                  className={`font-semibold ${
                                    isDone
                                      ? 'text-emerald-700'
                                      : isDue
                                        ? 'text-[#0B4F4A]'
                                        : isSkipped
                                          ? 'text-[#4E6764]'
                                          : isSnoozed
                                            ? 'text-amber-700'
                                            : 'text-[#4E6764]'
                                  }`}
                                >
                                  {t.medications.dueStates[dose.dueState]}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-[#DDE7E5]/80 flex flex-wrap items-center gap-2">
                            {!isDone && (
                              <button
                                type="button"
                                onClick={() =>
                                  onDoseAction(dose.medication.id, dose.scheduledTime, 'taken')
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-lg transition-colors cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{t.medications.markTaken}</span>
                              </button>
                            )}

                            {!isDone && !isSkipped && (
                              <button
                                type="button"
                                onClick={() =>
                                  onDoseAction(dose.medication.id, dose.scheduledTime, 'snoozed')
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B4F4A] bg-[#EAF4F2] hover:bg-[#DDE7E5] rounded-lg transition-colors cursor-pointer"
                              >
                                <AlarmClock className="w-3.5 h-3.5" />
                                <span>{t.medications.snooze15}</span>
                              </button>
                            )}

                            {!isDone && !isSkipped && (
                              <button
                                type="button"
                                onClick={() =>
                                  onDoseAction(dose.medication.id, dose.scheduledTime, 'skipped')
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4E6764] bg-[#F4F8F7] hover:bg-[#DDE7E5]/60 rounded-lg transition-colors cursor-pointer"
                              >
                                <SkipForward className="w-3.5 h-3.5" />
                                <span>{t.medications.skipDose}</span>
                              </button>
                            )}

                            {(isDone || isSkipped || isSnoozed) && (
                              <button
                                type="button"
                                onClick={() =>
                                  onDoseAction(dose.medication.id, dose.scheduledTime, 'reset')
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4E6764] hover:text-[#0F2927] bg-[#F4F8F7] rounded-lg transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>{t.medications.undoAction}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active & Paused Medications List */}
      <section className="bg-white rounded-2xl border border-[#DDE7E5] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-bold text-[#0F2927]">{t.medications.activeMedsTitle}</h3>
          <button
            type="button"
            onClick={() => {
              setEditingMed(createEmptyMedicationDraft());
              setNewTimeInput('08:00');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B4F4A] bg-[#EAF4F2] hover:bg-[#DDE7E5] rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.medications.addManualButton}</span>
          </button>
        </div>

        {medications.length === 0 ? (
          <p className="text-sm text-[#4E6764] py-4">{t.medications.activeMedsEmpty}</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {medications.map((med) => (
              <div
                key={med.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                  med.active ? 'border-[#DDE7E5] bg-white' : 'border-[#DDE7E5] bg-[#F4F8F7] opacity-75'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-[#0F2927]">{med.name}</h4>
                        <span className="text-xs font-mono font-semibold text-[#0B4F4A] bg-[#EAF4F2] px-2 py-0.5 rounded-md tabular-nums">
                          {med.dosage}
                        </span>
                      </div>
                      <p className="text-xs text-[#4E6764] mt-0.5">
                        {t.medications.forms[med.form]} · {med.frequencyLabel} ·{' '}
                        {t.medications.mealTimings[med.mealTiming]}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                        med.active
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-[#DDE7E5] text-[#4E6764]'
                      }`}
                    >
                      {med.active ? t.medications.activeBadge : t.medications.pausedBadge}
                    </span>
                  </div>

                  <p className="text-xs font-mono text-[#0B4F4A] font-semibold tabular-nums">
                    {med.scheduleTimes.map(formatTimeDisplay).join(' · ')}
                    {med.durationDays
                      ? ` · ${med.durationDays} ${t.medications.daysSuffix}`
                      : ` · ${t.medications.ongoingLabel}`}
                  </p>

                  {med.purpose && <p className="text-xs text-[#4E6764]">{med.purpose}</p>}
                  {med.instructions && (
                    <p className="text-xs font-medium text-[#0F2927]">{med.instructions}</p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[#DDE7E5] flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleMedicationActive(med.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#4E6764] hover:text-[#0F2927] bg-[#F4F8F7] hover:bg-[#EAF4F2] rounded-lg cursor-pointer"
                  >
                    {med.active ? (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" />
                        <span>{t.medications.pauseMed}</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-3.5 h-3.5 text-[#0E8A7D]" />
                        <span>{t.medications.resumeMed}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMed({ ...med, scheduleTimes: [...med.scheduleTimes] });
                      setNewTimeInput('12:00');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B4F4A] bg-[#EAF4F2] hover:bg-[#DDE7E5] rounded-lg cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{t.medications.editMed}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMedication(med.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.medications.deleteMed}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add / Edit Medicine Modal */}
      {editingMed && (
        <div
          className="fixed inset-0 z-50 bg-[#0F2927]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveMedModal}
            className="bg-white rounded-2xl border border-[#DDE7E5] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#DDE7E5]">
              <h3 className="text-lg font-bold text-[#0F2927]">
                {medications.some((m) => m.id === editingMed.id)
                  ? t.medications.formFields.modalEditTitle
                  : t.medications.formFields.modalAddTitle}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMed(null)}
                className="p-1.5 text-[#4E6764] hover:text-[#0F2927] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block sm:col-span-2">
                <span className="text-xs font-semibold text-[#0F2927]">
                  {t.medications.formFields.name} *
                </span>
                <input
                  type="text"
                  required
                  value={editingMed.name}
                  onChange={(e) => setEditingMed({ ...editingMed, name: e.target.value })}
                  placeholder={t.medications.formFields.namePlaceholder}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#0F2927]">
                  {t.medications.formFields.dosage}
                </span>
                <input
                  type="text"
                  value={editingMed.dosage}
                  onChange={(e) => setEditingMed({ ...editingMed, dosage: e.target.value })}
                  placeholder={t.medications.formFields.dosagePlaceholder}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#0F2927]">
                  {t.medications.formFields.form}
                </span>
                <select
                  value={editingMed.form}
                  onChange={(e) =>
                    setEditingMed({ ...editingMed, form: e.target.value as MedicationForm })
                  }
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
                >
                  {MED_FORMS.map((f) => (
                    <option key={f} value={f}>
                      {t.medications.forms[f]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#0F2927]">
                  {t.medications.formFields.mealTiming}
                </span>
                <select
                  value={editingMed.mealTiming}
                  onChange={(e) =>
                    setEditingMed({
                      ...editingMed,
                      mealTiming: e.target.value as MealTiming,
                    })
                  }
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
                >
                  {MEAL_TIMINGS.map((mt) => (
                    <option key={mt} value={mt}>
                      {t.medications.mealTimings[mt]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#0F2927]">
                  {t.medications.formFields.durationDays}
                </span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={editingMed.durationDays ?? ''}
                  onChange={(e) =>
                    setEditingMed({
                      ...editingMed,
                      durationDays: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  placeholder={t.medications.formFields.durationPlaceholder}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-xs font-semibold text-[#0F2927]">
                  {t.medications.formFields.frequency}
                </span>
                <input
                  type="text"
                  value={editingMed.frequencyLabel}
                  onChange={(e) =>
                    setEditingMed({ ...editingMed, frequencyLabel: e.target.value })
                  }
                  placeholder={t.medications.formFields.frequencyPlaceholder}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
                />
              </label>
            </div>

            {/* Schedule Times */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#0F2927] block">
                {t.medications.formFields.scheduleTimes}
              </span>
              <div className="flex flex-wrap gap-2">
                {editingMed.scheduleTimes.map((tm) => (
                  <span
                    key={tm}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-semibold bg-[#EAF4F2] text-[#0B4F4A] border border-[#0E8A7D]/30 rounded-lg tabular-nums"
                  >
                    <span>{formatTimeDisplay(tm)}</span>
                    {editingMed.scheduleTimes.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingMed({
                            ...editingMed,
                            scheduleTimes: editingMed.scheduleTimes.filter((x) => x !== tm),
                          })
                        }
                        className="text-[#4E6764] hover:text-[#0F2927] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={newTimeInput}
                  onChange={(e) => setNewTimeInput(e.target.value)}
                  className="px-3 py-1.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-lg tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newTimeInput) return;
                    const updatedTimes = Array.from(
                      new Set([...editingMed.scheduleTimes, newTimeInput]),
                    ).sort();
                    setEditingMed({ ...editingMed, scheduleTimes: updatedTimes });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0B4F4A] bg-[#EAF4F2] hover:bg-[#DDE7E5] rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.medications.formFields.addTime}</span>
                </button>
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.medications.formFields.purpose}
              </span>
              <input
                type="text"
                value={editingMed.purpose}
                onChange={(e) => setEditingMed({ ...editingMed, purpose: e.target.value })}
                placeholder={t.medications.formFields.purposePlaceholder}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.medications.formFields.instructions}
              </span>
              <input
                type="text"
                value={editingMed.instructions}
                onChange={(e) => setEditingMed({ ...editingMed, instructions: e.target.value })}
                placeholder={t.medications.formFields.instructionsPlaceholder}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              />
            </label>

            <div className="pt-3 border-t border-[#DDE7E5] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingMed(null)}
                className="px-4 py-2 text-xs font-semibold text-[#4E6764] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] rounded-xl cursor-pointer"
              >
                {t.medications.cancelButton}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl cursor-pointer"
              >
                {t.medications.saveMedButton}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
