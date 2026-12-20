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

## Publish the website

Deploy the repository root to Vercel. The build creates the website, the unpacked extension download, and the MIT-licensed source download in `site-dist/`. Set `SITE_URL` to use a custom domain.
