import type { ActionCard, Urgency } from '../../server/domain/schemas.js';

const urgencyLabels: Record<Urgency, string> = {
  CRITICAL: 'Critical urgency',
  URGENT: 'Urgent',
  ROUTINE: 'Routine',
  INFO: 'Information',
};

export function createCardText(card: ActionCard): string {
  const sections = [
    'LIFEBRIDGE ACTION CARD',
    `${urgencyLabels[card.urgency]}: ${card.summary}`,
  ];
  if (card.redFlags.length > 0) {
    sections.push(
      `RED FLAGS\n${card.redFlags.map((flag) => `• ${flag}`).join('\n')}`,
    );
  }
  if (card.sourceText.trim()) {
    sections.push(`ATTACHMENT SOURCE TEXT\n${card.sourceText}`);
  }
  if (card.fields.length > 0) {
    sections.push(
      `DETAILS\n${card.fields.map((field) => `• ${field.label}: ${field.value} (“${field.sourceQuote}”; ${Math.round(field.confidence * 100)}% confidence)`).join('\n')}`,
    );
  }
  if (card.actions.length > 0) {
    sections.push(
      `NEXT STEPS\n${card.actions.map((action) => `• ${action.title} — ${action.why}${action.phone ? ` Phone: ${action.phone}` : ''}`).join('\n')}`,
    );
  }
  if (card.disclaimers.length > 0) {
    sections.push(`IMPORTANT\n${card.disclaimers.join('\n')}`);
  }
  return sections.join('\n\n');
}

export async function copyCard(card: ActionCard): Promise<void> {
  await navigator.clipboard.writeText(createCardText(card));
}

export function downloadCard(card: ActionCard): void {
  const file = new Blob([createCardText(card)], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'lifebridge-action-card.txt';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
