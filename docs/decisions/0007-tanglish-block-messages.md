# 0007. Tanglish block messages from a bundled dataset, with a style setting

- Status: Accepted
- Date: 2026-12-20

## Context

Podhum's personality is "premium on the outside, Tamil friend on the inside". The block page showed only inspirational quotes (ADR 0006). The user supplied a dataset of satirical Tanglish lines in the style of Tamil cinema memes, written per site (LinkedIn, Instagram, YouTube, Reddit, X) plus a default list, and asked for them to become the default, with quotes still available as a choice.

## Decision

- The dataset (`src/shared/data/podhum-meme-messages.json`) is imported into the bundle in its original shape. It needs no request and works offline. Each entry is validated with zod at load. A broken entry is skipped without hiding the rest of its list. Template names never reach the page.
- The blocked host picks a list: the host or any parent domain, after `www.` is dropped and aliases are applied (`twitter.com` and `t.co` to `x.com`, `youtu.be` to `youtube.com`, and similar). So `m.youtube.com` and `old.reddit.com` find their site, and look-alikes such as `notyoutube.com` do not. Other sites use `default`. If even that is empty, the page shows the built-in line "Scroll pannadhu podhum. Velaiya paaru."
- Each block page picks a random line, never the one shown last (`lastMemeMessage` in storage). The line is kept in `sessionStorage` for that tab and address, so a reload keeps it.
- A new `settings` object in the stored state holds `messageStyle` (`tanglish` or `motivational`) and `theme` (`system`, `light`, `dark`). It changes only through a zod-validated `setSettings` message to the service worker, like every other state change (ADR 0004). Each field falls back to its default on its own if it is invalid.
- New installs get Tanglish. A state saved before settings existed migrates to Motivational, so an update does not change what an existing user sees.
- A settings page (`options_ui`, opened from a gear in the popup) saves on change and previews the chosen style. Popup space is capped at 600 px, so settings have their own page.
- The theme applies before first paint. `public/theme.js` reads a `localStorage` copy of the setting, because extension pages cannot run inline scripts. The CSS switches on `data-theme` instead of the system media query.

## Alternatives considered

| Option                                   | Why not                                                        |
| ---------------------------------------- | -------------------------------------------------------------- |
| Fetch the JSON from `public/` at runtime | Same offline result, but adds a load step and a failure mode   |
| One message per day, like quotes         | The spec asked for random lines with no back-to-back repeats   |
| Switch on the block page                 | Settings would end up in many places once more settings arrive |
| Tanglish for everyone, updates included  | Changes what an existing user sees without asking              |

## Consequences

- The banner bundle grows by about 16 KB of text.
- Quotes and the ZenQuotes fetch stay for the Motivational style. ZenQuotes is credited only when a quote is shown.
- New lines are added by editing the JSON. Tests check that every supported site and `default` still have messages.
