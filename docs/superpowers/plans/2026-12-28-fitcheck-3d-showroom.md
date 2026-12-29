# FitCheck 3D Showroom Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline). Steps use checkbox syntax.

**Goal:** A dark, interactive 3D showroom where the avatar wears the clothes, on a hardened app.

**Architecture:** Next.js App Router pages share one React Three Fiber stage. Blender (headless `bpy`) builds bodies and garments with identical shape keys plus a manifest. Security rules live in `lib/security.js`.

**Tech Stack:** Next 16, React 19, three, @react-three/fiber 9, drei 10, Mongoose, Blender 5.3.

**Spec:** `docs/superpowers/specs/2026-12-28-fitcheck-3d-showroom-design.md`

## Global Constraints
- `npm audit`: no high or critical findings.
- Up to 3 profiles; database shape and `calculateFit` unchanged.
- No runtime requests to third-party model, font-for-3D or HDR CDNs.
- Each model GLB under 2 MB. Verdicts are never shown by colour alone.
- Reduced motion respected; keyboard usable; fallback when WebGL is missing.
- No commits (folder is not a repository), no deploy without a yes.

## Review Focus
1. Profile with old `modelVariant` or no `bust`: loads and renders.
2. Measurements at slider extremes: clothes stay outside the body.
3. Non-JSON or oversized API body: 400, no internal error text.
4. Database down or `JWT_SECRET` missing: generic 500, pages still render.
5. Garment fields empty: neutral garment colour, no verdict.

---

### Task 1: Security
**Files:** create `lib/security.js`, `lib/security.test.js`, `lib/rateLimit.js`; modify `lib/auth.js`, the four API route files, `next.config.js`, `package.json`.

**Produces:**
- `readJson(request): Promise<object>` (throws `HttpError(400)`; limit 10 000 characters)
- `checkOrigin(request): void` (throws `HttpError(403)` when `Origin` host differs from `Host`)
- `sanitizeProfile(value): object` (only known fields, numbers within schema ranges)
- `requireSecret(env): string` (production: at least 32 characters, not the dev placeholder)
- `createLimiter(store, {max, windowMs}): (key) => Promise<boolean>`; `memoryStore()`

- [ ] Tests first: unknown fields dropped, out-of-range rejected, placeholder secret refused in production, 11th attempt in window refused, cross-origin refused.
- [ ] Implement; login and signup limited to 10 per 15 minutes per IP and per email, stored in MongoDB with a TTL index.
- [ ] Generic error messages; security headers including CSP.
- [ ] Upgrade packages; `await cookies()` and `await params`; `npm audit` and `npm run build` pass.

### Task 2: Blender models
**Files:** create `blender/build_models.py`, `blender/preview.py`, `public/models/{male,female}.glb`, `public/models/manifest.json`; delete the four old GLBs (originals stay in the zip).

**Produces:** nodes `body`, `shirt`, `trousers`, `dress`, `jacket`, `shoes`; shape keys `chest`, `waist`, `hip`, `shoulder`, `bust` on each. Influence 1 means +25% over the manifest's base measurement. Manifest: `{ step: 0.25, base: {...}, zones: {chest:[lo,hi], waist:[lo,hi], hip:[lo,hi]} }` per gender, metres.

- [ ] Script: import, normalise to 1.75 m / 1.66 m, repose female arms, clean hems by bisecting, export.
- [ ] Verify: render front and side at base and extremes; check sizes and key names.

### Task 3: 3D showroom
**Files:** create `lib/showroom.js`, `lib/showroom.test.js`, `components/showroom/{Stage,Avatar,Shell}.jsx`; rewrite `app/page.js`, `app/signup/page.js`, `app/fit-check/page.js`, `app/globals.css`, `components/{MeasurementForm,FitResult}.jsx`; delete `Avatar3D.jsx`, `HomeExperience.jsx`.

**Produces:**
- `morphWeights(profile, base, step): {chest,waist,hip,shoulder,bust}` clamped to [-1.6, 1.6]
- `zoneColors(fit): {chest,waist,hip}` hex strings, neutral when no verdict
- `LOOKS: {id,label,word,accent,pieces[]}[]`
- `<Stage view look profile fit />`, `view` in `full|chest|waist|hip|shoulder`

- [ ] Tests first for the two functions.
- [ ] Build the three screens and the phone layout from the Figma frames.

### Task 4: Verify
- [ ] `npm test`, `npm run build`, `npm audit`.
- [ ] Browser at desktop and 375 px: console clean, sliders reshape, outfits switch, fit colours match the panel.
