# Project memory

## Product intent & audience

- VibeRush: mobile-first, strictly consumption-only short vertical video app (Vite + React); no video upload feature by design.
- Bottom nav has exactly 3 real tabs: Inicio (feed), Explorar (categories), Perfil.
- Perfil screen: gear (Ajustes) button top-right opening a TikTok-style slide-in settings menu with: Administración de cuenta (Cambiar cuenta — editable saved account name; Eliminar cuenta — confirmation, clears stored data), Políticas de Privacidad, Términos de Uso, and app version (1.0.0).
- Core feed: full-screen vertical video feed, swipe up/down with magnetic snap (scroll snap), autoplay + looping; only visible video plays.
- Right-side floating action rail: Like (heart + abbreviated counter, e.g. "12.4K"), Share (native share menu, fallback copy-link + toast), Mute/unmute.
- Test content: 3 real vertical videos from Pexels; each with author + description overlay.
- Spanish-language UI; audience expects mobile phone usage.
- Deployment target: GitHub Pages under repo path `/viberush-app/`.

## Brand personality & voice

- Fun, social, fast-paced short-video vibe; concise Spanish copy for UI labels, confirmations, and legal/settings menu items.

## Visual design & UX direction

- Black full-viewport background; app fills entire mobile screen, no side scrolling or borders.
- Brand name "VibeRush" at top.
- Vertical feed with CSS scroll snap; right-side dot indicator rail shows current position.
- Autoplay starts muted (browser policy); first user tap enables audio; mute button in upper area.
- Compact interactions: toast/aviso for confirmations (share, account deletion).
- Settings menu is a slide-in panel with TikTok-style animations.

## Decisions, constraints & rationale

- App is consumption-only: upload (+) button removed from nav per user request; nav limited to the 3 real tabs.
- Account name and likes persisted locally on device (localStorage-style persistence surviving reloads); keep auth references secure — never store passwords/tokens in code or memory.
- Autoplay muted initially per browser policy; audio enabled on first interaction.
- Share uses `navigator.share` when available, falls back to clipboard copy.
- Like counters in abbreviated K notation, toggle on tap.
- Heavy build commands (`npm run build`) hang in this environment; validated via esbuild JS API and direct HTTP checks of video URLs.
- Pexels direct video URLs as test assets (verified reachable).
- CI/CD: `.github/workflows/deploy.yml` builds and publishes to GitHub Pages on push to main (also manual dispatch trigger). User must enable "GitHub Actions" as Pages source in repo settings.
- Vite `base` set conditionally (env-gated) so Pages builds use `/viberush-app/` while local/Bolt preview serves from root — avoids breaking dev preview; assets must resolve under the repo subpath in production.

## Open questions & assumptions

- Future features undecided: infinite feed / more videos, real backend for likes/shares/account, comments, horizontal scrolling for multiple feeds.
- Explorar currently shows categories; content sourcing for more videos not resolved.
- Assumed portrait-only mobile target; desktop behavior not addressed.
- Assumed repo is `viberush-app` under user's GitHub account; custom domain not requested.