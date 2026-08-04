# FitCheck — blueprint

A web app where you build a 3D avatar from your real body measurements, save
up to 3 profiles, then check any garment's measurements against it before you
buy — so you know if it'll be tight, loose, or a good fit before your money
leaves your account.

This is a **working app**, not just a scaffold: real user accounts, real
MongoDB persistence, a real (if simplified) fit-calculation engine, and real
3D avatar bodies (male + female, with multiple body-model variants) that
morph live from your measurement sliders. See "Known issues / limitations"
below for what to check/change before shipping this to real users or
selling it, and "Roadmap" for what to build next.

## What's actually working right now

- Sliders for height/chest/waist/hip/shoulder/bust that update a 3D avatar
  **live** (`components/MeasurementForm.jsx` + `components/Avatar3D.jsx`)
- Real user accounts: signup/login with hashed passwords (bcryptjs) and a
  JWT stored in an httpOnly cookie (`lib/auth.js`, `app/api/auth/*`)
- Real MongoDB persistence via Mongoose (`lib/mongodb.js`, `models/User.js`)
  — up to 3 measurement profiles saved per account
  (`app/api/profiles/route.js`, `app/api/profiles/[id]/route.js`)
- Real 3D avatar bodies (not just the primitive placeholder) for both
  genders, each with a choice of body-model variant (`MODEL_LABELS` in
  `components/Avatar3D.jsx`), all morphed live via direct vertex
  manipulation as sliders move — see "Known issues" below for the caveats
  of this approach
- A real fit-comparison algorithm (`lib/fitLogic.js`) — not a stub — that
  compares garment measurements to body measurements per area (chest, waist,
  hip) and returns tight/good/loose with the actual ease in cm
- Color-coded fit results (amber = tight, blue = loose, green = good), and the
  avatar itself tints to match
- A signature visual motif: tick-mark "measuring tape" dividers, used
  functionally as section breaks
- Zustand store (`lib/store.js`) holding up to 3 saved measurement profiles,
  synced to MongoDB through the `/api/profiles` routes

## What's stubbed / not built yet

- **No garment-link scraping** — you type garment measurements in manually.
  Real Jumia/Shein pages don't expose consistent flat measurements, so this
  was deliberately left out of the MVP (see earlier discussion — this is a
  whole project on its own).
- **No password reset / email verification flow** — signup + login only.
- **No rate limiting** on the auth API routes.

## Known issues / limitations (read before selling or deploying this)

Things a buyer or future maintainer should know about / check first:

1. **`JWT_SECRET` in `.env.local` is a dev placeholder**
   (`fitcheck-dev-secret-change-me`) — it MUST be replaced with a long random
   production secret before any real deployment. `.env.local` is gitignored
   and is never committed, so each environment (dev machine, buyer, hosting
   provider) needs to create its own with real values — see "Environment
   variables" below.
2. **Rotate the MongoDB Atlas password before handing this project to
   anyone** if the connection string was ever shared outside your own
   machine (e.g. pasted in chat/email/screenshots) — treat any credential
   that left your local `.env.local` as compromised.
3. **`BaseCharacter.blend` is not wired up.** It was dropped into the project
   root as a candidate body model but `.blend` files need Blender to export
   to a web format (`.glb`/`.fbx`/`.obj`); Blender wasn't available when this
   was built, so this file is currently unused. To add it: open in Blender →
   export glTF 2.0 (binary) → save into `public/models/` → add an entry to
   `MODEL_PATH`/`MODEL_LABELS` in `components/Avatar3D.jsx`.
4. **The body-morph system is vertex-based, not a rigged skeleton**, and its
   "which vertices belong to which body part" logic (`BODY_BANDS`,
   `BUST_BAND`, `torsoRadius` arm-exclusion in `components/Avatar3D.jsx`) was
   tuned against the specific proportions of the shipped base meshes. If you
   swap in a new/differently-proportioned `.glb` body model, re-check the
   sliders at extreme values (e.g. bust/waist/hip near their min/max) — the
   band-height fractions and the torso-radius outlier filter may need
   re-tuning for a very different mesh. This is documented with "EDIT HERE"
   comments at the relevant constants in that file.
5. **Fit-tolerance math is intentionally simple** — a flat ±3cm ease band
   applied the same way regardless of garment type or fabric. Fine for an
   MVP/demo; see "Roadmap" item 2 for the real upgrade path.
6. **No automated CI** — `npm test` runs `lib/fitLogic.test.js` locally but
   there's no GitHub Actions workflow wired up yet.
7. **`npm audit`** hasn't been run/reviewed as part of this work — do that
   before a production deploy, same as any Node project.

## Environment variables

Create `fitcheck/.env.local` (never commit this file) with:

```bash
MONGODB_URI=your-mongodb-atlas-connection-string
JWT_SECRET=a-long-random-production-secret
```

`MONGODB_URI` needs network access allowed from wherever the app runs (Atlas
project → Network Access → IP Access List; `0.0.0.0/0` is the simplest option
for serverless hosts with unpredictable outbound IPs, at the cost of being
open to any IP — use Atlas's built-in auth on the connection string as the
real security boundary in that case).

## Project structure

```
fitcheck/
  app/
    page.js              landing page
    signup/page.js        measurement input + live avatar
    fit-check/page.js     garment input + fit verdict
    layout.js, globals.css
    api/
      auth/login/route.js    POST login (JWT httpOnly cookie)
      auth/signup/route.js   POST signup
      profiles/route.js      GET/POST profiles for the logged-in user
      profiles/[id]/route.js PUT/DELETE a single profile
  components/
    Avatar3D.jsx           3D avatar (placeholder + real-model path,
                           multi-variant picker, vertex-based body morph)
    MeasurementForm.jsx    live sliders
    FitResult.jsx          color-coded verdict cards
    TapeDivider.jsx        signature tick-mark divider
  lib/
    fitLogic.js            fit calculation + measurement-to-scale math
    store.js               zustand store, profiles, base reference body
    mongodb.js             MongoDB/mongoose connection helper (cached)
    auth.js                JWT sign/verify + cookie helpers
  models/
    User.js                mongoose schema: email, password hash, profiles[]
  public/models/           real .glb body models (already included, see below)
```

## Running it

```bash
npm install
```

Create `.env.local` first (see "Environment variables" above), then:

```bash
npm run dev
```

Open http://localhost:3000. Sign up for an account to save profiles — without
a valid `MONGODB_URI`, auth/profile-save requests will fail (the 3D avatar
and fit-check pages still render either way).

## 3D model setup (already done, kept here for reference)

`public/models/` already ships with working `.glb` bodies for both genders
(male-base / male-base-v2 "Athletic" / female-base / body1 "Alternate") and
`components/Avatar3D.jsx` picks between them via the `variant` prop and
`MODEL_PATH`/`MODEL_LABELS`. To add another body model:

1. Get (or export) a `.glb`. Non-`.glb` sources need converting first:
   `.obj` → `npx --yes obj2gltf -i model.obj -o model.glb --binary`;
   `.fbx` → the `fbx2gltf` npm package's Node API (it's not a CLI):
   `node -e "require('fbx2gltf')('model.fbx','model.glb').then(()=>console.log('done'))"`;
   `.blend` → open in Blender and export glTF 2.0 (binary) directly.
2. **Check triangle winding.** Converted FBX/OBJ meshes sometimes come out
   with flipped winding order, which makes three.js back-face-cull the
   entire mesh (renders as a blank canvas, no console errors). The app
   already sets `material.side = THREE.DoubleSide` on every real-model
   material as a defensive fix, but if you write new mesh-handling code,
   keep this in mind.
3. Put the file in `public/models/`, then add it to `MODEL_PATH` and
   `MODEL_LABELS` in `components/Avatar3D.jsx`.
4. If the mesh's proportions differ significantly from the existing bodies,
   re-check `BODY_BANDS` / `BUST_BAND` / `torsoRadius` — see "Known issues"
   item 4 above.

## Design system (for consistency as you build more pages)

- **Palette**: canvas `#EDE6D6` (background), ink `#201A17` (text), indigo
  `#2B3A67` (primary accent), gold `#C9A227` (CTAs), rust `#A6432D` (too
  tight), blueFit `#3E6B8A` (too loose), greenFit `#4A7A56` (good fit)
- **Type**: Fraunces (display/headings), Work Sans (body), IBM Plex Mono
  (numbers/measurements — deliberately monospace so cm values line up)
- **Signature motif**: the tick-mark tape divider (`TapeDivider.jsx`) — reuse
  it rather than inventing a new divider style elsewhere

## Roadmap (in the order I'd actually build them)

Auth, database persistence, and real 3D bodies (items originally planned
here) are **done** — see "What's actually working right now" above. What's
left, in order:

1. **Better fit math** — right now ease tolerance is a flat ±3cm for every
   body; real fit varies by garment type (fitted shirt vs. loose dress) and
   fabric stretch. Worth its own settings.
2. **Wire up `BaseCharacter.blend`** as another body variant (needs Blender
   to export — see "Known issues" item 3).
3. **Rig + real skeletal morph targets** — the current vertex-band morphing
   works but is mesh-proportion-sensitive (see "Known issues" item 4).
   Sculpted blend-shape morphs in Blender, blended via
   `morphTargetInfluences`, would be more robust and realistic than the
   current direct-vertex-manipulation approach.
4. **Garment photo/cloth simulation** — the actual "hardest part" from our
   earlier discussion; skip until everything above is solid.
