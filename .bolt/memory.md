# Project memory

## Product intent & audience

- VibeRush: mobile-first, TikTok-style short vertical video app (Vite + React).
- Core flows: full-screen vertical video feed, swipe up/down with magnetic snap (scroll snap), autoplay + looping.
- Right-side floating action rail: Like (heart + abbreviated counter, e.g. "12.4K"), Share (native share menu, fallback copy-link + toast), Mute/unmute.
- Test content: 3 real vertical videos from Pexels (verified reachable); each with author + description overlay.
- Spanish-language UI; audience expects mobile phone usage.
- Deployment target: GitHub Pages under repo path `/viberush-app/`.

## Brand personality & voice

- Fun, social, fast-paced short-video vibe; concise Spanish copy for UI labels and confirmations.

## Visual design & UX direction

- Black full-viewport background; app fills entire mobile screen, no side scrolling or borders.
- Brand name "VibeRush" at top.
- Vertical feed with CSS scroll snap; right-side dot indicator rail shows current position.
- Only the visible video plays (audio and playback gated to active slide).
- Autoplay starts muted (browser policy); first user tap enables audio; mute button in upper area.
- Compact interactions: toast/aviso for share confirmation.

## Decisions, constraints & rationale

- Autoplay muted initially per browser policy; audio enabled on first interaction.
- Share uses `navigator.share` when available, falls back to clipboard copy.
- Like counters in abbreviated K notation, toggle on tap.
- Heavy build commands (`npm run build`) hang in this environment; validated via esbuild JS API and direct HTTP checks of video URLs.
- Pexels direct video URLs as test assets.
- CI/CD: `.github/workflows/deploy.yml` builds and publishes to GitHub Pages on push to main (also manual dispatch trigger). User must enable "GitHub Actions" as Pages source in repo settings.
- Vite `base` set conditionally (env-gated) so Pages builds use `/viberush-app/` while local/Bolt preview serves from root — avoids breaking dev preview.
- Assets (videos, icons, styles) must resolve under the repo subpath in production.

## Open questions & assumptions

- Future features undecided: infinite feed / more videos, real backend for likes/shares, comments, navigation, horizontal scrolling for multiple feeds.
- Assumed portrait-only mobile target; desktop behavior not addressed.
- Assumed repo is `viberush-app` under user's GitHub account; custom domain not requested.