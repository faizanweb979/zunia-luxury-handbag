# ZUNIA — Google Flow clips for the scroll film

**Status: PENDING — no clips generated yet.**
**Account:** second Google account `faizanniaz369@gmail.com` — 50 free credits/day, refresh daily 19:36 PKT. Generate in the **device browser** where that account is signed in. **No purchase, no paid upgrade.** If credits run out, stop and report — do not buy more.

## The three clips (see `FLOW-BRIEF.md` in the project root for exact prompts)

| File (exact name) | Role | Length | Use in film |
|---|---|---|---|
| `hero-ambient-loop.mp4` | Hero ambient loop — bag + gold architecture, slow drift | 5–8 s | Scene 1, screen blend, low opacity over the 3D hero |
| `craft-scrub.mp4` | Craft scrub — leather macro / stitching / clasp, steady lateral move | 5–8 s | Scene 5, framed panel, scroll-scrubbed (Apple style) |
| `texture-light-sweep.mp4` | Texture / light-sweep loop — gold light over dark leather | 5–8 s | Scene 4, screen blend, low opacity |

## Rules (locked)

- **ZUNIA look only:** champagne gold `#C6A15B`, warm ivory, espresso, soft black. Same tote shape + same gold hardware in every clip — use the site's hero still (`site/qa/film/film-s4.png`) as the first frame / reference image where Flow supports it, so the bag stays recognisable.
- **Flow clips are editorial / ambient / texture ONLY.** The 3D model is the only thing that rotates. Never use a Flow clip as the rotating product, never present a Flow frame as a different angle of the same bag.
- **Compression (mandatory):** ffmpeg to MP4 (H.264) + WebM where it helps, **each clip < 2 MB**, muted, loop, playsinline. Suggested: `ffmpeg -i in.mp4 -vf "scale=1280:-2" -c:v libx264 -crf 26 -preset slow -movflags +faststart -an out.mp4` then check size; raise CRF / lower to 960px wide if still over 2 MB.
- **Landing a clip:** (1) put the compressed file here under the exact name above, (2) flip its `available` flag to `true` in `site/src/data/flowClips.js`, (3) log the credits in `site/qa/film/flow-credits-log.md`, (4) rebuild + re-QA. Until the flag is on, the film renders pure 3D and fires no video request.

## Credit log

See `site/qa/film/flow-credits-log.md` — 0 credits used so far, nothing generated yet.
