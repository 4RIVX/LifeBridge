import type { Urgency } from '../../server/domain/schemas.js';

const urgencyDetails: Record<
  Urgency,
  { label: string; icon: string; className: string }
> = {
  CRITICAL: {
    label: 'Critical urgency',
    icon: '‼',
    className: 'urgency-critical',
  },
  URGENT: { label: 'Urgent', icon: '⚠', className: 'urgency-urgent' },
  ROUTINE: { label: 'Routine', icon: '●', className: 'urgency-routine' },
  INFO: { label: 'Information', icon: 'ℹ', className: 'urgency-info' },
};

/** Displays urgency with text and an accompanying icon, never color alone. */
export function UrgencyBanner({ urgency }: { urgency: Urgency }) {
  const details = urgencyDetails[urgency];
  return (
    <div
      aria-label={`Urgency: ${details.label}`}
      className={`urgency-banner ${details.className}`}
    >
      <span aria-hidden="true" className="urgency-icon">
        {details.icon}
      </span>
      <strong>{details.label}</strong>
    </div>
  );
}
