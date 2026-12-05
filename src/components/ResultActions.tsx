import type { ActionCard } from '../../server/domain/schemas.js';
import { copyCard, downloadCard } from '../lib/exportCard';

/** Provides explicit copy, print, and download actions for an action card. */
export function ResultActions({
  card,
  onError,
  onCopyMessage,
}: {
  card: ActionCard;
  onError: (message: string) => void;
  onCopyMessage: (message: string) => void;
}) {
  async function handleCopy() {
    try {
      await copyCard(card);
      onCopyMessage('Action card copied.');
    } catch {
      onError(
        'Copy is unavailable in this browser. You can print or download the card instead.',
      );
    }
  }

  return (
    <div className="result-actions">
      <button
        className="button button-secondary"
        onClick={() => void handleCopy()}
        type="button"
      >
        Copy
      </button>
      <button
        className="button button-secondary"
        onClick={() => window.print()}
        type="button"
      >
        Print
      </button>
      <button
        className="button button-secondary"
        onClick={() => downloadCard(card)}
        type="button"
      >
        Download .txt
      </button>
    </div>
  );
}
