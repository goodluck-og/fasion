// Signature element for FitCheck: a row of measuring-tape ticks.
// Used between sections instead of a plain <hr>, and reused on the
// avatar loading state to suggest "measuring" is happening.
export default function TapeDivider({ count = 60, className = '' }) {
  return (
    <div className={`tape-divider ${className}`} aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}
