import { useCallback, useEffect, useRef, useState } from 'react';
import { send } from '../shared/messaging';
import { parseBlockedUrl } from '../shared/rules';
import type { PopupState } from '../shared/schema';

/** Popup data from the service worker, refreshed whenever storage or permissions change. */
export function usePopupState() {
  const [state, setState] = useState<PopupState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    send({ type: 'getState' }).then(
      (next) => {
        setState(next);
        setError(null);
      },
      (err: Error) => setError(err.message),
    );
  }, []);

  useEffect(() => {
    refresh();
    const onChange = () => refresh();
    chrome.storage.onChanged.addListener(onChange);
    chrome.permissions.onAdded.addListener(onChange);
    chrome.permissions.onRemoved.addListener(onChange);
    return () => {
      chrome.storage.onChanged.removeListener(onChange);
      chrome.permissions.onAdded.removeListener(onChange);
      chrome.permissions.onRemoved.removeListener(onChange);
    };
  }, [refresh]);

  return { state, error, refresh };
}

/**
 * URL of the page in the active tab. Readable thanks to `activeTab` (granted when the
 * popup opens). When the tab already shows the banner, returns the blocked URL instead.
 */
export function useActiveTabUrl(): { url: string | null; onBanner: boolean } {
  const [value, setValue] = useState<{ url: string | null; onBanner: boolean }>({
    url: null,
    onBanner: false,
  });

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      const url = tab?.url ?? null;
      if (!url) return;
      const bannerPrefix = chrome.runtime.getURL('src/banner/index.html');
      if (url.startsWith(bannerPrefix)) {
        setValue({ url: parseBlockedUrl(new URL(url).hash), onBanner: true });
      } else {
        setValue({ url, onBanner: false });
      }
    });
  }, []);

  return value;
}

export interface ToastData {
  id: number;
  text: string;
  undo?: () => void;
}

const TOAST_MS = 5_000;

export function useToast() {
  const [toast, setToast] = useState<ToastData | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const dismiss = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);

  const show = useCallback((text: string, undo?: () => void) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), text, undo });
    timer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { toast, show, dismiss };
}
