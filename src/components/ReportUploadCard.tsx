import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AnalyzedReport, SupportedLanguage } from '../types/medical';

interface ReportUploadCardProps {
  language: SupportedLanguage;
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

export function ReportUploadCard({
  language,
  onAnalysisComplete,
  onLoadDemo,
  compact = false,
}: ReportUploadCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'analyzing' | 'error'>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);

  const validateAndSelect = (file: File | undefined) => {
    setValidationError(null);
    setServerError(null);
    setUploadState('idle');

    if (!file) return;

    const validMime = ACCEPTED_TYPES.has(file.type) || (!file.type && getExtensionAccepted(file.name));
    if (!validMime) {
      setSelectedFile(null);
      setValidationError('Unsupported file format. Please upload a PDF, JPG, or PNG medical report.');
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setValidationError('The selected file appears empty.');
      return;
    }

    if (file.size > MAX_BYTES) {
      setSelectedFile(null);
      setValidationError('File is larger than 10 MB. Please upload a smaller PDF or image.');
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
    setValidationError(null);
    setServerError(null);
    setUploadState('idle');
    setUploadProgress(0);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleAnalyze = () => {
    if (!selectedFile) return;

    setValidationError(null);
    setServerError(null);
    setUploadState('uploading');
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('report', selectedFile);
    formData.append('language', language);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/analyze-report', true);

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
      try {
        const data = JSON.parse(xhr.responseText || '{}') as {
          report?: AnalyzedReport;
          error?: string;
        };

        if (xhr.status >= 200 && xhr.status < 300 && data.report) {
          setUploadState('idle');
          setUploadProgress(0);
          onAnalysisComplete(data.report);
        } else {
          setUploadState('error');
          setServerError(
            data.error || 'Could not analyze this medical report. Please verify the file and try again.',
          );
        }
      } catch {
        setUploadState('error');
        setServerError('Received an unexpected response from the analysis server.');
      }
    };

    xhr.onerror = () => {
      setUploadState('error');
      setServerError('Network error while uploading the report. Please check your connection and try again.');
    };

    xhr.send(formData);
  };

  const isBusy = uploadState === 'uploading' || uploadState === 'analyzing';

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 ${compact ? 'p-6' : 'p-6 sm:p-8'}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-slate-900">
            Upload Medical Laboratory Report
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Accepted formats: PDF, JPG, PNG (max 10 MB). Processed transiently in memory.
          </p>
        </div>
        <button
          type="button"
          onClick={onLoadDemo}
          disabled={isBusy}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Load Sample Demo Report</span>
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
        aria-label="Drop medical report file here or click to browse"
        className={`rounded-xl border-2 border-dashed transition-colors px-6 ${
          compact ? 'py-7' : 'py-10'
        } text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
          isDragging
            ? 'border-sky-600 bg-sky-50/70'
            : 'border-slate-300 bg-slate-50/70 hover:border-sky-500 hover:bg-sky-50/30'
        } ${isBusy ? 'pointer-events-none opacity-75' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-sky-700 mx-auto mb-3">
          <UploadCloud className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-900">
          Drag and drop your lab report here, or <span className="text-sky-700 underline underline-offset-2">browse files</span>
        </p>
        <p className="text-xs text-slate-500 mt-1.5">
          Digital lab PDFs or clear photos/scans in JPG or PNG format
        </p>
      </div>

      {/* Selected file bar */}
      {selectedFile && (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
              {selectedFile.type === 'application/pdf' ? (
                <FileText className="w-5 h-5 text-sky-700" />
              ) : (
                <ImageIcon className="w-5 h-5 text-cyan-700" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{selectedFile.name}</p>
              <p className="text-xs text-slate-500 tabular-nums">
                {formatBytes(selectedFile.size)} · {selectedFile.type || 'Report file'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!isBusy && (
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Remove selected file"
                className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isBusy}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{uploadState === 'uploading' ? 'Uploading...' : 'Analyzing with AI...'}</span>
                </>
              ) : (
                <span>Analyze Report</span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Progress Indicator */}
      {isBusy && (
        <div className="mt-4 p-4 rounded-xl bg-sky-50 border border-sky-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2">
            <span>
              {uploadState === 'uploading'
                ? 'Sending report securely to analysis service...'
                : 'Extracting parameters, reference ranges, and simple explanations with Gemini AI...'}
            </span>
            <span className="font-mono tabular-nums">{uploadProgress}%</span>
          </div>
          <div className="w-full h-2 bg-sky-100 rounded-full overflow-hidden">
            <div
              className={`h-full bg-sky-600 transition-all duration-200 ${
                uploadState === 'analyzing' ? 'animate-pulse' : ''
              }`}
              style={{ width: `${uploadState === 'uploading' ? uploadProgress : 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Validation or Server Error */}
      {(validationError || serverError) && (
        <div
          role="alert"
          className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-sm text-amber-950"
        >
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Unable to process report</p>
            <p className="mt-0.5 text-amber-900">{validationError || serverError}</p>
          </div>
        </div>
      )}

      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
        <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0" />
        <span>
          Files are never stored permanently on disk or logged. Analysis is educational and not a
          medical diagnosis.
        </span>
      </div>
    </div>
  );
}
