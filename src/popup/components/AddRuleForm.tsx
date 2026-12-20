import { useId, useState, type FormEvent } from 'react';
import { LinkIcon, PlusIcon } from '../../ui/icons';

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
        className={`flex h-11 items-center gap-2.5 rounded-xl border bg-surface pr-1.5 pl-3.5 transition focus-within:border-accent ${
          error ? 'border-danger' : 'border-line'
        }`}
      >
        <LinkIcon className="shrink-0 text-ink-3" />
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Enter a website or path"
          aria-label="Site or path to block"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          autoComplete="off"
          spellCheck={false}
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
        />
        <button
          type="submit"
          aria-label="Block this site"
          disabled={!value.trim()}
          className="grid size-8 place-items-center rounded-lg text-accent transition hover:bg-accent/12 disabled:text-ink-3 disabled:hover:bg-transparent"
        >
          <PlusIcon />
        </button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 px-1 text-[13px] text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
