# The Forger's Vault — Spot the Forgery

**12 galleries · 150 forgeries · 4 forgers · 4 difficulty tiers · 36 stars to earn**

You are the chief authenticator of a vault of paintings. Four master forgers —
Madame Vermeer-Noir (swaps pigments), the Vanishing Baron (makes details
disappear), Professor Tilt (nudges and rescales), and the Mirror Twin (flips
motifs) — have seeded twelve galleries with forgeries. Each gallery shows an
original painting beside a suspect copy. Expose every forgery.

## The signature mechanic: the synced double loupe

Move the loupe over either painting and **both lenses track the same spot at
2.4× magnification**, so a forgery can be compared brushstroke-to-brushstroke
without looking back and forth. Hold **Space** to blink-compare — the suspect
copy flashes into the original and back, and forgeries flicker.

## Content

- **12 procedural paintings**: Dawn Harbor, The Rose Garden, Lantern Market,
  Alpine Silence, The Grand Library, Oasis at Noon, Coral Reef, Harvest Farm,
  Snowy Village, Neon Night City, Autumn Park, Orbital Station.
- **150 planted forgeries** across 4 tiers: Apprentice (8 per painting),
  Forger (11), Master (14), Grand Forger (17) — each forger's mutations match
  their signature style.
- Combo multiplier (up to ×5), par-time bonuses, expert hints, false-accusation
  penalties, 3-star ratings, gallery unlocking, and saved best scores.
- Full keyboard play (arrows + Enter, Tab switches panels, H hint, P pause),
  WebAudio feedback, and a case file profiling every forger and tier.

Both panels render from one seeded element list, so they match pixel-for-pixel
except exactly at the planted forgeries — a built-in audit (`auditLevel`)
verifies every difference is real and nothing else changed.

## Run

```
node serve.ts        # then open http://localhost:8080
node main.ts         # hand-in program: copies game/ + screenshots/ to /output, writes dossier.json
```

Static files only, no network requests, no build step. MIT licensed.
