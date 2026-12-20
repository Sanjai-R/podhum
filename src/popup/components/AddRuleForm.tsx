import { useId, useState, type FormEvent } from 'react';
import { PlusIcon } from '../../ui/icons';

interface AddRuleFormProps {
  /** Returns an error message, or null when the input was accepted. */
  onSubmit: (input: string) => string | null;
}

export function AddRuleForm({ onSubmit }: AddRuleFormProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!value.trim()) return;
    const problem = onSubmit(value);
    setError(problem);
    if (!problem) setValue('');
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div
        className={`flex items-center gap-2 rounded-xl bg-surface-2 py-1 pr-1 pl-3.5 ring-1 transition ring-inset focus-within:ring-accent/60 ${
          error ? 'ring-danger/50' : 'ring-line'
        }`}
      >
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Add a site or path, e.g. youtube.com/shorts"
          aria-label="Site or path to block"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          autoComplete="off"
          spellCheck={false}
          className="h-8 min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
        />
        <button
          type="submit"
          aria-label="Block this site"
          disabled={!value.trim()}
          className="grid size-8 place-items-center rounded-lg bg-accent-strong text-accent-ink transition hover:bg-accent disabled:bg-surface-3 disabled:text-ink-3"
        >
          <PlusIcon />
        </button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 px-1 text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
