export function CartRemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="sf-line-remove" aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M9 3.5h6a1 1 0 0 1 .96.73L16.5 6H20a1 1 0 1 1 0 2h-.7l-.8 11.1A2 2 0 0 1 16.5 21h-9a2 2 0 0 1-2-1.9L4.7 8H4a1 1 0 0 1 0-2h3.5l.54-1.77A1 1 0 0 1 9 3.5Zm.3 2.5h5.4l-.2-.7H9.5l-.2.7ZM7.7 8l.75 10.5a.5.5 0 0 0 .5.5h6.1a.5.5 0 0 0 .5-.5L16.3 8H7.7ZM10 10.2a.8.8 0 0 1 .8.8v5a.8.8 0 1 1-1.6 0v-5a.8.8 0 0 1 .8-.8Zm4 0a.8.8 0 0 1 .8.8v5a.8.8 0 1 1-1.6 0v-5a.8.8 0 0 1 .8-.8Z"
        />
      </svg>
    </button>
  );
}
