/** DNA-helix loader. Styles live in index.html so the same helix also shows before the app's JS loads. */
export function DnaLoader({ label }: { label: string }) {
  return (
    <div className="dna-loader-screen">
      <div className="dna-loader-wrap" role="status" aria-live="polite">
        <div className="dna-loader" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="dna-rung" style={{ ['--i' as string]: i }}>
              <i />
              <i />
              <b />
            </span>
          ))}
        </div>
        <span className="dna-loader-label">{label}</span>
      </div>
    </div>
  );
}
