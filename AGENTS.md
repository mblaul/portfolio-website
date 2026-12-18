# Portfolio website

Matt Blaul's portfolio, a SvelteKit rewrite on the `rewrite` branch (`master` is the old 2021 app).

Design: Figma file `JJmyGhLnQTpttUhrEFobus` ("Sites"), node `73:12`, "Portfolio, Desktop - Final Design". Its three frames read as an intro sequence: name, then bio and photo, then call to action and Projects.

## Code style

- No comments. Make the code say it instead: descriptive names, small named functions and constants, precise types. If something seems to need a comment, rename or restructure until it doesn't.

## Commands

Use bun (no npm/node on the main dev machine).

```bash
bun install          # also applies patches/shaders@4.0.7.patch
bun run dev          # we usually run it on --port 5300
bun run check        # svelte-check; keep it at 0 errors, 0 warnings
bun run build        # adapter-node output in build/, for the droplet
bun run start        # serves build/ with Bun
bun run send-digest  # emails queued contact messages (cron runs this)
bun test             # unit tests (bun:test)
```

Everything runs on Bun (`bun --bun vite ...`), because the contact queue uses `bun:sqlite`. Under Node the server can't load it.

## Stack quirks (SvelteKit 3, Svelte 5 runes)

- Config lives in `vite.config.ts`; there is no `svelte.config.js`.
- `$lib` is gone: import from `#lib/...` (the package.json `imports` alias). `$app/environment` is now `$app/env`.
- Experimental features are on: remote functions (`src/lib/projects.remote.ts` is a `query` awaited in markup, `src/lib/contact.remote.ts` a `form`) and Svelte's async markup.
- Environment variables for the app are declared in `src/env.ts` and imported from `$app/env/private`. `tsconfig.json` `types` must keep `$app/types` next to `bun`.

## How the pieces fit

- `src/lib/CheckerRipple.svelte`: the WebGPU hero (the `shaders` library). Lazy-loaded from `+page.svelte` because the library is ~1.3 MB.
- `src/routes/+page.svelte`: full-screen hero; `.fade-into-page-wash` is a CSS radial gradient in the page colour that fades the ripple out (deliberately CSS, not in-shader).
- `src/lib/components/Intro.svelte`: GSAP intro timeline, then the role flipper. Roles, colours and taglines are in `src/lib/roles.ts`.
- `src/lib/motion.ts`: `GSAP_ENABLED` master switch for every GSAP animation. Off: everything shows finished and the title stays on the first role.
- Theme: the jijiui pattern. Tokens in `src/app.css` switch on `data-theme="theme-light" | "theme-dark"` on `<html>`, defaulting to the system setting. `ThemeToggle.svelte` flips and saves it; the inline script in `src/app.html` applies a saved choice before first paint (no white flash) and adds `html.js`. The dark token block appears twice in `app.css` on purpose: CSS can't share one block between a media query and an attribute selector.
- Contact: see "Contact messages" below.

## Why the code looks the way it does

Things the code can't say for itself (the code has no comments, see Code style).

Ripple (`CheckerRipple.svelte`):
- Keep `bandsFromInnermost` lengths equal: there is one displacement wave per colour, evenly spaced, so unequal bands slide out of step with the waves.
- The library draws a ring wherever a sine running outward from the origin is below a threshold, so `thickness` is non-linear and `softness` is a tolerance on the sine's height, not a distance. `libraryThicknessForCycleFraction` and `librarySoftnessForCycleFraction` convert from "fraction of the cycle".
- The last band is the board's own colour; every other band is a ring layer clipped to the board's squares, covering its own length plus all bands before it, painted widest first. The phase shift lines up inner edges so the colours sit in order instead of nesting.
- The wave rings are colour-count times finer and faster because the library moves rings by phase; finer rings would otherwise travel more slowly.
- Displacement reads brightness in linear light, where `#bcbcbc` means "don't move": white crests lift, grey troughs rest. Seen from a low angle a rising point just moves up the screen, so the board is tipped into perspective first and then displaced straight up (angle 90). `waveWarpAmount` past about 0.05 tears the squares.
- A rotated board doesn't reach the box corners. Wrapping it leaves seams where two same-coloured squares read as one double square, so the board is enlarged to cover the box instead, with proportionally more squares. It's also offset so a coloured square sits exactly on the ripple origin.
- There's no opaque base layer: the page shows through the empty squares.
- `renderScale` only applies when it divides the art pixel's size in whole device pixels (5px on a 1.25x screen is 6 device px, so 2 works). The stage size is nudged so the canvas buffer is whole pixels, or the browser resamples unevenly. `Pixelate` takes cells along the longest edge.

Intro (`Intro.svelte`):
- `.hidden-until-animated` keeps the box invisible until GSAP starts, only with JS on, animations on and motion allowed, so the finished layout never flashes first.
- Every role is laid out invisibly in the same grid cell (`.invisible-width-reserver`) so the box is always as wide as the widest role and never resizes while flipping. Screen readers get one sentence listing all roles instead of hearing every flip.
- The flip squashes the title card flat, swaps the role while it's too thin to see, and springs back. Reduced motion gets a cross-fade instead.
- Speech fallback: "Blaul" rhymes with "wow". A German voice reads "Matt Blaul" correctly; English voices get the respelling "Matt blaow" (browsers ignore IPA). Voice lists load asynchronously, so they're fetched on page load and refreshed on `voiceschanged`.

Contact modal (`ContactDialog.svelte`):
- A native `<dialog>` opened with `commandfor`/`command="show-modal"`, which works without JavaScript. `runDialogCommandIfUnsupported` covers browsers without invoker commands (Safari before 26.2).
- It opens over the ripple, so it animates only transform and opacity, and the backdrop is a flat tint: a backdrop blur would re-blur the moving shader every frame.

## Contact messages

Nothing is emailed when someone submits the form, so bots can't use it to spam the inbox.

- `sendMessage` (`src/lib/contact.remote.ts`) validates with `contactSchema` (`src/lib/contact.ts`, shared with the browser as a preflight), drops submissions that fill the hidden `botTrapWebsite` field, allows 3 submissions per client address per hour (in memory), and inserts a row into SQLite.
- Table `contact_messages` (`src/lib/server/contact-queue.ts`): `id`, `name`, `email`, `message`, `received_at`, `notification_sent` (null until included in a digest).
- `scripts/send-digest.ts` emails every row with a null `notification_sent` in one Resend email, then stamps them. With nothing new it sends nothing.
- Sending retries with exponential backoff (`src/lib/server/exponential-backoff.ts`): network errors, 429 and 5xx are `RetryableFailure`s, retried after about 1, 2, 4, 8, 16, 32s (±20% jitter, at least any `Retry-After`), 7 attempts in all. Other 4xx (bad key, unverified sender) are `PermanentFailure`s and stop at once. An `Idempotency-Key` built from the message ids makes retries safe. If every attempt fails, the script exits non-zero, nothing is stamped, and the next cron run includes those messages.

## Deploying to the droplet

1. `bun install && bun run build`, then run `bun run start` under systemd (or similar) behind a reverse proxy.
2. Environment (see `.env.example`; Bun reads `.env` for the digest script):
   - `ORIGIN`: the site's public URL; adapter-node needs it to accept form posts.
   - `ADDRESS_HEADER=X-Forwarded-For` (and `XFF_DEPTH` if there's more than one proxy): without it every visitor has the proxy's address and shares one rate limit.
   - `CONTACT_DATABASE_PATH`: SQLite file, default `data/contact.sqlite` (gitignored). Keep it outside the deploy directory if deploys replace that directory.
   - `RESEND_API_KEY`, `DIGEST_FROM` (an address on a domain verified in Resend), `DIGEST_TO`, `DIGEST_TIME_ZONE` (for the times shown in the email).
3. Cron, twice a day, from the project directory: `0 9,18 * * * cd /path/to/portfolio-website && bun run send-digest >> /var/log/portfolio-digest.log 2>&1`

## Performance rules (learned the hard way)

The ripple saturated the GPU on a 1.25× laptop display; profiles showed dropped frames, not main-thread work. Keep these:

- The ripple renders at half resolution (`renderScale` prop) with exact integer pixel mapping, and falls back to full resolution when blocks don't divide evenly. Don't go much lower: 1/5 resolution looked too soft.
- It is capped at 30 fps via the `frameRateCap` prop, which we added to the library's Svelte `Shader` with `bun patch`. The patch must stay in `package.json` `patchedDependencies`.
- Animate only `transform` and `opacity` near the shader, on elements with `will-change`; anything that repaints over the WebGPU canvas drops frames. Avoid GSAP `autoAlpha` there (it toggles `visibility`, which repaints).
- Dev-only URL switches for comparisons: `?rs=1` (full resolution), `?fps=60` or `?fps=0` (uncapped).
- A real Chrome DevTools performance trace from the user's machine is the only reliable measure; headless SwiftShader can't reproduce GPU lag.

## Open items

- The site still deploys to Netlify (likely the old `master` app); the rewrite needs the droplet setup above.
- The speaker button plays `src/lib/assets/name-pronunciation.mp3`: the Piper neural voice `en-us-amy-low` (from the rhasspy/piper v0.0.2 GitHub release), run on the exact phonemes `mˈæt blˈaʊl` rather than text, then trimmed and loudness-normalised with ffmpeg. Browser speech stays as the fallback if the clip can't play.
