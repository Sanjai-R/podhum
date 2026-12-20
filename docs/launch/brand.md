# Brand

## Basics

| Item                   | Value                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Name                   | Podhum (போதும், Tamil for "enough")                                                                                              |
| Wordmark               | `podhum.` lowercase, with the dot, in Instrument Serif                                                                          |
| Icon                   | A pause mark (two Paper bars) on the forest tile: "enough for now". Drawn in `src/ui/Logo.tsx` and `scripts/generate-icons.mjs` |
| Chrome Web Store title | Podhum — Website Blocker for Focus                                                                                              |
| Tagline                | Enough scrolling. Back to what matters.                                                                                         |
| Personality            | Premium on the outside. Tamil friend on the inside.                                                                             |

## Voice

**Outside** (store listing, website, social images, anything a stranger sees first): calm, premium, English. Short sentences, plain words, no hype. Lead with the tagline. Tamil appears as a story about the name, not as the headline.

**Inside** (the extension, once someone has chosen to use it): a Tamil friend who wants you to get back to your day. Warm, a little teasing, never preachy. The block page headline is the friend's line: "Scroll pannadhu podhum." Each Tamil line sits next to plain English, so nobody is left out.

| Do                                        | Don't                                       |
| ----------------------------------------- | ------------------------------------------- |
| "Enough scrolling. Back to what matters." | "Stay productive and crush your goals!"     |
| "Scroll pannadhu podhum."                 | Tamil with no English nearby                |
| "8 blocked attempts today"                | Streaks, scores, guilt ("You failed again") |
| "Not blocked yet"                         | Alarm words ("Danger!", "Warning!")         |

## Look

- **Colours:** Paper (light): background `#F3F3ED`, surface `#FFFFFF`, text `#222820`, accent `#3C644D`, border `#DDDFD7`. Forest (dark): background `#141714`, surface `#1C211C`, text `#E4E8DF`, accent `#48775B` (buttons; lighter `#8FBF9C` for text), border `#2D352D`. Full tokens in `src/styles/global.css`.
- **Type:** Instrument Serif for the wordmark, big headlines and quotes only. Geist for everything else: labels, buttons, site names, numbers.
- **Restraint:** one primary button per screen, no gradients or glow, no stock photos, no third-party logos in marketing images.
