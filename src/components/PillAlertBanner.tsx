import { BellRing, Check, AlarmClock, ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { DoseActionStatus } from '../types/medical';
import { formatTimeDisplay, type ScheduledDoseInstance } from '../utils/pillAlerts';

interface PillAlertBannerProps {
  dueDoses: ScheduledDoseInstance[];
  onDoseAction: (
    medicationId: string,
    scheduledTime: string,
    status: DoseActionStatus,
  ) => void;
  onOpenTimetable: () => void;
}

export function PillAlertBanner({
  dueDoses,
  onDoseAction,
  onOpenTimetable,
}: PillAlertBannerProps) {
  const { t } = useLanguage();

  if (dueDoses.length === 0) return null;

  const primary = dueDoses[0];

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-6 rounded-2xl bg-[#0B4F4A] text-white border border-[#0E8A7D] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-[#5EEAD4] shrink-0">
          <BellRing className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-white" style={{ color: '#FFFFFF' }}>
            {t.medications.bannerDueTitle(dueDoses.length)}
          </p>
          <p className="text-xs text-teal-50/90 mt-0.5 tabular-nums">
            {t.medications.bannerDueSingle(
              primary.medication.name,
              primary.medication.dosage,
              formatTimeDisplay(primary.scheduledTime),
            )}{' '}
            · {t.medications.mealTimings[primary.medication.mealTiming]}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() =>
            onDoseAction(primary.medication.id, primary.scheduledTime, 'taken')
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B4F4A] bg-white hover:bg-[#EAF4F2] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{t.medications.markTaken}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onDoseAction(primary.medication.id, primary.scheduledTime, 'snoozed')
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/20 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          <AlarmClock className="w-3.5 h-3.5" />
          <span>{t.medications.snooze15}</span>
        </button>

        <button
          type="button"
          onClick={onOpenTimetable}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#5EEAD4] hover:text-white rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          <span>{t.medications.bannerOpenTimetable}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
