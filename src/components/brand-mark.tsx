export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand-mark" aria-label="FieldOps">
      <span className="brand-symbol" aria-hidden="true">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.2 7.4a5.2 5.2 0 0 1-6.7 6.7l-6.3 6.3a2.1 2.1 0 0 1-3-3l6.3-6.3a5.2 5.2 0 0 1 6.7-6.7l-3.1 3.1 2.9 2.9 3.2-3Z" />
        </svg>
      </span>
      {!compact && (
        <span>
          <strong>FieldOps</strong>
          <small>Upravljanje vzdrževanja</small>
        </span>
      )}
    </div>
  );
}
