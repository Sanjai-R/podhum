import { loadState, saveState } from '../shared/storage';
import { enforceTab } from './enforcement';
import { applyRules, handleMessage } from './handlers';
import { refreshQuotes } from './quotes';

/**
 * Background service worker. Chrome stops it after ~30 s idle, so it keeps no state in memory
 * that matters: everything lives in chrome.storage, and every listener is registered
 * synchronously at the top level so Chrome can wake the worker for it.
 */

const SELF_CHECK_ALARM = 'self-check';
const SELF_CHECK_MINUTES = 5;

function logError(context: string) {
  return (error: unknown) => console.error(`[podhum] ${context}`, error);
}

async function ensureSelfCheckAlarm(): Promise<void> {
  const existing = await chrome.alarms.get(SELF_CHECK_ALARM);
  if (!existing) {
    await chrome.alarms.create(SELF_CHECK_ALARM, { periodInMinutes: SELF_CHECK_MINUTES });
  }
}

async function boot(): Promise<void> {
  // Persist the migrated shape so every reader sees the current schema.
  await saveState(await loadState());
  await ensureSelfCheckAlarm();
  await applyRules({ enforceTabs: true });
  await refreshQuotes();
}

chrome.runtime.onInstalled.addListener(() => {
  boot().catch(logError('install'));
});

chrome.runtime.onStartup.addListener(() => {
  boot().catch(logError('startup'));
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== SELF_CHECK_ALARM) return;
  applyRules().catch(logError('self-check'));
  refreshQuotes().catch(logError('quotes'));
});

// Site access granted (often after the popup closed): enforce right away.
chrome.permissions.onAdded.addListener(() => {
  applyRules({ enforceTabs: true }).catch(logError('permissions'));
});

// URL changes inside a page (pushState) never hit the network, so DNR cannot see them.
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (!changeInfo.url) return;
  const url = changeInfo.url;
  loadState()
    .then(({ rules }) => enforceTab(tabId, url, rules))
    .catch(logError('tab update'));
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;
  handleMessage(message).then(sendResponse, logError('message'));
  return true; // keep the channel open for the async response
});
