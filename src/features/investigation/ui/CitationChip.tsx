interface Props {
  id: string;
  title?: string;
  onClick?: (id: string) => void;
}

/** Clickable reference to an evidence item. The click is delegated upward - this component knows nothing about evidence. */
export function CitationChip({ id, title, onClick }: Props) {
  return (
    <button type="button" className="citation" title={title ?? id} onClick={() => onClick?.(id)} disabled={!onClick}>
      [{id}]
    </button>
  );
}
