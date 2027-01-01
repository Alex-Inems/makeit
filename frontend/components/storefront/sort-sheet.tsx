const SORTS = [
  { id: "newest", label: "Newest", hint: "Latest additions first" },
  { id: "price-asc", label: "Price: low to high", hint: "Least expensive first" },
  { id: "price-desc", label: "Price: high to low", hint: "Most expensive first" },
  { id: "name", label: "Name", hint: "A to Z" },
] as const;

export type SortId = (typeof SORTS)[number]["id"];

export function SortSheet({
  open,
  value,
  onClose,
  onChange,
}: {
  open: boolean;
  value: SortId;
  onClose: () => void;
  onChange: (id: SortId) => void;
}) {
  if (!open) return null;
  return (
    <>
      <div className="sf-sheet-backdrop" onClick={onClose} />
      <div className="sf-sheet" role="dialog" aria-modal="true" aria-labelledby="sf-sort-title">
        <div className="sf-sheet-bar" aria-hidden="true">
          <span />
        </div>
        <div className="sf-sheet-head">
          <h2 id="sf-sort-title">Sort by</h2>
          <button type="button" className="sf-sheet-close" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
        <div className="sf-sheet-list" role="listbox" aria-label="Sort products">
          {SORTS.map((option) => {
            const selected = value === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={selected ? "is-active" : ""}
                onClick={() => {
                  onChange(option.id);
                  onClose();
                }}
              >
                <span>
                  <strong>{option.label}</strong>
                  <small>{option.hint}</small>
                </span>
                <span className="sf-sheet-mark" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
