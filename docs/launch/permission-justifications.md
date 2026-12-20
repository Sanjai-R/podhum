# Permission justifications

Answers for the store dashboard's **Privacy practices** tab. Each one says what the permission does in Podhum and why nothing smaller would work.

| Permission                               | Justification                                                                                                                                                                                                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `storage`                                | Saves the user's block and allow rules, the daily count of blocked attempts (kept 90 days), a cached quote list and small copies of site icons. All of it stays on the device.                                                                                                 |
| `declarativeNetRequestWithHostAccess`    | Redirects a blocked page to Podhum's focus page before it loads, using the browser's built-in rule engine. Podhum never sees the traffic of sites the user has not blocked. The "with host access" variant limits rules to sites the user has granted access to.               |
| `activeTab`                              | Reads the address of the tab the user is on when they open the popup, so "Block this site" and "Block only this path" can fill in the site for them.                                                                                                                           |
| `alarms`                                 | Runs a check every 5 minutes that repairs the browser's blocking rules if they drift from the saved rules, and schedules the once-a-day quote refresh.                                                                                                                         |
| `favicon`                                | Shows each blocked site's icon in the popup and on the focus page, read from the browser's own icon cache on the device. No icon service is contacted.                                                                                                                         |
| Host permission `https://zenquotes.io/*` | Fetches one list of short quotes a day for the focus page. The request carries no cookies, no referrer and no user data. ZenQuotes does not send the headers that would allow the request without this permission.                                                             |
| Optional host permissions `*://*/*`      | Requested one site at a time, only when the user blocks that site, so Podhum can redirect it and catch navigation inside single-page apps (such as moving to youtube.com/shorts). Podhum never asks for all sites at once. A site that is not granted shows "Not blocked yet". |

## Other dashboard answers

- **Remote code:** No. All JavaScript ships in the package. The quote fetch returns JSON text only, validated before use.
- **Data collected:** Podhum does not collect or transmit user data. It reads tab addresses on the device only to compare them with the user's rules ("Web history" is not collected or sold).
- **Certifications:** Data is not sold to third parties, not used or transferred for purposes unrelated to the single purpose, and not used to determine creditworthiness or for lending.
- **Privacy policy URL:** `https://podhum.example/privacy` (replace once the domain is decided).
