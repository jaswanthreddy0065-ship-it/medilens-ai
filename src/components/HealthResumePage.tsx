import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent } from 'react';
import {
  HeartPulse,
  Activity,
  Droplets,
  Scale,
  Thermometer,
  UserRound,
  Save,
  PlusCircle,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ShieldCheck,
  PhoneCall,
  Stethoscope,
  RotateCcw,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import type {
  ExtractedHealthProfile,
  GenderOption,
  PatientHealthResume,
  VitalHistoryEntry,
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

interface HealthResumePageProps {
  resume: PatientHealthResume;
  vitalHistory: VitalHistoryEntry[];
  autoFilledFromDocNotice: boolean;
  onDismissAutoFillNotice: () => void;
  onAutoFillResume: (profile: ExtractedHealthProfile) => number;
  onSaveResume: (next: PatientHealthResume) => void;
  onLogVitals: (entry: VitalHistoryEntry, updatedResume: PatientHealthResume) => void;
  onDeleteVitalEntry: (id: string) => void;
  onResetResume: () => void;
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

function getBmiCategory(
  bmi: number | null,
): 'underweight' | 'normal' | 'overweight' | 'obese' | 'notCalculated' {
  if (bmi === null) return 'notCalculated';
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

function getSpo2Status(spo2: number | null): 'normal' | 'borderline' | 'low' | 'empty' {
  if (spo2 === null) return 'empty';
  if (spo2 >= 95) return 'normal';
  if (spo2 >= 92) return 'borderline';
  return 'low';
}

function getBpStatus(
  sys: number | null,
  dia: number | null,
): 'normal' | 'elevated' | 'high' | 'low' | 'empty' {
  if (sys === null && dia === null) return 'empty';
  if ((sys !== null && sys < 90) || (dia !== null && dia < 60)) return 'low';
  if ((sys !== null && sys >= 140) || (dia !== null && dia >= 90)) return 'high';
  if ((sys !== null && sys >= 120) || (dia !== null && dia >= 80)) return 'elevated';
  return 'normal';
}

export function HealthResumePage({
  resume,
  vitalHistory,
  autoFilledFromDocNotice,
  onDismissAutoFillNotice,
  onAutoFillResume,
  onSaveResume,
  onLogVitals,
  onDeleteVitalEntry,
  onResetResume,
}: HealthResumePageProps) {
  const { language, t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isSubmittingRef = useRef(false);

  const [draft, setDraft] = useState<PatientHealthResume>(resume);
  const [checkInNote, setCheckInNote] = useState('');
  const [feedback, setFeedback] = useState<'saved' | 'logged' | null>(null);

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
  const [autoFilledCount, setAutoFilledCount] = useState(0);
  const [serverError, setServerError] = useState<{
    category?: keyof typeof t.errors;
    fallbackMessage: string;
  } | null>(null);

  useEffect(() => {
    setDraft(resume);
  }, [resume]);

  useEffect(() => {
    if (!selectedFile || !isImageFile(selectedFile)) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const validateAndSelectFile = (file: File | undefined) => {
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
    validateAndSelectFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    validateAndSelectFile(e.dataTransfer.files?.[0]);
  };

  const handleUploadAndAutoFill = async () => {
    if (!selectedFile || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setValidationErrorKey(null);
    setServerError(null);
    setUploadState('uploading');
    setUploadProgress(0);

    try {
      const data = await uploadDocumentWithProgress<{
        profile?: ExtractedHealthProfile;
        filledFields?: string[];
      }>('/api/analyze-health-resume', 'resume', selectedFile, language, {
        onProgress: (pct) => setUploadProgress(pct),
        onAnalyzing: () => setUploadState('analyzing'),
      });

      if (!data.profile || Object.keys(data.profile).length === 0) {
        setUploadState('error');
        setServerError({ fallbackMessage: t.resume.errNoProfileFields });
        return;
      }

      const appliedCount = onAutoFillResume(data.profile);
      setAutoFilledCount(appliedCount > 0 ? appliedCount : Object.keys(data.profile).length);
      setUploadProgress(100);
      setUploadState('success');
      setSelectedFile(null);
    } catch (err: unknown) {
      const uploadErr = err as UploadRequestError | undefined;
      setUploadState('error');
      if (uploadErr?.fileTooLarge) {
        setServerError({ fallbackMessage: t.upload.errFileTooLarge });
      } else if (uploadErr?.category === 'no_profile_fields') {
        setServerError({ fallbackMessage: t.resume.errNoProfileFields });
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

  const resolvedUploadError = validationErrorKey
    ? t.upload[validationErrorKey]
    : serverError
      ? serverError.category && t.errors[serverError.category]
        ? t.errors[serverError.category]
        : serverError.fallbackMessage
      : null;

  const bmiValue = useMemo(() => {
    if (!draft.heightCm || !draft.weightKg || draft.heightCm <= 0 || draft.weightKg <= 0) {
      return null;
    }
    const heightM = draft.heightCm / 100;
    return Number((draft.weightKg / (heightM * heightM)).toFixed(1));
  }, [draft.heightCm, draft.weightKg]);

  const bmiCat = getBmiCategory(bmiValue);
  const spo2Cat = getSpo2Status(draft.spo2Percent);
  const bpCat = getBpStatus(draft.bpSystolic, draft.bpDiastolic);

  const initials = useMemo(() => {
    const clean = draft.patientName.trim();
    if (!clean) return 'PT';
    const parts = clean.split(/\s+/).filter(Boolean);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');
  }, [draft.patientName]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const updated: PatientHealthResume = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    onSaveResume(updated);
    setFeedback('saved');
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const handleLogCheckIn = () => {
    const updated: PatientHealthResume = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    const entry: VitalHistoryEntry = {
      id: `vital-${Date.now()}`,
      recordedAt: new Date().toISOString(),
      spo2Percent: draft.spo2Percent,
      bpSystolic: draft.bpSystolic,
      bpDiastolic: draft.bpDiastolic,
      weightKg: draft.weightKg,
      heartRateBpm: draft.heartRateBpm,
      temperatureC: draft.temperatureC,
      bloodSugarMgDl: draft.bloodSugarMgDl,
      note: checkInNote.trim(),
    };
    onLogVitals(entry, updated);
    setCheckInNote('');
    setFeedback('logged');
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const trendData = useMemo(() => {
    return [...vitalHistory]
      .slice(0, 12)
      .reverse()
      .map((item) => ({
        label: new Date(item.recordedAt).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
        systolic: item.bpSystolic ?? undefined,
        diastolic: item.bpDiastolic ?? undefined,
        spo2: item.spo2Percent ?? undefined,
        pulse: item.heartRateBpm ?? undefined,
      }));
  }, [vitalHistory]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-[#DDE7E5] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E8A7D]">{t.resume.headerKicker}</p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F2927] mt-1">
            {t.resume.headerTitle}
          </h2>
          <p className="text-sm text-[#4E6764] mt-1 max-w-2xl">{t.resume.headerSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={onResetResume}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#4E6764] hover:text-[#0F2927] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t.resume.clearProfileButton}</span>
        </button>
      </div>

      {/* Auto-Filled from Report/Prescription Banner */}
      {autoFilledFromDocNotice && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-[#EAF4F2] border border-[#0E8A7D]/40 flex items-center justify-between gap-3 text-sm text-[#0F2927]"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#0E8A7D] shrink-0" />
            <span className="font-medium">{t.resume.autoFillFromDocNotice}</span>
          </div>
          <button
            type="button"
            onClick={onDismissAutoFillNotice}
            aria-label={t.upload.removeFileAria}
            className="p-1 text-[#4E6764] hover:text-[#0F2927] rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload Health Resume / Medical Summary to Auto-Fill */}
      <section className="bg-white rounded-2xl border border-[#DDE7E5] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#0F2927]">{t.resume.uploadCardTitle}</h3>
            <p className="text-xs text-[#4E6764] mt-1">{t.resume.uploadCardSubtitle}</p>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => !isBusy && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isBusy) {
              e.preventDefault();
              fileInputRef.current?.click();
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
          className={`rounded-2xl border-2 border-dashed transition-all px-5 py-6 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8A7D] ${
            isDragging
              ? 'border-[#0E8A7D] bg-[#EAF4F2]/70'
              : 'border-[#C5D6D3] bg-[#F4F8F7] hover:border-[#0E8A7D] hover:bg-[#EAF4F2]/40'
          } ${isBusy ? 'pointer-events-none opacity-75' : ''}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/jpg,image/pjpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="w-10 h-10 rounded-xl bg-white border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mx-auto mb-2.5">
            <UploadCloud className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-[#0F2927]">
            {t.resume.dropPromptPrefix}{' '}
            <span className="text-[#0B4F4A] underline underline-offset-2 decoration-[#0E8A7D]">
              {t.resume.browseFiles}
            </span>
          </p>
          <p className="text-xs text-[#4E6764] mt-1">{t.resume.dropHint}</p>
        </div>

        {selectedFile && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

            <div className="flex items-center gap-2 shrink-0">
              {!isBusy && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setValidationErrorKey(null);
                    setServerError(null);
                  }}
                  aria-label={t.upload.removeFileAria}
                  className="p-1.5 text-[#4E6764] hover:text-[#0F2927] rounded-lg hover:bg-[#DDE7E5]/60 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleUploadAndAutoFill()}
                disabled={isBusy}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {uploadState === 'uploading'
                        ? t.resume.uploadingButton
                        : t.resume.analyzingButton}
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.resume.autoFillButton}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {isBusy && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#EAF4F2] border border-[#0E8A7D]/30">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0F2927] mb-1.5">
              <span>
                {uploadState === 'uploading'
                  ? t.resume.uploadingButton
                  : t.resume.analyzingButton}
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
              <p className="font-semibold">{t.resume.autoFillSuccessHeading}</p>
              <p className="mt-0.5 text-emerald-800">
                {t.resume.autoFillSuccessBody(autoFilledCount)}
              </p>
            </div>
          </div>
        )}

        {resolvedUploadError && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-950"
          >
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{t.resume.uploadErrorHeading}</p>
              <p className="mt-0.5">{resolvedUploadError}</p>
            </div>
          </div>
        )}
      </section>

      {/* Live Clinical Health Resume Summary Card */}
      <section className="bg-white rounded-2xl border border-[#DDE7E5] overflow-hidden">
        <div className="bg-[#0B4F4A] text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-base font-bold tracking-wide shrink-0">
              {initials}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#5EEAD4]">{t.resume.summaryCardTitle}</p>
              <h3 className="text-lg sm:text-xl font-bold text-white" style={{ color: '#FFFFFF' }}>
                {draft.patientName.trim() || t.resume.headerTitle}
              </h3>
              <p className="text-xs text-teal-50/90 mt-0.5 tabular-nums">
                {draft.age !== null ? `${draft.age} ${t.resume.ageUnit}` : t.resume.noValue} ·{' '}
                {t.resume.genderOptions[draft.gender]} ·{' '}
                {t.resume.bloodGroupLabel}: {draft.bloodGroup || t.resume.noValue}
              </p>
            </div>
          </div>
          {draft.updatedAt && (
            <p className="text-xs text-teal-50/85 tabular-nums">
              {t.resume.lastUpdatedLabel}:{' '}
              {new Date(draft.updatedAt).toLocaleString(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
          )}
        </div>

        {/* Vital Snapshot Strip */}
        <div className="p-6 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 bg-[#F4F8F7]/60 border-b border-[#DDE7E5]">
          {/* SpO2 */}
          <div className="bg-white rounded-xl border border-[#DDE7E5] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#4E6764]">
              <span>{t.resume.spo2Label}</span>
              <Droplets className="w-4 h-4 text-[#0E8A7D] shrink-0" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F2927] font-mono tabular-nums">
              {draft.spo2Percent !== null ? `${draft.spo2Percent}%` : t.resume.noValue}
            </p>
            <p
              className={`mt-1 text-xs font-semibold flex items-center gap-1 ${
                spo2Cat === 'normal'
                  ? 'text-emerald-700'
                  : spo2Cat === 'borderline' || spo2Cat === 'low'
                    ? 'text-amber-700'
                    : 'text-[#4E6764]'
              }`}
            >
              {spo2Cat === 'normal' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              {(spo2Cat === 'borderline' || spo2Cat === 'low') && (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t.resume.spo2Status[spo2Cat]}</span>
            </p>
          </div>

          {/* Blood Pressure */}
          <div className="bg-white rounded-xl border border-[#DDE7E5] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#4E6764]">
              <span>{t.resume.bpLabel}</span>
              <HeartPulse className="w-4 h-4 text-[#0B4F4A] shrink-0" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F2927] font-mono tabular-nums">
              {draft.bpSystolic !== null || draft.bpDiastolic !== null
                ? `${draft.bpSystolic ?? '--'}/${draft.bpDiastolic ?? '--'}`
                : t.resume.noValue}
            </p>
            <p
              className={`mt-1 text-xs font-semibold flex items-center gap-1 ${
                bpCat === 'normal'
                  ? 'text-emerald-700'
                  : bpCat === 'elevated' || bpCat === 'high' || bpCat === 'low'
                    ? 'text-amber-700'
                    : 'text-[#4E6764]'
              }`}
            >
              {bpCat === 'normal' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              {(bpCat === 'elevated' || bpCat === 'high' || bpCat === 'low') && (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t.resume.bpStatus[bpCat]}</span>
            </p>
          </div>

          {/* Heart Rate */}
          <div className="bg-white rounded-xl border border-[#DDE7E5] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#4E6764]">
              <span>{t.resume.heartRateLabel}</span>
              <Activity className="w-4 h-4 text-[#0E8A7D] shrink-0" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F2927] font-mono tabular-nums">
              {draft.heartRateBpm !== null ? `${draft.heartRateBpm}` : t.resume.noValue}
            </p>
            <p className="mt-1 text-xs text-[#4E6764]">BPM</p>
          </div>

          {/* Weight & BMI */}
          <div className="bg-white rounded-xl border border-[#DDE7E5] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#4E6764]">
              <span>{t.resume.bmiLabel}</span>
              <Scale className="w-4 h-4 text-[#0B4F4A] shrink-0" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F2927] font-mono tabular-nums">
              {bmiValue !== null ? bmiValue.toFixed(1) : t.resume.noValue}
            </p>
            <p className="mt-1 text-xs font-medium text-[#4E6764]">
              {t.resume.bmiCategories[bmiCat]}
              {draft.weightKg !== null ? ` · ${draft.weightKg} kg` : ''}
            </p>
          </div>

          {/* Temperature */}
          <div className="bg-white rounded-xl border border-[#DDE7E5] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#4E6764]">
              <span>{t.resume.temperatureLabel}</span>
              <Thermometer className="w-4 h-4 text-[#0E8A7D] shrink-0" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F2927] font-mono tabular-nums">
              {draft.temperatureC !== null ? `${draft.temperatureC}°C` : t.resume.noValue}
            </p>
            <p className="mt-1 text-xs text-[#4E6764]">36.1–37.2°C</p>
          </div>

          {/* Blood Sugar */}
          <div className="bg-white rounded-xl border border-[#DDE7E5] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#4E6764]">
              <span>{t.resume.bloodSugarLabel}</span>
              <Stethoscope className="w-4 h-4 text-[#0B4F4A] shrink-0" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F2927] font-mono tabular-nums">
              {draft.bloodSugarMgDl !== null ? `${draft.bloodSugarMgDl}` : t.resume.noValue}
            </p>
            <p className="mt-1 text-xs text-[#4E6764]">mg/dL</p>
          </div>
        </div>

        {/* Clinical Context Bar */}
        {(draft.allergies || draft.chronicConditions || draft.primaryDoctor || draft.emergencyContact) && (
          <div className="px-6 py-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs bg-white">
            <div>
              <p className="font-semibold text-[#4E6764]">{t.resume.allergiesLabel}</p>
              <p className="mt-1 font-medium text-[#0F2927]">{draft.allergies || t.resume.noValue}</p>
            </div>
            <div>
              <p className="font-semibold text-[#4E6764]">{t.resume.chronicConditionsLabel}</p>
              <p className="mt-1 font-medium text-[#0F2927]">
                {draft.chronicConditions || t.resume.noValue}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#4E6764]">{t.resume.primaryDoctorLabel}</p>
              <p className="mt-1 font-medium text-[#0F2927]">
                {draft.primaryDoctor || t.resume.noValue}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#4E6764] flex items-center gap-1">
                <PhoneCall className="w-3.5 h-3.5 text-[#0E8A7D]" />
                <span>{t.resume.emergencyContactLabel}</span>
              </p>
              <p className="mt-1 font-medium text-[#0F2927]">
                {draft.emergencyContact || t.resume.noValue}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Editable General Health Resume & Vitals Form */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-[#DDE7E5] p-6 space-y-8"
      >
        {/* Demographics */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#DDE7E5]">
            <UserRound className="w-4 h-4 text-[#0B4F4A]" />
            <h3 className="text-base font-bold text-[#0F2927]">
              {t.resume.demographicsSectionTitle}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.patientNameLabel}
              </span>
              <input
                type="text"
                value={draft.patientName}
                onChange={(e) => setDraft({ ...draft, patientName: e.target.value })}
                placeholder={t.resume.patientNamePlaceholder}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">{t.resume.ageLabel}</span>
              <input
                type="number"
                min={0}
                max={125}
                value={draft.age ?? ''}
                onChange={(e) => setDraft({ ...draft, age: parseOptionalNumber(e.target.value) })}
                placeholder="34"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">{t.resume.genderLabel}</span>
              <select
                value={draft.gender}
                onChange={(e) => setDraft({ ...draft, gender: e.target.value as GenderOption })}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              >
                <option value="female">{t.resume.genderOptions.female}</option>
                <option value="male">{t.resume.genderOptions.male}</option>
                <option value="other">{t.resume.genderOptions.other}</option>
                <option value="prefer_not_to_say">{t.resume.genderOptions.prefer_not_to_say}</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.bloodGroupLabel}
              </span>
              <select
                value={draft.bloodGroup}
                onChange={(e) => setDraft({ ...draft, bloodGroup: e.target.value })}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              >
                <option value="">{t.resume.bloodGroupPlaceholder}</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">{t.resume.heightLabel}</span>
              <input
                type="number"
                step="0.1"
                min={30}
                max={260}
                value={draft.heightCm ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, heightCm: parseOptionalNumber(e.target.value) })
                }
                placeholder="168"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">{t.resume.weightLabel}</span>
              <input
                type="number"
                step="0.1"
                min={2}
                max={400}
                value={draft.weightKg ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, weightKg: parseOptionalNumber(e.target.value) })
                }
                placeholder="65.5"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
              />
            </label>
          </div>
        </div>

        {/* Vitals */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#DDE7E5]">
            <HeartPulse className="w-4 h-4 text-[#0E8A7D]" />
            <h3 className="text-base font-bold text-[#0F2927]">{t.resume.vitalsSectionTitle}</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">{t.resume.spo2Label}</span>
              <input
                type="number"
                min={50}
                max={100}
                value={draft.spo2Percent ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, spo2Percent: parseOptionalNumber(e.target.value) })
                }
                placeholder="98"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.bpSystolicLabel}
              </span>
              <input
                type="number"
                min={50}
                max={280}
                value={draft.bpSystolic ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, bpSystolic: parseOptionalNumber(e.target.value) })
                }
                placeholder="118"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.bpDiastolicLabel}
              </span>
              <input
                type="number"
                min={30}
                max={180}
                value={draft.bpDiastolic ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, bpDiastolic: parseOptionalNumber(e.target.value) })
                }
                placeholder="78"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.heartRateLabel}
              </span>
              <input
                type="number"
                min={25}
                max={240}
                value={draft.heartRateBpm ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, heartRateBpm: parseOptionalNumber(e.target.value) })
                }
                placeholder="72"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.temperatureLabel}
              </span>
              <input
                type="number"
                step="0.1"
                min={30}
                max={44}
                value={draft.temperatureC ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, temperatureC: parseOptionalNumber(e.target.value) })
                }
                placeholder="36.7"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.bloodSugarLabel}
              </span>
              <input
                type="number"
                step="0.1"
                min={20}
                max={800}
                value={draft.bloodSugarMgDl ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, bloodSugarMgDl: parseOptionalNumber(e.target.value) })
                }
                placeholder="95"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] tabular-nums"
              />
            </label>
          </div>
        </div>

        {/* Allergies & Clinical History */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#DDE7E5]">
            <Stethoscope className="w-4 h-4 text-[#0B4F4A]" />
            <h3 className="text-base font-bold text-[#0F2927]">
              {t.resume.clinicalHistorySectionTitle}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.allergiesLabel}
              </span>
              <input
                type="text"
                value={draft.allergies}
                onChange={(e) => setDraft({ ...draft, allergies: e.target.value })}
                placeholder={t.resume.allergiesPlaceholder}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.chronicConditionsLabel}
              </span>
              <input
                type="text"
                value={draft.chronicConditions}
                onChange={(e) => setDraft({ ...draft, chronicConditions: e.target.value })}
                placeholder={t.resume.chronicConditionsPlaceholder}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.primaryDoctorLabel}
              </span>
              <input
                type="text"
                value={draft.primaryDoctor}
                onChange={(e) => setDraft({ ...draft, primaryDoctor: e.target.value })}
                placeholder={t.resume.primaryDoctorPlaceholder}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F2927]">
                {t.resume.emergencyContactLabel}
              </span>
              <input
                type="text"
                value={draft.emergencyContact}
                onChange={(e) => setDraft({ ...draft, emergencyContact: e.target.value })}
                placeholder={t.resume.emergencyContactPlaceholder}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-[#0F2927]">{t.resume.notesLabel}</span>
            <textarea
              rows={2}
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              placeholder={t.resume.notesPlaceholder}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
            />
          </label>
        </div>

        {/* Save & Log Vitals Actions */}
        <div className="pt-4 border-t border-[#DDE7E5] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="text"
              value={checkInNote}
              onChange={(e) => setCheckInNote(e.target.value)}
              placeholder={t.resume.historyNotePlaceholder}
              className="flex-1 px-3.5 py-2.5 text-sm bg-[#F4F8F7] border border-[#DDE7E5] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
            />
            <button
              type="button"
              onClick={handleLogCheckIn}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B4F4A] bg-[#EAF4F2] hover:bg-[#DDE7E5] border border-[#0E8A7D]/40 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t.resume.logVitalsButton}</span>
            </button>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.resume.saveButton}</span>
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-950 font-medium"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              {feedback === 'saved' ? t.resume.savedNotice : t.resume.loggedNotice}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-[#4E6764]">
          <ShieldCheck className="w-4 h-4 text-[#0E8A7D] shrink-0" />
          <span>{t.resume.exportPrintHint}</span>
        </div>
      </form>

      {/* Vitals History Chart & Table */}
      <section className="bg-white rounded-2xl border border-[#DDE7E5] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-bold text-[#0F2927]">{t.resume.historyTitle}</h3>
          <span className="text-xs font-mono text-[#4E6764] tabular-nums">
            {vitalHistory.length}
          </span>
        </div>

        {vitalHistory.length >= 2 && (
          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E5" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#4E6764' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4E6764' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="systolic"
                  name={t.resume.bpSystolicLabel}
                  stroke="#0B4F4A"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="diastolic"
                  name={t.resume.bpDiastolicLabel}
                  stroke="#0E8A7D"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="spo2"
                  name={t.resume.spo2Label}
                  stroke="#0284C7"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {vitalHistory.length === 0 ? (
          <div className="py-8 text-center bg-[#F4F8F7] rounded-xl border border-[#DDE7E5] px-4">
            <p className="text-sm text-[#4E6764]">{t.resume.historyEmpty}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DDE7E5] text-xs font-semibold text-[#4E6764]">
                  <th className="py-2.5 pr-4">{t.resume.colDate}</th>
                  <th className="py-2.5 pr-4">{t.resume.colBp}</th>
                  <th className="py-2.5 pr-4">{t.resume.colSpo2}</th>
                  <th className="py-2.5 pr-4">{t.resume.colPulse}</th>
                  <th className="py-2.5 pr-4">{t.resume.colWeight}</th>
                  <th className="py-2.5 pr-4">{t.resume.colTemp}</th>
                  <th className="py-2.5 pr-4">{t.resume.colSugar}</th>
                  <th className="py-2.5 pr-4">{t.resume.colNote}</th>
                  <th className="py-2.5 text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E5]">
                {vitalHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F4F8F7]/60">
                    <td className="py-3 pr-4 text-xs text-[#4E6764] whitespace-nowrap tabular-nums">
                      {new Date(item.recordedAt).toLocaleString(undefined, {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#0F2927] whitespace-nowrap tabular-nums">
                      {item.bpSystolic !== null || item.bpDiastolic !== null
                        ? `${item.bpSystolic ?? '--'}/${item.bpDiastolic ?? '--'}`
                        : t.resume.noValue}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#0F2927] whitespace-nowrap tabular-nums">
                      {item.spo2Percent !== null ? `${item.spo2Percent}%` : t.resume.noValue}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#0F2927] whitespace-nowrap tabular-nums">
                      {item.heartRateBpm !== null ? `${item.heartRateBpm}` : t.resume.noValue}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#0F2927] whitespace-nowrap tabular-nums">
                      {item.weightKg !== null ? `${item.weightKg} kg` : t.resume.noValue}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#0F2927] whitespace-nowrap tabular-nums">
                      {item.temperatureC !== null ? `${item.temperatureC}°C` : t.resume.noValue}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#0F2927] whitespace-nowrap tabular-nums">
                      {item.bloodSugarMgDl !== null ? `${item.bloodSugarMgDl}` : t.resume.noValue}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#4E6764] max-w-[220px] truncate">
                      {item.note || t.resume.noValue}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteVitalEntry(item.id)}
                        aria-label={t.resume.deleteEntryAria}
                        className="p-1.5 text-[#4E6764] hover:text-amber-700 rounded-lg hover:bg-[#EAF4F2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
