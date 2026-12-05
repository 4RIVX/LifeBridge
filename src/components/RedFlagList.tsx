/** Shows detected warning signs before the remaining card details. */
export function RedFlagList({ flags }: { flags: string[] }) {
  if (flags.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="red-flags-title" className="red-flags">
      <h3 id="red-flags-title">Important warning signs</h3>
      <ul>
        {flags.map((flag) => (
          <li key={flag}>{flag}</li>
        ))}
      </ul>
    </section>
  );
}
