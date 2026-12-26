# Cloudflare Workers, Search & Advertising Launch Guide

## Current project setup

- Canonical origin: `https://mypdfbuilder.com/`.
- The site is a static React/Vite application. PDF, image, audio, and video processing runs in the visitor's browser; there is no application backend or database.
- GitHub source: `https://github.com/Abhishekpawar16/mypdfbuilder`.
- Cloudflare Workers Static Assets are configured in `wrangler.jsonc` to serve `dist/` with `not_found_handling` set to `404-page`.
- `public/_headers` is copied into the build output and defines the static asset security headers. [Cloudflare Workers Static Assets supports `_headers`](https://developers.cloudflare.com/workers/static-assets/headers/).
- The repository's release flow is `feature branch -> dev -> main`. `dev` is for integration; `main` is the production branch.
- No analytics or ad-serving code is active. AdSense remains disabled and no ad-unit slots are configured. `public/ads.txt` contains the publisher ID supplied for this project; verify it in the AdSense account before requesting review.
- Contact opens a prefilled email draft. It does not submit a message to an application server.

## Build locally

```bash
npm ci
npm run build
npm run preview
```

The build writes the production site to `dist/` and generates static landing pages for PDF and Audio & Video tools. Direct route loading and refresh should be checked on the preview server before release. No environment variables are required for the build.

## Cloudflare Workers Builds

1. In Cloudflare, connect the `Abhishekpawar16/mypdfbuilder` repository using Workers Builds (Git integration).
2. Set the build command to `npm run build` and the build output directory to `dist`.
3. Set `main` as the production branch. Keep non-production branches, including `dev`, on preview deployments.
4. Confirm a preview deployment from the PR or `dev` before merging changes to `main`.
5. Merge the reviewed `dev -> main` pull request. Workers Builds deploys the production branch when Git integration is configured for automatic builds. [Workers Builds Git integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/) · [Build branches and deployments](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/).
6. The repository also includes `wrangler.jsonc`; a maintainer with Cloudflare authentication can deploy manually using `npx wrangler deploy` when needed.

If Workers Builds has not yet been connected to this repository or automatic deployment is disabled, merging a pull request alone will not publish production. Confirm the Cloudflare project and deployment status in the dashboard.

## Production verification

- Open and refresh the homepage, PDF tools, Audio & Video hub, and each direct tool URL.
- Confirm `/robots.txt`, `/sitemap.xml`, and `/ads.txt` return the intended content. The `ads.txt` publisher ID must match the AdSense account; see [Google's ads.txt guidance](https://support.google.com/adsense/answer/9785052/ads-txt-faqs).
- Verify TLS, canonical host behavior, redirects, CSP, HSTS, content type, framing, referrer, and browser-permission headers on the live origin.
- Test representative PDF, image, audio, and video processing in supported browsers. Browser codec support varies by device and input format.
- Confirm `support@mypdfbuilder.com` is monitored and review privacy/legal copy against actual processing behavior and target markets.
- Add the verified domain to Search Console and submit the sitemap. Indexing and rankings are determined by Google and are not guaranteed by a deploy.

## AdSense

The publisher ID is staged in `ads.txt`; the ad component and ad script remain disabled. Before serving ads, verify the publisher ID, wait for site approval, configure actual ad-unit slots, update the Content Security Policy only for the required Google endpoints, and configure Google's consent requirements for applicable regions. An `ads.txt` entry does not mean ads are active or that the site is approved.

AdSense approval cannot be guaranteed. Review the site's current pages and navigation against [Google's site approval guidance](https://support.google.com/adsense/answer/7299563?hl=en) and [publisher policies for screens without publisher content](https://support.google.com/publisherpolicies/answer/11112688?hl=en).
