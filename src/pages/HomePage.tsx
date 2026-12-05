import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';

export default function HomePage() {
  usePageMeta('Home');

  return (
    <section aria-labelledby="home-title">
      <p>When life gets complicated, start with what you have.</p>
      <h1 id="home-title" tabIndex={-1}>
        Turn the loose ends into a clear next step.
      </h1>
      <p>
        LifeBridge helps organize notes, documents, photos, and recordings into
        a structured action card—with important details and uncertainties kept
        visible.
      </p>
      <Link to="/about">Learn how LifeBridge works</Link>
    </section>
  );
}
