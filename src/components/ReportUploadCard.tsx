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
import {
  formatBytes,
  getFriendlyFormat,
  isImageFile,
  isPdfFile,
  uploadDocumentWithProgress,
  validateMedicalUploadFile,
  type UploadRequestError,
} from '../utils/fileUpload';

interface ReportUploadCardProps {
  onAnalysisComplete: (report: AnalyzedReport) => void;
  onLoadDemo: () => void;
  compact?: boolean;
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
    if (!selectedFile || !isImageFile(selectedFile)) {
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

    const validationErr = validateMedicalUploadFile(file);
    if (validationErr) {
      setSelectedFile(null);
      setValidationErrorKey(validationErr);
      return;
    }

    setSelectedFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    validateAndSelect(file);
    e.target.value = '';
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

  const handleAnalyze = async () => {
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

    try {
      const data = await uploadDocumentWithProgress<{ report?: AnalyzedReport }>(
        '/api/analyze-report',
        'report',
        selectedFile,
        language,
        {
          onProgress: (pct) => setUploadProgress(pct),
          onAnalyzing: () => setUploadState('analyzing'),
        },
      );

      if (!data.report) {
        setUploadState('error');
        setServerError({
          category: 'malformed_response',
          fallbackMessage: t.errors.malformed_response,
        });
        return;
      }

      const analyzedReport = data.report;
      lastAnalyzedRef.current = { signature: fileSignature, report: analyzedReport };
      setUploadState('success');
      setUploadProgress(100);
      window.setTimeout(() => {
        setUploadState('idle');
        setUploadProgress(0);
        onAnalysisComplete(analyzedReport);
      }, 300);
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

  return (
    <div className={`bg-white rounded-2xl border border-[#DDE7E5] ${compact ? 'p-6' : 'p-6 sm:p-8'}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F2927]">{t.upload.title}</h2>
          <p className="text-sm text-[#4E6764] mt-1">{t.upload.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onLoadDemo}
          disabled={isBusy}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0B4F4A] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] hover:border-[#0E8A7D] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#0E8A7D]" />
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
        } text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8A7D] ${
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
        <div className="w-12 h-12 rounded-xl bg-white border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mx-auto mb-3 shadow-xs">
          <UploadCloud className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-[#0F2927]">
          {t.upload.dropPromptPrefix}{' '}
          <span className="text-[#0B4F4A] underline underline-offset-2 decoration-[#0E8A7D]">
            {t.upload.browseFiles}
          </span>
        </p>
        <p className="text-xs text-[#4E6764] mt-1.5">{t.upload.dropHint}</p>
      </div>

      {/* File Preview & Action Bar */}
      {selectedFile && (
        <div className="mt-4 p-4 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-white border border-[#DDE7E5] flex items-center justify-center overflow-hidden shrink-0">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={t.upload.previewLabel}
                  className="w-full h-full object-cover"
                />
              ) : isPdfFile(selectedFile) ? (
                <div className="flex flex-col items-center justify-center text-[#0B4F4A]">
                  <FileText className="w-6 h-6" />
                  <span className="text-[10px] font-bold mt-0.5">PDF</span>
                </div>
              ) : (
                <ImageIcon className="w-6 h-6 text-[#0E8A7D]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#0E8A7D]">{t.upload.previewLabel}</p>
              <p className="text-sm font-bold text-[#0F2927] truncate">{selectedFile.name}</p>
              <p className="text-xs text-[#4E6764] tabular-nums mt-0.5">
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
                className="p-2 text-[#4E6764] hover:text-[#0F2927] rounded-lg hover:bg-[#DDE7E5]/60 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isBusy}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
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
          <div className="p-4 rounded-xl bg-[#EAF4F2] border border-[#0E8A7D]/30">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0F2927] mb-2">
              <span>
                {uploadState === 'uploading' ? t.upload.progressUploading : t.upload.progressAnalyzing}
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

          {uploadState === 'analyzing' && !compact && (
            <div className="p-5 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5] space-y-4">
              <p className="text-xs font-medium text-[#4E6764]">
                {t.upload.analyzingSkeletonNote}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-pulse">
                <div className="h-24 rounded-xl bg-white border border-[#DDE7E5] p-4 space-y-2.5">
                  <div className="h-3 w-28 bg-[#DDE7E5] rounded" />
                  <div className="h-5 w-20 bg-[#DDE7E5] rounded" />
                  <div className="h-2.5 w-full bg-[#EAF4F2] rounded" />
                </div>
                <div className="h-24 rounded-xl bg-white border border-[#DDE7E5] p-4 space-y-2.5">
                  <div className="h-3 w-32 bg-[#DDE7E5] rounded" />
                  <div className="h-5 w-24 bg-[#DDE7E5] rounded" />
                  <div className="h-2.5 w-full bg-[#EAF4F2] rounded" />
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

      <div className="mt-5 pt-4 border-t border-[#DDE7E5] flex items-center gap-2 text-xs text-[#4E6764]">
        <ShieldCheck className="w-4 h-4 text-[#0E8A7D] shrink-0" />
        <span>{t.upload.privacyFootnote}</span>
      </div>
    </div>
  );
}
