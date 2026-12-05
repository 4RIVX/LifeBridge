import { usePageMeta } from '../hooks/usePageMeta';

export default function PrivacyPage() {
  usePageMeta('Privacy');

  return (
    <section aria-labelledby="privacy-title">
      <p>Privacy</p>
      <h1 id="privacy-title" tabIndex={-1}>
        Your information deserves careful handling.
      </h1>
      <p>
        This project is an early scaffold. Before sharing sensitive information,
        review the deployment’s data handling and retention practices. Do not
        treat generated suggestions as professional advice.
      </p>
    </section>
  );
}
