# Launch kit

Everything the Chrome Web Store submission and the website need, kept next to the code so it stays true to what the extension does.

| File                                                         | Use                                                                     |
| ------------------------------------------------------------ | ----------------------------------------------------------------------- |
| [brand.md](brand.md)                                         | Name, store title, tagline, voice (outside vs inside), colours and type |
| [store-listing.md](store-listing.md)                         | Title, summary, description and category for the store dashboard        |
| [permission-justifications.md](permission-justifications.md) | Answers for the dashboard's Privacy practices tab                       |
| [privacy-policy.md](privacy-policy.md)                       | Source text of the privacy policy; the website serves it at `/privacy`  |
| [store/](store/)                                             | Store screenshots (1280×800), small promo tile (440×280), social image  |
| [../../site/](../../site/)                                   | One-page website with the privacy policy                                |

## Before submitting

- [ ] Decide the contact email and replace `TODO-contact@example.com` in the privacy policy and on the website.
- [ ] Decide the domain (podhum.in, podhum.co and getpodhum.com were free on 2026-12-20) and replace `https://podhum.example` in `site/`.
- [ ] Publish the repository (or decide not to) and replace `TODO-github-url` on the website and in the store description.
- [ ] Put the site online (GitHub Pages works: it is plain HTML) so the privacy policy has a public URL.
- [ ] Register a Chrome Web Store developer account (one-time US$5 fee, done by you).
- [ ] Upload `dist/` as a zip, fill the listing from these files, and choose **Unlisted** for the first release.
- [ ] After approval, replace the "Add to Chrome" link on the website with the store URL.
