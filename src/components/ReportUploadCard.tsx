import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { AnalyzedReport } from '../types/medical';

interface ReportUploadCardProps {
  onAnalysisComplete: (report: AnalyzedReport) => void;
  onLoadDemo: () => void;
  compact?: boolean;
}

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getExtensionAccepted(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return lower.endsWith('.pdf') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png');
}

function getFriendlyFormat(file: File): string {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) return 'PDF';
  if (file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')) return 'PNG';
  return 'JPG';
}

export function ReportUploadCard({
  onAnalysisComplete,
  onLoadDemo,
  compact = false,
}: ReportUploadCardProps) {
  const { language, t } = useLanguage();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isSubmittingRef = useRef(false);
  const lastAnalyzedRef = useRef<{ signature: string; report: AnalyzedReport } | null>(null);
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

  useEffect(() => {
    if (!selectedFile || !selectedFile.type.startsWith('image/')) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedFile]);

  const validateAndSelect = (file: File | undefined) => {
    if (isSubmittingRef.current) return;
    setValidationErrorKey(null);
    setServerError(null);
    setUploadState('idle');

    if (!file) return;

    const validMime = ACCEPTED_TYPES.has(file.type) || (!file.type && getExtensionAccepted(file.name));
    if (!validMime) {
      setSelectedFile(null);
      setValidationErrorKey('errUnsupportedType');
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setValidationErrorKey('errEmptyFile');
      return;
    }

    if (file.size > MAX_BYTES) {
      setSelectedFile(null);
      setValidationErrorKey('errFileTooLarge');
      return;
    }

    setSelectedFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    validateAndSelect(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    validateAndSelect(file);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setValidationErrorKey(null);
    setServerError(null);
    setUploadState('idle');
    setUploadProgress(0);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleAnalyze = () => {
    if (!selectedFile || isSubmittingRef.current) return;

    const fileSignature = `${selectedFile.name}:${selectedFile.size}:${selectedFile.lastModified}:${language}`;
    if (lastAnalyzedRef.current && lastAnalyzedRef.current.signature === fileSignature) {
      onAnalysisComplete(lastAnalyzedRef.current.report);
      return;
    }

    isSubmittingRef.current = true;
    setValidationErrorKey(null);
    setServerError(null);
    setUploadState('uploading');
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('report', selectedFile);
    formData.append('language', language);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/analyze-report', true);
    xhr.timeout = 90000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        setUploadProgress(pct);
        if (pct >= 100) {
          setUploadState('analyzing');
        }
      }
    };

    xhr.upload.onload = () => {
      setUploadProgress(100);
      setUploadState('analyzing');
    };

    xhr.onload = () => {
      isSubmittingRef.current = false;
      try {
        const data = JSON.parse(xhr.responseText || '{}') as {
          report?: AnalyzedReport;
          error?: string;
          errorCategory?: keyof typeof t.errors;
        };

        if (xhr.status >= 200 && xhr.status < 300 && data.report) {
          const analyzedReport = data.report;
          lastAnalyzedRef.current = { signature: fileSignature, report: analyzedReport };
          setUploadState('success');
          setUploadProgress(100);
          window.setTimeout(() => {
            setUploadState('idle');
            setUploadProgress(0);
            onAnalysisComplete(analyzedReport);
          }, 300);
        } else {
          setUploadState('error');
          setServerError({
            category: data.errorCategory,
            fallbackMessage: data.error || t.upload.errGenericUpload,
          });
        }
      } catch {
        setUploadState('error');
        setServerError({ fallbackMessage: t.upload.errMalformedServer });
      }
    };

    xhr.onerror = () => {
      isSubmittingRef.current = false;
      setUploadState('error');
      setServerError({
        category: 'network_failure',
        fallbackMessage: t.errors.network_failure,
      });
    };

    xhr.ontimeout = () => {
      isSubmittingRef.current = false;
      setUploadState('error');
      setServerError({
        category: 'network_failure',
        fallbackMessage: t.errors.network_failure,
      });
    };

    xhr.send(formData);
  };

  const isBusy = uploadState === 'uploading' || uploadState === 'analyzing';

  const resolvedErrorMessage = validationErrorKey
    ? t.upload[validationErrorKey]
    : serverError
      ? serverError.category && t.errors[serverError.category]
        ? t.errors[serverError.category]
        : serverError.fallbackMessage
      : null;

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 ${compact ? 'p-6' : 'p-6 sm:p-8'}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#172B4D]">{t.upload.title}</h2>
          <p className="text-sm text-[#718096] mt-1">{t.upload.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onLoadDemo}
          disabled={isBusy}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#173B67] bg-[#F6F9FC] hover:bg-sky-50 border border-slate-200 hover:border-[#4DA8DA] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#20B8C5]" />
          <span>{t.common.loadSampleDemo}</span>
        </button>
      </div>

      {/* Dropzone */}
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
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        aria-label={t.upload.title}
        className={`rounded-2xl border-2 border-dashed transition-all px-6 ${
          compact ? 'py-8' : 'py-12'
        } text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8DA] ${
          isDragging
            ? 'border-[#20B8C5] bg-cyan-50/40'
            : 'border-slate-300 bg-[#F6F9FC] hover:border-[#4DA8DA] hover:bg-sky-50/30'
        } ${isBusy ? 'pointer-events-none opacity-75' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#173B67] mx-auto mb-3 shadow-xs">
          <UploadCloud className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-[#172B4D]">
          {t.upload.dropPromptPrefix}{' '}
          <span className="text-[#173B67] underline underline-offset-2 decoration-[#4DA8DA]">
            {t.upload.browseFiles}
          </span>
        </p>
        <p className="text-xs text-[#718096] mt-1.5">{t.upload.dropHint}</p>
      </div>

      {/* File Preview & Action Bar */}
      {selectedFile && (
        <div className="mt-4 p-4 rounded-xl bg-[#F6F9FC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={t.upload.previewLabel}
                  className="w-full h-full object-cover"
                />
              ) : selectedFile.type === 'application/pdf' ? (
                <div className="flex flex-col items-center justify-center text-[#173B67]">
                  <FileText className="w-6 h-6" />
                  <span className="text-[10px] font-bold mt-0.5">PDF</span>
                </div>
              ) : (
                <ImageIcon className="w-6 h-6 text-[#4DA8DA]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#4DA8DA]">{t.upload.previewLabel}</p>
              <p className="text-sm font-bold text-[#172B4D] truncate">{selectedFile.name}</p>
              <p className="text-xs text-[#718096] tabular-nums mt-0.5">
                {getFriendlyFormat(selectedFile)} · {formatBytes(selectedFile.size)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!isBusy && (
              <button
                type="button"
                onClick={clearSelection}
                aria-label={t.upload.removeFileAria}
                className="p-2 text-[#718096] hover:text-[#172B4D] rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isBusy}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {uploadState === 'uploading' ? t.upload.uploadingButton : t.upload.analyzingButton}
                  </span>
                </>
              ) : (
                <span>{t.upload.analyzeButton}</span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Upload Progress & Analyzing Skeleton */}
      {isBusy && (
        <div className="mt-4 space-y-4">
          <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200">
            <div className="flex items-center justify-between text-xs font-semibold text-[#172B4D] mb-2">
              <span>
                {uploadState === 'uploading' ? t.upload.progressUploading : t.upload.progressAnalyzing}
              </span>
              <span className="font-mono tabular-nums">{uploadProgress}%</span>
            </div>
            <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-sky-100">
              <div
                className={`h-full bg-[#20B8C5] transition-all duration-200 ${
                  uploadState === 'analyzing' ? 'animate-pulse' : ''
                }`}
                style={{ width: `${uploadState === 'uploading' ? uploadProgress : 100}%` }}
              />
            </div>
          </div>

          {uploadState === 'analyzing' && !compact && (
            <div className="p-5 rounded-xl bg-[#F6F9FC] border border-slate-200 space-y-4">
              <p className="text-xs font-medium text-[#718096]">
                {t.upload.analyzingSkeletonNote}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-pulse">
                <div className="h-24 rounded-xl bg-white border border-slate-200 p-4 space-y-2.5">
                  <div className="h-3 w-28 bg-slate-200 rounded" />
                  <div className="h-5 w-20 bg-slate-200 rounded" />
                  <div className="h-2.5 w-full bg-slate-100 rounded" />
                </div>
                <div className="h-24 rounded-xl bg-white border border-slate-200 p-4 space-y-2.5">
                  <div className="h-3 w-32 bg-slate-200 rounded" />
                  <div className="h-5 w-24 bg-slate-200 rounded" />
                  <div className="h-2.5 w-full bg-slate-100 rounded" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Success State */}
      {uploadState === 'success' && (
        <div
          role="status"
          className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-sm text-emerald-950"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">{t.upload.successHeading}</p>
            <p className="mt-0.5 text-xs text-emerald-800">{t.upload.successBody}</p>
          </div>
        </div>
      )}

      {/* Validation or Server Error */}
      {resolvedErrorMessage && (
        <div
          role="alert"
          className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-sm text-amber-950"
        >
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">{t.upload.errorHeading}</p>
            <p className="mt-0.5 text-amber-900">{resolvedErrorMessage}</p>
          </div>
        </div>
      )}

      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-[#718096]">
        <ShieldCheck className="w-4 h-4 text-[#20B8C5] shrink-0" />
        <span>{t.upload.privacyFootnote}</span>
      </div>
    </div>
  );
}
