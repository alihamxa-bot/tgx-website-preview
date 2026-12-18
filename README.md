# Tradeling Exchange: design preview (not production)

Static preview of the new tgx.tradeling.com, built from the private `tgx-website` repo with `npm run build:site` and adapted for GitHub Pages:

- Root-absolute URLs are rewritten to the `/tgx-website-preview/` project path.
- `index.html` redirects to `ae-en`. Pages: `ae-en`, `ae-ar`, `sa-en`, `sa-ar`.
- Every page is `noindex, nofollow` and `robots.txt` disallows everything. Canonical and hreflang tags still point at tgx.tradeling.com.
- Google Tag Manager is removed so the preview does not count in the live site's analytics.
- There is no `/api` here: the contact form shows its error message instead of sending.
