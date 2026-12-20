# 0003. Ask for site access per rule, not for all sites

- Status: Accepted
- Date: 2026-12-20

## Context

DNR redirects require host access to the blocked site, and reading a tab's URL without the `tabs` permission also requires host access. Requesting `<all_urls>` at install time is simplest, but Chrome then warns "Read and change all your data on all websites", which conflicts with the product's privacy promise (PRD P25, P26) and slows Chrome Web Store review.

## Decision

- `optional_host_permissions: ["*://*/*"]`, and no host permissions at install.
- When the user blocks a site, the popup calls `chrome.permissions.request({ origins: ["*://*.<host>/*"] })` for that site only.
- No `tabs`, `history` or `webNavigation` permissions. The popup reads the current tab through `activeTab`.

Chrome requires a user gesture for permission requests, and on some platforms the popup closes when the dialog opens. So the popup sends the `addRule` message and starts the permission request in the same tick. The rule is saved even if the popup closes, and the service worker enforces it from `chrome.permissions.onAdded`.

## Consequences

- Install shows no scary warnings.
- Each new site shows one Chrome prompt. The popup explains why first, and rules without access are flagged "Allow access to enforce".
- The extension can only ever see URLs of sites the user chose to block, which is an easy privacy claim to verify.
