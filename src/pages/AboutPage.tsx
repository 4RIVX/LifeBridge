import { usePageMeta } from '../hooks/usePageMeta';

export default function AboutPage() {
  usePageMeta('About');

  return (
    <section aria-labelledby="about-title">
      <p>About LifeBridge</p>
      <h1 id="about-title" tabIndex={-1}>
        From scattered information to an organized plan.
      </h1>
      <p>
        LifeBridge is designed to help people make sense of real-world
        information and prioritize practical next steps. Suggestions should make
        their sources and unknowns clear, so you can review them before acting.
      </p>
    </section>
  );
}
