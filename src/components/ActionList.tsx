import type { ActionCard } from '../../server/domain/schemas.js';

/** Renders prioritized steps and uses only trusted server-provided phone links. */
export function ActionList({ actions }: { actions: ActionCard['actions'] }) {
  if (actions.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="next-steps-title" className="result-section">
      <h3 id="next-steps-title">Prioritized next steps</h3>
      <ol className="action-list">
        {actions.map((action, index) => (
          <li key={`${action.title}-${index}`}>
            <div className="action-title-row">
              <h4>{action.title}</h4>
              <span className="action-priority">{action.priority}</span>
            </div>
            <p>{action.why}</p>
            {action.phone && (
              <a href={`tel:${action.phone.replace(/[^\d+]/g, '')}`}>
                Call {action.phone}
              </a>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
