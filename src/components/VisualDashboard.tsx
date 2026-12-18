import { useEffect, useMemo, useState } from 'react';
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
import { useLanguage } from '../context/LanguageContext';
import type {
  AnalyzedReport,
  MedicalParameter,
  ParameterStatus,
} from '../types/medical';
import { downloadReportPdf } from '../utils/pdfExport';

interface VisualDashboardProps {
  report: AnalyzedReport | null;
  isTranslating: boolean;
  translationError: string | null;
  defaultViewMode?: 'cards' | 'table';
  showContextTips?: boolean;
  onGoToUpload: () => void;
  onLoadDemo: () => void;
  onOpenChat: (prefill?: string) => void;
}

const STATUS_STYLE: Record<
  ParameterStatus,
  {
    badgeClass: string;
    barColor: string;
  }
> = {
  within_range: {
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    barColor: '#15803D',
  },
  above_range: {
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    barColor: '#D97706',
  },
  below_range: {
    badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200',
    barColor: '#0284C7',
  },
  unavailable: {
    badgeClass: 'bg-[#F4F8F7] text-[#4E6764] border-[#DDE7E5]',
    barColor: '#647B78',
  },
};

function StatusIcon({ status }: { status: ParameterStatus }) {
  if (status === 'within_range') return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
  if (status === 'above_range') return <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />;
  if (status === 'below_range') return <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />;
  return <HelpCircle className="w-3.5 h-3.5 shrink-0" />;
}

function ReferenceRangeMeter({ param }: { param: MedicalParameter }) {
  if (
    param.numericValue === null ||
    param.referenceMin === null ||
    param.referenceMax === null ||
    param.referenceMax <= param.referenceMin
  ) {
    return null;
  }

  const span = param.referenceMax - param.referenceMin;
  const trackMin = param.referenceMin - span * 0.5;
  const trackMax = param.referenceMax + span * 0.5;
  const rawPct = ((param.numericValue - trackMin) / (trackMax - trackMin)) * 100;
  const markerPct = Math.max(4, Math.min(96, rawPct));
  const dotColor = STATUS_STYLE[param.status].barColor;

  return (
    <div className="mt-3 pt-1" aria-hidden="true">
      <div className="relative h-2 w-full rounded-full bg-[#E5EEEC] overflow-visible">
        {/* Normal reference zone (25%..75%) */}
        <div
          className="absolute top-0 bottom-0 rounded-full bg-emerald-200/80 border-x border-emerald-400/70"
          style={{ left: '25%', width: '50%' }}
        />
        {/* Measured biomarker indicator */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-xs"
          style={{ left: `${markerPct}%`, backgroundColor: dotColor }}
        />
      </div>
      <div className="flex justify-between text-[10px] font-mono tabular-nums text-[#4E6764] mt-1.5 px-[22%]">
        <span>{param.referenceMin}</span>
        <span>{param.referenceMax}</span>
      </div>
    </div>
  );
}

interface NormalizedChartDatum {
  name: string;
  shortName: string;
  normalizedPct: number;
  status: ParameterStatus;
  measuredDisplay: string;
  rangeDisplay: string;
}

function buildNormalizedChartData(
  parameters: MedicalParameter[],
  unavailableLabel: string,
): NormalizedChartDatum[] {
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
    const refText =
      p.referenceRangeText === 'Unavailable' ? unavailableLabel : `${p.referenceRangeText}${unitSuffix}`;

    rows.push({
      name: p.testName,
      shortName,
      normalizedPct: clamped,
      status: p.status,
      measuredDisplay: `${p.measuredValue}${unitSuffix}`,
      rangeDisplay: refText,
    });
  }

  return rows.slice(0, 14);
}

export function VisualDashboard({
  report,
  isTranslating,
  translationError,
  defaultViewMode = 'cards',
  showContextTips = true,
  onGoToUpload,
  onLoadDemo,
  onOpenChat,
}: VisualDashboardProps) {
  const { t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState<'all' | ParameterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>(defaultViewMode);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  useEffect(() => {
    setViewMode(defaultViewMode);
  }, [defaultViewMode]);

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
    () => (report ? buildNormalizedChartData(report.parameters, t.common.unavailable) : []),
    [report, t.common.unavailable],
  );

  const statusDistributionData = useMemo(() => {
    if (!report) return [];
    return [
      {
        label: t.dashboard.statusLabels.within_range,
        count: counts.within,
        color: STATUS_STYLE.within_range.barColor,
      },
      {
        label: t.dashboard.statusLabels.above_range,
        count: counts.above,
        color: STATUS_STYLE.above_range.barColor,
      },
      {
        label: t.dashboard.statusLabels.below_range,
        count: counts.below,
        color: STATUS_STYLE.below_range.barColor,
      },
      {
        label: t.dashboard.statusLabels.unavailable,
        count: counts.unavailable,
        color: STATUS_STYLE.unavailable.barColor,
      },
    ];
  }, [report, counts, t.dashboard.statusLabels]);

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
      <div className="bg-white rounded-2xl border border-[#DDE7E5] p-10 text-center max-w-2xl mx-auto my-8">
        <div className="w-12 h-12 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mx-auto mb-4">
          <Upload className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-[#0F2927]">{t.dashboard.emptyTitle}</h2>
        <p className="text-sm text-[#4E6764] mt-2 max-w-md mx-auto leading-relaxed">
          {t.dashboard.emptyBody}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t.dashboard.uploadLabReport}</span>
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B4F4A] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] hover:border-[#0E8A7D] rounded-xl transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#0E8A7D]" />
            <span>{t.common.loadSampleDemo}</span>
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
              <p className="text-sm font-semibold text-amber-950">{t.dashboard.demoNoticeTitle}</p>
              <p className="text-xs text-amber-900 mt-0.5">{t.dashboard.demoNoticeBody}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToUpload}
            className="px-3.5 py-2 text-xs font-semibold text-amber-950 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.common.uploadRealReport}
          </button>
        </div>
      )}

      {/* Translating / Error Banners */}
      {isTranslating && (
        <div className="p-4 rounded-xl bg-[#EAF4F2] border border-[#0E8A7D]/40 flex items-center gap-2.5 text-sm text-[#0F2927]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0B4F4A] shrink-0" />
          <span>{t.dashboard.translatingBanner}</span>
        </div>
      )}
      {translationError && (
        <div role="alert" className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-900">
          {translationError}
        </div>
      )}

      {/* Report Header Card */}
      <div className="bg-white rounded-2xl border border-[#DDE7E5] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-[#4E6764]">
            {report.labName} · {report.reportDate} · {report.fileName}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F2927] mt-1">
            {report.reportTitle}
          </h2>
          <p className="text-sm text-[#4E6764] mt-1.5">{report.patientContextNote}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenChat()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B4F4A] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] hover:border-[#0E8A7D] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4 text-[#0E8A7D]" />
            <span>{t.dashboard.askMediLensButton}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf || isTranslating}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isExportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{t.dashboard.downloadPdfButton}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#DDE7E5] p-5">
          <p className="text-xs font-medium text-[#4E6764]">{t.dashboard.kpiTotalTitle}</p>
          <p className="mt-2 text-3xl font-bold text-[#0F2927] font-mono tabular-nums">
            {counts.total}
          </p>
          <p className="mt-1 text-xs text-[#4E6764]">{t.dashboard.kpiTotalSub}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DDE7E5] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
            <span>{t.dashboard.statusLabels.within_range}</span>
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          </div>
          <p className="mt-2 text-3xl font-bold text-emerald-700 font-mono tabular-nums">
            {counts.within}
          </p>
          <p className="mt-1 text-xs text-[#4E6764]">{t.dashboard.kpiWithinSub}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DDE7E5] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-amber-700">
            <span>{t.dashboard.statusLabels.above_range}</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" />
          </div>
          <p className="mt-2 text-3xl font-bold text-amber-700 font-mono tabular-nums">
            {counts.above}
          </p>
          <p className="mt-1 text-xs text-[#4E6764]">{t.dashboard.kpiAboveSub}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DDE7E5] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#0369A1]">
            <span>{t.dashboard.statusLabels.below_range}</span>
            <ArrowDownRight className="w-4 h-4 shrink-0 text-[#0284C7]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#0369A1] font-mono tabular-nums">
            {counts.below}
          </p>
          <p className="mt-1 text-xs text-[#4E6764]">{t.dashboard.kpiBelowSub}</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-white rounded-2xl border border-[#DDE7E5] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0F2927]">
                {t.dashboard.chartRangeTitle}
              </h3>
              <p className="text-xs text-[#4E6764] mt-0.5">{t.dashboard.chartRangeSubtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#0F2927] shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#15803D]" />
                {t.dashboard.legendWithin}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" />
                {t.dashboard.legendAbove}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0284C7]" />
                {t.dashboard.legendBelow}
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E5" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 150]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#4E6764' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={150}
                    tick={{ fontSize: 11, fill: '#0F2927' }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F4F8F7' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const item = payload[0].payload as NormalizedChartDatum;
                      return (
                        <div className="bg-white border border-[#DDE7E5] rounded-xl p-3 shadow-sm text-xs">
                          <p className="font-bold text-[#0F2927]">{item.name}</p>
                          <p className="mt-1 text-[#0F2927] font-mono tabular-nums">
                            {t.dashboard.tooltipMeasured}:{' '}
                            <span className="font-semibold">{item.measuredDisplay}</span>
                          </p>
                          <p className="text-[#4E6764] font-mono tabular-nums">
                            {t.dashboard.tooltipRefRange}: {item.rangeDisplay}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine x={0} stroke="#0B4F4A" strokeDasharray="3 3" />
                  <ReferenceLine
                    x={100}
                    stroke="#0B4F4A"
                    strokeDasharray="3 3"
                    label={{
                      value: t.dashboard.chartUpperLimit,
                      position: 'top',
                      fill: '#4E6764',
                      fontSize: 10,
                    }}
                  />
                  <Bar dataKey="normalizedPct" radius={[0, 4, 4, 0]} barSize={16}>
                    {normalizedChartData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={STATUS_STYLE[entry.status].barColor} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-[#4E6764] bg-[#F4F8F7] rounded-xl border border-[#DDE7E5] px-4 text-center">
              {t.dashboard.chartNoNumeric}
            </div>
          )}
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl border border-[#DDE7E5] p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F2927]">{t.dashboard.chartStatusTitle}</h3>
            <p className="text-xs text-[#4E6764] mt-0.5">{t.dashboard.chartStatusSubtitle}</p>
          </div>
          <div className="h-64 w-full my-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusDistributionData} margin={{ top: 10, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E5" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#0F2927' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4E6764' }} />
                <Tooltip
                  cursor={{ fill: '#F4F8F7' }}
                  formatter={(value) => [
                    `${value} ${t.dashboard.chartStatusTooltipUnit}`,
                    t.dashboard.chartStatusCountLabel,
                  ]}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={36}>
                  {statusDistributionData.map((entry, idx) => (
                    <Cell key={`dist-${idx}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-[#4E6764] border-t border-[#DDE7E5] pt-3">
            {t.dashboard.chartStatusFootnote}
          </p>
        </div>
      </div>

      {/* Report Overview & Doctor Questions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#DDE7E5] p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0F2927]">{t.dashboard.summaryTitle}</h3>
          <p className="text-sm text-[#0F2927]/90 leading-relaxed">{report.summary.overview}</p>

          {report.summary.keyObservations.length > 0 && (
            <div className="pt-3 border-t border-[#DDE7E5]">
              <h4 className="text-xs font-semibold text-[#4E6764] mb-2">
                {t.dashboard.keyObservationsTitle}
              </h4>
              <ul className="space-y-2 text-sm text-[#0F2927]/90">
                {report.summary.keyObservations.map((obs, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="text-[#0E8A7D] font-bold mt-0.5">·</span>
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DDE7E5] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#0F2927]">
            <Stethoscope className="w-4 h-4 text-[#0E8A7D]" />
            <h3 className="text-base font-bold">{t.dashboard.questionsTitle}</h3>
          </div>
          <ul className="space-y-2.5 text-sm text-[#0F2927]">
            {report.summary.questionsForDoctor.map((q, i) => (
              <li key={i} className="p-3 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5]">
                {q}
              </li>
            ))}
          </ul>
          {report.summary.limitationsAndCaveats.length > 0 && (
            <div className="pt-3 border-t border-[#DDE7E5]">
              <h4 className="text-xs font-semibold text-[#4E6764] mb-1.5">
                {t.dashboard.caveatsTitle}
              </h4>
              <ul className="space-y-1 text-xs text-[#4E6764]">
                {report.summary.limitationsAndCaveats.map((c, i) => (
                  <li key={i}>· {c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Extracted Parameters Section */}
      <div className="bg-white rounded-2xl border border-[#DDE7E5] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-[#0F2927]">{t.dashboard.paramsTitle}</h3>
            <p className="text-xs text-[#4E6764] mt-0.5">
              {t.dashboard.showingCount(filteredParameters.length, report.parameters.length)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#4E6764] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.dashboard.searchPlaceholder}
                className="pl-9 pr-3 py-1.5 text-sm border border-[#DDE7E5] rounded-lg bg-[#F4F8F7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E8A7D]"
              />
            </div>

            {/* Filter tabs */}
            <div className="flex items-center gap-1 p-1 bg-[#F4F8F7] border border-[#DDE7E5] rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: t.dashboard.filterAll },
                  { id: 'within_range', label: t.dashboard.filterWithin },
                  { id: 'above_range', label: t.dashboard.filterAbove },
                  { id: 'below_range', label: t.dashboard.filterBelow },
                  { id: 'unavailable', label: t.dashboard.filterUnavailable },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[#0B4F4A] text-white'
                      : 'text-[#4E6764] hover:text-[#0F2927]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* View mode toggle */}
            <div className="flex items-center gap-1 p-1 bg-[#F4F8F7] border border-[#DDE7E5] rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-label="Card view"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'cards' ? 'bg-[#0B4F4A] text-white' : 'text-[#4E6764]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'table' ? 'bg-[#0B4F4A] text-white' : 'text-[#4E6764]'
                }`}
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {isTranslating ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
            {[1, 2, 3, 4].map((slot) => (
              <div
                key={slot}
                className="p-5 rounded-xl border border-[#DDE7E5] bg-[#F4F8F7] space-y-3"
              >
                <div className="flex justify-between">
                  <div className="h-4 w-36 bg-[#DDE7E5] rounded" />
                  <div className="h-6 w-24 bg-[#DDE7E5] rounded" />
                </div>
                <div className="h-14 w-full bg-white border border-[#DDE7E5] rounded-lg" />
                <div className="h-3 w-full bg-[#DDE7E5] rounded" />
                <div className="h-3 w-4/5 bg-[#DDE7E5] rounded" />
              </div>
            ))}
          </div>
        ) : filteredParameters.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#4E6764]">
            {t.dashboard.noFilterMatches}
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredParameters.map((param) => {
              const style = STATUS_STYLE[param.status];
              const displayRef =
                param.referenceRangeText === 'Unavailable'
                  ? t.common.unavailable
                  : param.referenceRangeText;
              const displayMeasured =
                param.measuredValue === 'Unavailable'
                  ? t.common.unavailable
                  : param.measuredValue;
              return (
                <div
                  key={param.id}
                  className="p-5 rounded-xl border border-[#DDE7E5] bg-[#F4F8F7]/65 hover:border-[#0E8A7D]/60 transition-colors flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#4E6764]">{param.category}</p>
                        <h4 className="text-base font-bold text-[#0F2927] mt-0.5">
                          {param.testName}
                        </h4>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md whitespace-nowrap shrink-0 ${style.badgeClass}`}
                      >
                        <StatusIcon status={param.status} />
                        <span>{t.dashboard.statusLabels[param.status]}</span>
                      </span>
                    </div>

                    <div className="mt-4 p-3.5 rounded-lg bg-white border border-[#DDE7E5]">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-[#4E6764]">{t.dashboard.measuredValueLabel}</p>
                          <p className="mt-0.5 text-lg font-bold text-[#0F2927] font-mono tabular-nums">
                            {displayMeasured}{' '}
                            {param.unit !== 'Unavailable' && (
                              <span className="text-xs font-normal text-[#4E6764]">{param.unit}</span>
                            )}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#4E6764]">{t.dashboard.refRangeLabel}</p>
                          <p className="mt-0.5 text-sm font-semibold text-[#0F2927] font-mono tabular-nums">
                            {displayRef}{' '}
                            {param.unit !== 'Unavailable' && param.referenceRangeText !== 'Unavailable' && (
                              <span className="text-xs font-normal text-[#4E6764]">{param.unit}</span>
                            )}
                          </p>
                        </div>
                      </div>
                      <ReferenceRangeMeter param={param} />
                    </div>

                    <p className="mt-3 text-sm text-[#0F2927]/90 leading-relaxed">
                      {param.simpleExplanation}
                    </p>
                    {showContextTips && (
                      <p className="mt-2 text-xs text-[#4E6764] leading-relaxed">
                        <span className="font-semibold text-[#0F2927]">{t.dashboard.contextLabel}:</span>{' '}
                        {param.importantContext}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#DDE7E5] text-xs">
                    <span className="text-[#4E6764]">
                      {t.dashboard.confidenceLabel}:{' '}
                      <strong className="text-[#0F2927]">
                        {param.confidence === 'high'
                          ? t.dashboard.confidenceClear
                          : t.dashboard.confidenceUncertain}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenChat(
                          t.dashboard.askAboutPrompt(
                            param.testName,
                            param.measuredValue,
                            param.unit !== 'Unavailable' ? param.unit : '',
                          ),
                        )
                      }
                      className="font-semibold text-[#0B4F4A] hover:text-[#0E8A7D] cursor-pointer"
                    >
                      {t.dashboard.askAboutTest}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#DDE7E5] rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8F7] border-b border-[#DDE7E5] text-xs font-semibold text-[#4E6764]">
                  <th className="py-3 px-4">{t.dashboard.tableTestName}</th>
                  <th className="py-3 px-4 text-right">{t.dashboard.tableMeasured}</th>
                  <th className="py-3 px-4 text-right">{t.dashboard.tableRefRange}</th>
                  <th className="py-3 px-4">{t.dashboard.tableClassification}</th>
                  <th className="py-3 px-4">{t.dashboard.tableExplanation}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E5] text-sm">
                {filteredParameters.map((param) => {
                  const style = STATUS_STYLE[param.status];
                  const displayRef =
                    param.referenceRangeText === 'Unavailable'
                      ? t.common.unavailable
                      : param.referenceRangeText;
                  const displayMeasured =
                    param.measuredValue === 'Unavailable'
                      ? t.common.unavailable
                      : param.measuredValue;
                  return (
                    <tr key={param.id} className="hover:bg-[#F4F8F7]/70 align-top">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#0F2927]">{param.testName}</p>
                        <p className="text-xs text-[#4E6764] mt-0.5">{param.category}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0F2927] whitespace-nowrap">
                        {displayMeasured}
                        {param.unit !== 'Unavailable' ? ` ${param.unit}` : ''}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0F2927] whitespace-nowrap">
                        {displayRef}
                        {param.unit !== 'Unavailable' && param.referenceRangeText !== 'Unavailable'
                          ? ` ${param.unit}`
                          : ''}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md whitespace-nowrap ${style.badgeClass}`}
                        >
                          <StatusIcon status={param.status} />
                          <span>{t.dashboard.statusLabels[param.status]}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-md">
                        <p className="text-[#0F2927]/90">{param.simpleExplanation}</p>
                        {showContextTips && (
                          <p className="text-xs text-[#4E6764] mt-1">{param.importantContext}</p>
                        )}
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
      <div className="p-4 rounded-xl bg-white border border-[#DDE7E5] text-xs text-[#4E6764] leading-relaxed">
        <strong className="text-[#0F2927]">{t.dashboard.disclaimerPrefix}:</strong>{' '}
        {report.medicalDisclaimer}
      </div>
    </div>
  );
}
