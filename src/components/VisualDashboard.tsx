import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';
import {
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  HelpCircle,
  Download,
  Search,
  LayoutGrid,
  Table as TableIcon,
  MessageSquareText,
  FileWarning,
  Loader2,
  Upload,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import type {
  AnalyzedReport,
  MedicalParameter,
  ParameterStatus,
  SupportedLanguage,
} from '../types/medical';
import { downloadReportPdf } from '../utils/pdfExport';

interface VisualDashboardProps {
  report: AnalyzedReport | null;
  isTranslating: boolean;
  translationError: string | null;
  onGoToUpload: () => void;
  onLoadDemo: () => void;
  onOpenChat: (prefill?: string) => void;
}

const STATUS_META: Record<
  ParameterStatus,
  {
    label: Record<SupportedLanguage, string>;
    badgeClass: string;
    barColor: string;
  }
> = {
  within_range: {
    label: {
      en: 'Within Range',
      te: 'సాధారణ పరిధిలో',
      hi: 'सामान्य सीमा में',
    },
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    barColor: '#16A34A',
  },
  above_range: {
    label: {
      en: 'Above Range',
      te: 'పరిధి కంటే ఎక్కువ',
      hi: 'सीमा से अधिक',
    },
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    barColor: '#D97706',
  },
  below_range: {
    label: {
      en: 'Below Range',
      te: 'పరిధి కంటే తక్కువ',
      hi: 'सीमा से कम',
    },
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    barColor: '#0284C7',
  },
  unavailable: {
    label: {
      en: 'Unavailable / Uncertain',
      te: 'అందుబాటులో లేదు',
      hi: 'अनुपलब्ध / अनिश्चित',
    },
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    barColor: '#64748B',
  },
};

function StatusIcon({ status }: { status: ParameterStatus }) {
  if (status === 'within_range') return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
  if (status === 'above_range') return <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />;
  if (status === 'below_range') return <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />;
  return <HelpCircle className="w-3.5 h-3.5 shrink-0" />;
}

interface NormalizedChartDatum {
  name: string;
  shortName: string;
  normalizedPct: number;
  status: ParameterStatus;
  measuredDisplay: string;
  rangeDisplay: string;
}

function buildNormalizedChartData(parameters: MedicalParameter[]): NormalizedChartDatum[] {
  const rows: NormalizedChartDatum[] = [];

  for (const p of parameters) {
    if (p.numericValue === null) continue;
    let pct: number | null = null;

    if (p.referenceMin !== null && p.referenceMax !== null && p.referenceMax > p.referenceMin) {
      pct = ((p.numericValue - p.referenceMin) / (p.referenceMax - p.referenceMin)) * 100;
    } else if (p.referenceMax !== null && p.referenceMax > 0 && p.referenceMin === null) {
      pct = (p.numericValue / p.referenceMax) * 100;
    } else if (p.referenceMin !== null && p.referenceMin > 0 && p.referenceMax === null) {
      pct = (p.numericValue / p.referenceMin) * 100;
    }

    if (pct === null || !Number.isFinite(pct)) continue;

    const clamped = Math.max(-35, Math.min(165, Math.round(pct * 10) / 10));
    const unitSuffix = p.unit !== 'Unavailable' ? ` ${p.unit}` : '';
    const shortName =
      p.testName.length > 22 ? `${p.testName.slice(0, 20)}...` : p.testName;

    rows.push({
      name: p.testName,
      shortName,
      normalizedPct: clamped,
      status: p.status,
      measuredDisplay: `${p.measuredValue}${unitSuffix}`,
      rangeDisplay: `${p.referenceRangeText}${unitSuffix}`,
    });
  }

  return rows.slice(0, 14);
}

export function VisualDashboard({
  report,
  isTranslating,
  translationError,
  onGoToUpload,
  onLoadDemo,
  onOpenChat,
}: VisualDashboardProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | ParameterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const counts = useMemo(() => {
    if (!report) {
      return { total: 0, within: 0, above: 0, below: 0, unavailable: 0 };
    }
    return {
      total: report.parameters.length,
      within: report.parameters.filter((p) => p.status === 'within_range').length,
      above: report.parameters.filter((p) => p.status === 'above_range').length,
      below: report.parameters.filter((p) => p.status === 'below_range').length,
      unavailable: report.parameters.filter((p) => p.status === 'unavailable').length,
    };
  }, [report]);

  const normalizedChartData = useMemo(
    () => (report ? buildNormalizedChartData(report.parameters) : []),
    [report],
  );

  const statusDistributionData = useMemo(() => {
    if (!report) return [];
    const lang = report.language;
    return [
      {
        label: STATUS_META.within_range.label[lang],
        count: counts.within,
        color: STATUS_META.within_range.barColor,
      },
      {
        label: STATUS_META.above_range.label[lang],
        count: counts.above,
        color: STATUS_META.above_range.barColor,
      },
      {
        label: STATUS_META.below_range.label[lang],
        count: counts.below,
        color: STATUS_META.below_range.barColor,
      },
      {
        label: STATUS_META.unavailable.label[lang],
        count: counts.unavailable,
        color: STATUS_META.unavailable.barColor,
      },
    ];
  }, [report, counts]);

  const filteredParameters = useMemo(() => {
    if (!report) return [];
    const q = searchQuery.trim().toLowerCase();
    return report.parameters.filter((p) => {
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchesQuery =
        !q ||
        p.testName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.simpleExplanation.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [report, statusFilter, searchQuery]);

  if (!report) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-2xl mx-auto my-8">
        <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 mx-auto mb-4">
          <Upload className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-semibold text-slate-900">No Report Analyzed Yet</h2>
        <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
          Upload a medical laboratory report in PDF, JPG, or PNG format to view extracted values,
          reference-range charts, and plain-language explanations, or load the fictional sample
          demonstration report.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Lab Report</span>
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Load Sample Demo Report</span>
          </button>
        </div>
      </div>
    );
  }

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    try {
      await downloadReportPdf(report);
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sample Demo Notice */}
      {report.isSampleDemo && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <FileWarning className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-950">
                Fictional Demonstration Data
              </p>
              <p className="text-xs text-amber-900 mt-0.5">
                You are viewing a sample demonstration report. Upload your own PDF, JPG, or PNG
                laboratory report at any time for real Gemini AI analysis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToUpload}
            className="px-3.5 py-2 text-xs font-semibold text-amber-950 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Upload Real Report
          </button>
        </div>
      )}

      {/* Translating / Error Banners */}
      {isTranslating && (
        <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center gap-2.5 text-sm text-sky-900">
          <Loader2 className="w-4 h-4 animate-spin text-sky-700" />
          <span>Translating explanations while preserving clinical terms, values, and units...</span>
        </div>
      )}
      {translationError && (
        <div role="alert" className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-900">
          {translationError}
        </div>
      )}

      {/* Report Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {report.labName} · {report.reportDate} · {report.fileName}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            {report.reportTitle}
          </h2>
          <p className="text-sm text-slate-600 mt-1.5">{report.patientContextNote}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenChat()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4" />
            <span>Ask MediLens AI</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isExportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Download PDF Summary</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Extracted Parameters</p>
          <p className="mt-2 text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {counts.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">Parsed from uploaded report</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
            <span>{STATUS_META.within_range.label[report.language]}</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="mt-2 text-3xl font-bold text-emerald-700 font-mono tabular-nums">
            {counts.within}
          </p>
          <p className="mt-1 text-xs text-slate-500">Inside stated lab interval</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-amber-700">
            <span>{STATUS_META.above_range.label[report.language]}</span>
            <ArrowUpRight className="w-4 h-4" />
          </div>
          <p className="mt-2 text-3xl font-bold text-amber-700 font-mono tabular-nums">
            {counts.above}
          </p>
          <p className="mt-1 text-xs text-slate-500">Higher than upper lab bound</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-sky-700">
            <span>{STATUS_META.below_range.label[report.language]}</span>
            <ArrowDownRight className="w-4 h-4" />
          </div>
          <p className="mt-2 text-3xl font-bold text-sky-700 font-mono tabular-nums">
            {counts.below}
          </p>
          <p className="mt-1 text-xs text-slate-500">Lower than lower lab bound</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Measured Values vs. Laboratory Reference Interval
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                0% marks the lower lab limit and 100% marks the upper lab limit. Hover any bar for exact units.
              </p>
            </div>
            {/* Explicit Legend */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
                Within
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-600" />
                Above
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-600" />
                Below
              </span>
            </div>
          </div>

          {normalizedChartData.length > 0 ? (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={normalizedChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 24, left: 10, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 150]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={150}
                    tick={{ fontSize: 11, fill: '#1E293B' }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const item = payload[0].payload as NormalizedChartDatum;
                      return (
                        <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm text-xs">
                          <p className="font-semibold text-slate-900">{item.name}</p>
                          <p className="mt-1 text-slate-700 font-mono tabular-nums">
                            Measured: <span className="font-semibold">{item.measuredDisplay}</span>
                          </p>
                          <p className="text-slate-600 font-mono tabular-nums">
                            Ref Range: {item.rangeDisplay}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine x={0} stroke="#0F172A" strokeDasharray="3 3" />
                  <ReferenceLine
                    x={100}
                    stroke="#0F172A"
                    strokeDasharray="3 3"
                    label={{ value: 'Upper Limit', position: 'top', fill: '#475569', fontSize: 10 }}
                  />
                  <Bar dataKey="normalizedPct" radius={[0, 4, 4, 0]} barSize={16}>
                    {normalizedChartData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={STATUS_META[entry.status].barColor} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
              No numeric parameters with explicit reference bounds were available to plot.
            </div>
          )}
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Status Distribution</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Count of parameters by laboratory range comparison
            </p>
          </div>
          <div className="h-64 w-full my-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusDistributionData} margin={{ top: 10, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#334155' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  formatter={(value) => [`${value} tests`, 'Count']}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={36}>
                  {statusDistributionData.map((entry, idx) => (
                    <Cell key={`dist-${idx}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
            Out-of-range classifications reflect numerical comparison only, not medical diagnoses.
          </p>
        </div>
      </div>

      {/* Report Summary & Observations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900">Report Summary</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{report.summary.overview}</p>

          {report.summary.keyObservations.length > 0 && (
            <div className="pt-2">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Key Observations
              </h4>
              <ul className="space-y-2 text-sm text-slate-700">
                {report.summary.keyObservations.map((obs, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="text-sky-700 font-semibold mt-0.5">·</span>
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Stethoscope className="w-4 h-4 text-sky-700" />
            <h3 className="text-base font-semibold">Questions to Ask Your Doctor</h3>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {report.summary.questionsForDoctor.map((q, i) => (
              <li key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                {q}
              </li>
            ))}
          </ul>
          {report.summary.limitationsAndCaveats.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <h4 className="text-xs font-semibold text-slate-500 mb-1.5">
                Important Caveats
              </h4>
              <ul className="space-y-1 text-xs text-slate-600">
                {report.summary.limitationsAndCaveats.map((c, i) => (
                  <li key={i}>· {c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Parameters Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Extracted Parameters & Explanations
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredParameters.length} of {report.parameters.length} parameters
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search test name..."
                className="pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            {/* Filter tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'within_range', label: 'Within' },
                  { id: 'above_range', label: 'Above' },
                  { id: 'below_range', label: 'Below' },
                  { id: 'unavailable', label: 'Unavailable' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* View mode toggle */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-label="Card view"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'cards' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {filteredParameters.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No parameters match your current filter or search.
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredParameters.map((param) => {
              const meta = STATUS_META[param.status];
              return (
                <div
                  key={param.id}
                  className="p-5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-slate-500">{param.category}</p>
                        <h4 className="text-base font-semibold text-slate-900 mt-0.5">
                          {param.testName}
                        </h4>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                      >
                        <StatusIcon status={param.status} />
                        <span>{meta.label[report.language]}</span>
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 p-3 rounded-lg bg-white border border-slate-200">
                      <div>
                        <p className="text-xs text-slate-500">Measured Value</p>
                        <p className="mt-0.5 text-lg font-bold text-slate-900 font-mono tabular-nums">
                          {param.measuredValue}{' '}
                          {param.unit !== 'Unavailable' && (
                            <span className="text-xs font-normal text-slate-500">{param.unit}</span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Lab Reference Range</p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-700 font-mono tabular-nums">
                          {param.referenceRangeText}{' '}
                          {param.unit !== 'Unavailable' && param.referenceRangeText !== 'Unavailable' && (
                            <span className="text-xs font-normal text-slate-500">{param.unit}</span>
                          )}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-slate-700 leading-relaxed">
                      {param.simpleExplanation}
                    </p>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                      <span className="font-semibold text-slate-700">Context & limitations:</span>{' '}
                      {param.importantContext}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200/80 text-xs">
                    <span className="text-slate-500">
                      Extraction confidence:{' '}
                      <strong className="text-slate-700">
                        {param.confidence === 'high' ? 'Clear' : 'Uncertain'}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenChat(`What does my ${param.testName} result (${param.measuredValue}${param.unit !== 'Unavailable' ? ' ' + param.unit : ''}) mean?`)
                      }
                      className="font-semibold text-sky-700 hover:text-sky-800 cursor-pointer"
                    >
                      Ask about this test →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Test Name</th>
                  <th className="py-3 px-4 text-right">Measured Value</th>
                  <th className="py-3 px-4 text-right">Reference Range</th>
                  <th className="py-3 px-4">Classification</th>
                  <th className="py-3 px-4">Simple Explanation & Context</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredParameters.map((param) => {
                  const meta = STATUS_META[param.status];
                  return (
                    <tr key={param.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{param.testName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{param.category}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {param.measuredValue}
                        {param.unit !== 'Unavailable' ? ` ${param.unit}` : ''}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {param.referenceRangeText}
                        {param.unit !== 'Unavailable' && param.referenceRangeText !== 'Unavailable'
                          ? ` ${param.unit}`
                          : ''}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md whitespace-nowrap ${meta.badgeClass}`}
                        >
                          <StatusIcon status={param.status} />
                          <span>{meta.label[report.language]}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-md">
                        <p className="text-slate-700">{param.simpleExplanation}</p>
                        <p className="text-xs text-slate-500 mt-1">{param.importantContext}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Medical Safety Disclaimer */}
      <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 leading-relaxed">
        <strong className="text-slate-800">Medical Disclaimer:</strong> {report.medicalDisclaimer}
      </div>
    </div>
  );
}
