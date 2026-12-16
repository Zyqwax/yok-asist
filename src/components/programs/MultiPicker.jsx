import { PlusIcon, XIcon } from "../ui/Icons";

export default function MultiPicker({
  label,
  placeholder,
  value,
  onChange,
  onAdd,
  selected,
  onRemove,
  options,
}) {
  const fieldId = `field-${label.replace(/\s/g, "-")}`;
  const listId = `list-${label.replace(/\s/g, "-")}`;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label className="form-label" htmlFor={fieldId}>
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={fieldId}
          list={listId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onAdd();
            }
          }}
          placeholder={placeholder}
          className="pr-10"
        />
        <button
          type="button"
          onClick={onAdd}
          aria-label={`${label} ekle`}
          title="Seçilen değeri listeye ekle"
          className="absolute right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--accent-border)] hover:text-[var(--accent-text)]"
        >
          <PlusIcon size={14} />
        </button>
      </div>
      <datalist id={listId}>
        {options.map((option) => (
          <option key={option.id} value={option.name} />
        ))}
      </datalist>

      {selected.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {selected.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-1 text-xs font-medium text-[var(--accent-text)]"
            >
              <span>{item.name}</span>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`${item.name} kaldır`}
                className="inline-flex h-4 w-4 items-center justify-center rounded-[var(--radius-xs)] text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
              >
                <XIcon size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
