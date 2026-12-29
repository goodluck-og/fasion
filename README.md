# FitCheck — blueprint

A web app where you build a 3D avatar from your real body measurements, save
up to 3 profiles, then check any garment's measurements against it before you
buy — so you know if it'll be tight, loose, or a good fit before your money
leaves your account.

This is a **working app**, not just a scaffold: real user accounts, real
MongoDB persistence, a real (if simplified) fit-calculation engine, and real
3D bodies and clothes (male + female) that
reshape live from your measurement sliders. See "Known issues / limitations"
below for what to check/change before shipping this to real users or
selling it, and "Roadmap" for what to build next.

## What's working

- A dark 3D showroom: change outfits, drag to turn, scroll to move in on the body
- Sliders for height, chest, waist, hip, shoulder and bust that reshape the body and its clothes
- Fit check where the avatar wears the garment, with chest, waist and hip
  coloured tight (amber), good (green) or loose (blue) and also written out
- Accounts (bcrypt passwords, httpOnly JWT cookie) with up to 3 saved profiles in MongoDB
- Sign-in rate limiting, input validation and security headers

Not built: garment-link scraping, password reset, email verification, cloth physics.

## Environment variables

Create `.env.local` (never commit it):

```bash
MONGODB_URI=your-mongodb-atlas-connection-string
JWT_SECRET=a-long-random-secret-of-at-least-32-characters
```

**In production the app refuses to sign anyone in if `JWT_SECRET` is shorter than
32 characters or is a placeholder.** Set it at your host before deploying.
Rotate the MongoDB password if the connection string was ever shared.

## Running it in VS Code

1. Install Node.js 22 or newer, then open this folder in VS Code (File > Open Folder).
2. Copy `.env.example` to a new file named `.env.local` and fill in `MONGODB_URI`.
3. In the VS Code terminal run `npm install` once.
4. Press **F5** (or run `npm run dev`) and open http://localhost:3000.

`localhost` only opens on your own computer. To share the site, send the public
address: https://fasion-red.vercel.app

Tests: `npm test`. Production build: `npm run build`. Without a database the
pages, 3D and Fit check still work; accounts and saving do not.

## Project structure

```
app/                     pages and API routes
components/showroom/     Stage (scene and camera), Avatar (body and clothes), Nav, Shell
components/              MeasurementForm, FitResult, sound toggle and effects
lib/fitLogic.js          fit calculation
lib/showroom.js          slider-to-shape maths, fit colours, outfits
lib/security.js          input checks and secret rules (rateLimit.js, limiter.js)
blender/build_models.py  builds the 3D models
public/models/           male.glb, female.glb, manifest.json
```

## Rebuilding the 3D models

`public/models/*.glb` are generated; do not edit them by hand. The script needs
Blender and a folder holding the two source meshes, `male-base.glb` and
`female-base.glb`. They are kept in `blender/source/`:

```bash
blender -b --factory-startup -P blender/build_models.py -- blender/source public/models
blender -b --factory-startup -P blender/preview.py -- public/models <image folder>
```

Each mesh has shape keys `chest, waist, hip, shoulder, bust`; a value of 1 means +25%.

## Design

Background `#0B0A0D`, text `#EDE6D6`, gold `#C9A227`; verdicts tight `#D9871F`,
good `#4A9A62`, loose `#4F86C6`. Fraunces for headings, Work Sans for body,
IBM Plex Mono for measurements.

## Next

1. Better fit maths: ease that depends on garment type and fabric stretch.
2. More detailed garments (seams, fabric textures).
3. Password reset and email verification.
