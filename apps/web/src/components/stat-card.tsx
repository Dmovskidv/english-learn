import { cn } from '../lib/utils';

/**
 * Colored tones for metric cards. They map word statuses to the palette:
 * NEW = success (emerald), LEARNING = warning (amber), MASTERED = info (violet).
 */
export type StatTone = 'primary' | 'success' | 'warning' | 'info' | 'destructive' | 'neutral';

const TONE_BORDER: Record<StatTone, string> = {
  primary: 'border-t-primary/60',
  success: 'border-t-success/60',
  warning: 'border-t-warning/60',
  info: 'border-t-info/60',
  destructive: 'border-t-destructive/60',
  neutral: 'border-t-border',
};

const TONE_TEXT: Record<StatTone, string> = {
  primary: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  info: 'text-info',
  destructive: 'text-destructive',
  neutral: 'text-foreground',
};

interface StatCardProps {
  label: string;
  value: number;
  /** Colored accent strip + tinted value; defaults to neutral. */
  tone?: StatTone;
}

/** Shared metric card used on the dashboard and the statistics page. */
export function StatCard({ label, value, tone = 'neutral' }: StatCardProps) {
  return (
    <div className={cn('rounded-lg border border-t-2 bg-card p-4', TONE_BORDER[tone])}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('mt-1 text-2xl font-bold', TONE_TEXT[tone])}>{value}</dd>
    </div>
  );
}
