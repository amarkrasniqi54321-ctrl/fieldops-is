export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand-mark" aria-label="FieldOps">
      <span className="brand-symbol" aria-hidden="true">
        F
      </span>
      {!compact && (
        <span>
          <strong>FieldOps</strong>
          <small>Vzdrževanje opreme</small>
        </span>
      )}
    </div>
  );
}
