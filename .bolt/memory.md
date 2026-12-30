# Project memory

## Product intent & audience

- VibeRush: mobile-first, TikTok-style short vertical video app (Vite + React).
- Core flows: full-screen vertical video feed, swipe up/down to change videos with magnetic snap (scroll snap), autoplay + looping.
- Right-side floating action rail: Like (heart + counter, e.g. "12.4K" abbreviated format), Share (native share menu with fallback to copy-link + confirmation toast), Mute/unmute toggle.
- Test content: 3 real vertical videos from Pexels (verified reachable); each has author + description overlay.
- Spanish-language UI; audience expects mobile phone usage.

## Brand personality & voice

- Fun, social, fast-paced short-video vibe; concise Spanish copy for UI labels and confirmations.

## Visual design & UX direction

- Black full-viewport background; app fills entire mobile screen with no side scrolling or borders.
- Brand name "VibeRush" displayed at top.
- Vertical feed with CSS scroll snap for magnetic snapping; dot indicator rail on the right shows current video position.
- Only the visible video plays (audio and playback gated to active slide).
- Autoplay starts muted (browser policy) with first user tap enabling audio; mute button in upper area.
- Compact interactions: toast/aviso for share confirmation.

## Decisions, constraints & rationale

- Videos autoplay muted initially due to browser autoplay/audio policy; audio enabled on first interaction.
- Share uses `navigator.share` when available, falls back to clipboard copy.
- Like counters formatted in abbreviated form (K notation) and toggle on tap.
- Heavy build commands (`npm run build`) hang in this environment; validated compilation via esbuild JS API and checked video URLs directly with HTTP requests instead.
- Use Pexels direct video URLs as test assets.

## Open questions & assumptions

- Future features undecided: infinite feed / more videos, real backend for likes/shares, comments, navigation, horizontal scrolling for multiple feeds.
- Assumed portrait-only mobile target; desktop behavior not addressed.