export function Brand({ subtitle = 'Investigation workbench' }: { subtitle?: string }) {
  return (
    <div className="brand">
      <span className="brand__mark" aria-hidden>
        E
      </span>
      <span>
        <span className="brand__name">Evidentia</span>
        <span className="brand__sub">{subtitle}</span>
      </span>
    </div>
  );
}
