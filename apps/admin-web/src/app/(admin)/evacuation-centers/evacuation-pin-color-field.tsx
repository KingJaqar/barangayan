import { useId } from 'react';

export function EvacuationPinColorField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const fieldId = useId();
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-zinc-500" htmlFor={fieldId}>
        Map pin color
      </label>
      <div className="flex items-center gap-3">
        <input
          id={fieldId}
          type="color"
          value={value ?? '#a16207'}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-12 cursor-pointer rounded border border-zinc-300 bg-transparent p-1 dark:border-zinc-700"
        />
        {value ? (
          <button type="button" onClick={() => onChange(null)} className="text-xs font-medium underline">
            Use default
          </button>
        ) : <span className="text-xs text-zinc-500">Default</span>}
      </div>
    </div>
  );
}
