import type {
  DoseLogEntry,
  MedicationScheduleItem,
  PillAlertSettings,
} from '../types/medical';
import { getTodayDateString } from '../data/samplePrescription';

export interface ScheduledDoseInstance {
  key: string;
  date: string;
  medication: MedicationScheduleItem;
  scheduledTime: string;
  scheduledMinutes: number;
  period: 'morning' | 'afternoon' | 'evening' | 'night';
  logEntry: DoseLogEntry | null;
  dueState: 'taken' | 'skipped' | 'snoozed' | 'due_now' | 'missed_today' | 'upcoming';
}

export function parseTimeToMinutes(timeStr: string): number {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return 8 * 60;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return h * 60 + m;
}

export function formatTimeDisplay(timeStr: string): string {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return timeStr;
  const h24 = Number(match[1]);
  const m = match[2];
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m} ${suffix}`;
}

export function getDayPeriod(minutes: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (minutes >= 5 * 60 && minutes < 12 * 60) return 'morning';
  if (minutes >= 12 * 60 && minutes < 17 * 60) return 'afternoon';
  if (minutes >= 17 * 60 && minutes < 21 * 60) return 'evening';
  return 'night';
}

export function buildDoseLogKey(dateStr: string, medicationId: string, timeStr: string): string {
  return `${dateStr}::${medicationId}::${timeStr}`;
}

export function isMedicationActiveOnDate(med: MedicationScheduleItem, dateStr: string): boolean {
  if (!med.active) return false;
  if (!med.durationDays || med.durationDays <= 0 || !med.startDate) return true;
  const start = new Date(`${med.startDate}T00:00:00`);
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(target.getTime())) return true;
  const diffDays = Math.floor((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays < med.durationDays;
}

export function getTodayScheduledDoses(
  medications: MedicationScheduleItem[],
  doseLogs: Record<string, DoseLogEntry>,
  alertSettings: PillAlertSettings,
  now: Date = new Date(),
): ScheduledDoseInstance[] {
  const today = getTodayDateString();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowMs = now.getTime();
  const lead = Math.max(0, alertSettings.leadMinutes || 15);
  const dueGraceAfter = 90; // Still considered "Due Now" up to 90 mins after scheduled time

  const instances: ScheduledDoseInstance[] = [];

  for (const med of medications) {
    if (!isMedicationActiveOnDate(med, today)) continue;
    const uniqueTimes = Array.from(new Set(med.scheduleTimes)).filter((t) => /^\d{2}:\d{2}$/.test(t));

    for (const timeStr of uniqueTimes) {
      const scheduledMinutes = parseTimeToMinutes(timeStr);
      const key = buildDoseLogKey(today, med.id, timeStr);
      const logEntry = doseLogs[key] ?? null;

      let dueState: ScheduledDoseInstance['dueState'] = 'upcoming';

      if (logEntry?.status === 'taken') {
        dueState = 'taken';
      } else if (logEntry?.status === 'skipped') {
        dueState = 'skipped';
      } else if (logEntry?.status === 'snoozed' && logEntry.snoozedUntil) {
        const snoozeEnd = new Date(logEntry.snoozedUntil).getTime();
        if (!Number.isNaN(snoozeEnd) && nowMs < snoozeEnd) {
          dueState = 'snoozed';
        } else {
          dueState = 'due_now';
        }
      } else if (nowMinutes >= scheduledMinutes - lead && nowMinutes <= scheduledMinutes + dueGraceAfter) {
        dueState = 'due_now';
      } else if (nowMinutes > scheduledMinutes + dueGraceAfter) {
        dueState = 'missed_today';
      } else {
        dueState = 'upcoming';
      }

      instances.push({
        key,
        date: today,
        medication: med,
        scheduledTime: timeStr,
        scheduledMinutes,
        period: getDayPeriod(scheduledMinutes),
        logEntry,
        dueState,
      });
    }
  }

  return instances.sort((a, b) => a.scheduledMinutes - b.scheduledMinutes);
}

export function playGentlePillChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.12, now + startOffset + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    };

    playTone(587.33, 0, 0.25); // D5
    playTone(880.0, 0.18, 0.35); // A5

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Audio playback blocked by browser autoplay policy until user interaction
  }
}
