import type { ReactNode } from 'react';
import { AccordionSection } from './WorkspacePrimitives';

export const RIGHT_SIDEBAR_MIN_WIDTH = 280;
export const RIGHT_SIDEBAR_MAX_WIDTH = 520;
export const RIGHT_SIDEBAR_DEFAULT_WIDTH = 360;

export function clampSidebarWidth(px: number): number {
  if (!Number.isFinite(px)) {
    return RIGHT_SIDEBAR_DEFAULT_WIDTH;
  }
  return Math.round(Math.min(RIGHT_SIDEBAR_MAX_WIDTH, Math.max(RIGHT_SIDEBAR_MIN_WIDTH, px)));
}

interface CollapsibleSectionProps {
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** Backwards-compatible alias delegating to reusable AccordionSection. */
export function CollapsibleSection({
  title,
  badge,
  defaultOpen = true,
  children,
}: CollapsibleSectionProps) {
  return (
    <AccordionSection title={title} badge={badge} defaultOpen={defaultOpen}>
      {children}
    </AccordionSection>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  description?: string;
  tone?: 'default' | 'ok' | 'warn';
  monoValue?: boolean;
}

export function MetricCard({
  label,
  value,
  description,
  tone = 'default',
  monoValue = false,
}: MetricCardProps) {
  const cardCls = ['rs-metric-card', tone !== 'default' ? `is-${tone}` : ''].filter(Boolean).join(' ');
  const valCls = ['rs-metric-value', monoValue ? 'mono' : ''].filter(Boolean).join(' ');
  return (
    <div className={cardCls}>
      <span className="rs-metric-label">{label}</span>
      <strong className={valCls}>{value}</strong>
      {description && <span className="rs-metric-desc">{description}</span>}
    </div>
  );
}

export function MetricGrid({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`rs-metric-grid ${className}`.trim()}>{children}</div>;
}

interface DetailRowProps {
  label: string;
  value: string;
  badge?: string;
  badgeTone?: 'ok' | 'na';
  wrapValue?: boolean;
}

export function DetailRow({
  label,
  value,
  badge,
  badgeTone,
  wrapValue = false,
}: DetailRowProps) {
  if (wrapValue) {
    return (
      <div className="rs-detail-stacked">
        <div className="rs-detail-head">
          <span className="rs-detail-label">{label}</span>
          {badge && (
            <span className={badgeTone === 'na' ? 'perf-badge-na' : 'perf-badge-measured'}>
              {badge}
            </span>
          )}
        </div>
        <div className="rs-detail-value rs-gpu-value mono">{value}</div>
      </div>
    );
  }

  return (
    <div className="rs-detail-row">
      <div className="rs-detail-label-wrap">
        <span className="rs-detail-label">{label}</span>
        {badge && (
          <span className={badgeTone === 'na' ? 'perf-badge-na' : 'perf-badge-measured'}>
            {badge}
          </span>
        )}
      </div>
      <div className="rs-detail-value mono">{value}</div>
    </div>
  );
}
