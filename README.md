# FitCheck — blueprint

A web app where you build a 3D avatar from your real body measurements, save
up to 3 profiles, then check any garment's measurements against it before you
buy — so you know if it'll be tight, loose, or a good fit before your money
leaves your account.

This zip is a **working scaffold**, not a finished product. It runs, it has
a real (if simplified) fit-calculation engine, and a real 3D avatar you can
rotate — but the visual fit is currently a placeholder mannequin built from
primitives, not a photorealistic body. That's intentional — see "Roadmap"
below for why, and what to upgrade first.

## What's actually working right now

- Sliders for height/chest/waist/hip/shoulder that update a 3D avatar **live**
  (`components/MeasurementForm.jsx` + `components/Avatar3D.jsx`)
- A real fit-comparison algorithm (`lib/fitLogic.js`) — not a stub — that
  compares garment measurements to body measurements per area (chest, waist,
  hip) and returns tight/good/loose with the actual ease in cm
- Color-coded fit results (amber = tight, blue = loose, green = good), and the
  avatar itself tints to match
- A signature visual motif: tick-mark "measuring tape" dividers, used
  functionally as section breaks
- Zustand store (`lib/store.js`) holding up to 3 saved measurement profiles

## What's stubbed / not built yet

- **No login/auth or database wiring** — `mongoose`, `bcryptjs`, and
  `jsonwebtoken` are in `package.json` as dependencies because you'll need
  them, but there's no `/api` route or MongoDB connection yet. See Prompt 1
  below.
- **No real 3D body mesh** — `public/models/` is empty. `Avatar3D.jsx` has a
  fallback `PlaceholderAvatar` (primitive capsules) so the app runs with zero
  external assets, and a `RealAvatar` component ready to receive a real
  rigged `.glb` the moment you have one. See "3D model setup" below.
- **No garment-link scraping** — you type garment measurements in manually.
  Real Jumia/Shein pages don't expose consistent flat measurements, so this
  was deliberately left out of the MVP (see earlier discussion — this is a
  whole project on its own).

## Project structure

```
fitcheck/
  app/
    page.js              landing page
    signup/page.js        measurement input + live avatar
    fit-check/page.js     garment input + fit verdict
    layout.js, globals.css
  components/
    Avatar3D.jsx           3D avatar (placeholder + real-model path)
    MeasurementForm.jsx    live sliders
    FitResult.jsx          color-coded verdict cards
    TapeDivider.jsx        signature tick-mark divider
  lib/
    fitLogic.js            fit calculation + measurement-to-scale math
    store.js               zustand store, profiles, base reference body
  public/models/           put base-body.glb here (see below)
```

## Running it

```bash
npm install
npm run dev
```

Open http://localhost:3000. No `.env` or database needed to try the current
flow — it all runs in memory via zustand.

## 3D model setup (to go from placeholder → real body)

1. Download **MakeHuman** (free): http://www.makehumancommunity.org/
2. In MakeHuman, set the body to roughly the base measurements defined in
   `lib/store.js` (`BASE_BODY`: height 170cm, chest 90cm, waist 80cm, hip
   95cm, shoulder 42cm). This is your reference body — all scaling math is
   relative to it.
3. Export as glTF (`.glb`), with a skeleton/rig included.
4. Put the file at `public/models/base-body.glb`.
5. Open it once in https://gltf-viewer.donmccurdy.com/ and note the actual
   bone names (they likely won't match `Chest` / `Spine1` / `Hips` /
   `Shoulders` used as placeholders in `components/Avatar3D.jsx` —
   `BONE_NAME_MAP` at the top of that file needs updating to match).
6. In `app/signup/page.js` and `app/fit-check/page.js`, change
   `<Avatar3D profile={profile} />` to `<Avatar3D profile={profile}
   useRealModel />`.

## Design system (for consistency as you build more pages)

- **Palette**: canvas `#EDE6D6` (background), ink `#201A17` (text), indigo
  `#2B3A67` (primary accent), gold `#C9A227` (CTAs), rust `#A6432D` (too
  tight), blueFit `#3E6B8A` (too loose), greenFit `#4A7A56` (good fit)
- **Type**: Fraunces (display/headings), Work Sans (body), IBM Plex Mono
  (numbers/measurements — deliberately monospace so cm values line up)
- **Signature motif**: the tick-mark tape divider (`TapeDivider.jsx`) — reuse
  it rather than inventing a new divider style elsewhere

## Roadmap (in the order I'd actually build them)

1. **Auth + database** — accounts, saved profiles persisting across sessions
2. **Better fit math** — right now ease tolerance is a flat ±3cm for every
   body; real fit varies by garment type (fitted shirt vs. loose dress) and
   fabric stretch. Worth its own settings.
3. **Real 3D body** — MakeHuman mesh + bone scaling (see above)
4. **Morph targets instead of bone scaling** — once bone scaling works,
   upgrading to blend-shape morphs (sculpted in Blender) gives more realistic
   body shape changes, not just stretched primitives
5. **Garment photo/cloth simulation** — the actual "hardest part" from our
   earlier discussion; skip until everything above is solid
