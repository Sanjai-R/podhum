import { useEffect, useId, useRef } from 'react';
import { MoreIcon, TrashIcon } from '../../ui/icons';

interface RuleMenuProps {
  label: string;
  onRemove: () => void;
}

const MENU_HEIGHT = 44;

/**
 * The "..." menu on a rule. It uses the HTML popover API, which renders in the top layer
 * (so the scrolling list cannot clip it) and handles outside clicks, Escape and returning focus.
 */
export function RuleMenu({ label, onRemove }: RuleMenuProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = menu.current;
    if (!el) return;

    function place(event: Event) {
      if ((event as ToggleEvent).newState !== 'open' || !button.current || !el) return;
      const rect = button.current.getBoundingClientRect();
      const fitsBelow = rect.bottom + 4 + MENU_HEIGHT <= window.innerHeight;
      el.style.top = `${fitsBelow ? rect.bottom + 4 : rect.top - 4 - MENU_HEIGHT}px`;
      el.style.right = `${document.documentElement.clientWidth - rect.right}px`;
    }

    function focusFirstItem(event: Event) {
      if ((event as ToggleEvent).newState === 'open') {
        el?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
      }
    }

    el.addEventListener('beforetoggle', place);
    el.addEventListener('toggle', focusFirstItem);
    return () => {
      el.removeEventListener('beforetoggle', place);
      el.removeEventListener('toggle', focusFirstItem);
    };
  }, []);

  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={id}
        aria-haspopup="menu"
        aria-label={`Options for ${label}`}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-3 transition hover:bg-surface-2 hover:text-ink"
      >
        <MoreIcon />
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="menu"
        aria-label={`Options for ${label}`}
        className="fixed inset-auto m-0 min-w-36 rounded-lg border border-line-strong bg-surface-2 p-1 text-ink shadow-[0_12px_32px_-12px_rgb(0_0_0/0.6)]"
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            menu.current?.hidePopover();
            onRemove();
          }}
          className="flex h-9 w-full items-center gap-2 rounded-md px-2.5 text-sm text-danger hover:bg-surface-3 focus-visible:bg-surface-3 focus-visible:outline-none"
        >
          <TrashIcon width={15} height={15} />
          Remove rule
        </button>
      </div>
    </>
  );
}
