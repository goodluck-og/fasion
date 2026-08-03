# Prompts to keep building this with Claude

Copy-paste these into a new chat (or Claude Code, pointed at this folder) as
you work through the roadmap. Do them roughly in order — each one assumes
the previous step exists.

---

### 1. Add authentication + database (so profiles persist)

```
I have a Next.js 14 app (app router) called FitCheck, structure attached.
Add user authentication and persistence:
- MongoDB via mongoose, connection helper in lib/db.js
- A User model: email, hashed password (bcryptjs), and an array of up to
  3 measurement profiles (name, height, chest, waist, hip, shoulder)
- API routes: POST /api/auth/signup, POST /api/auth/login (JWT in an
  httpOnly cookie), GET /api/profiles, POST /api/profiles, PUT
  /api/profiles/[id], DELETE /api/profiles/[id]
- Update lib/store.js (zustand) to sync with these routes instead of
  holding everything only in memory
- Keep the existing MeasurementForm/Avatar3D components working exactly
  as they do now — just wire real persistence underneath
```

### 2. Improve the fit-calculation logic

```
Here's my current fit calculation logic (paste lib/fitLogic.js).
Right now it uses a flat ±3cm tolerance around a fixed 6cm ease for
every garment. Improve it so:
- Ease targets vary by garment type (fitted shirt, regular shirt,
  loose/oversized, trousers, dress) — let the user pick a garment type
  in the fit-check form
- Return a confidence/severity level, not just tight/good/loose (e.g.
  "slightly tight" vs "very tight")
- Add unit tests for the calculation function
```

### 3. Wire up a real 3D body (after exporting from MakeHuman)

```
I've exported a rigged body mesh from MakeHuman to
public/models/base-body.glb. Here's my current Avatar3D.jsx (paste it).
Here are the actual bone names from my model (paste the list you got
from gltf-viewer.donmccurdy.com). Update BONE_NAME_MAP and the
RealAvatar component so scaling targets the correct bones, and switch
signup/page.js and fit-check/page.js to use useRealModel.
```

### 4. Upgrade to morph targets for more realistic body shapes

```
My avatar currently scales bones directly (paste current Avatar3D.jsx),
which stretches the mesh unrealistically at extreme measurements. I've
sculpted morph targets in Blender for waist (narrow/wide), chest
(narrow/wide), and hip (narrow/wide), exported in the same .glb. Update
the component to blend morphTargetInfluences based on measurement
ratios instead of scaling bones directly.
```

### 5. Garment input from a size chart, not just manual numbers

```
Right now users manually type garment chest/waist/hip measurements
(paste fit-check/page.js). Add a "paste size chart" mode: user pastes
a brand's size chart text (e.g. copied from a Jumia/Shein listing) or
picks a standard S/M/L/XL preset, and the app maps it to estimated flat
measurements per size, defaulting to standard Nigerian/UK size charts
where exact garment measurements aren't given.
```

### 6. Polish pass — motion and interaction

```
Here's my current signup and fit-check pages (paste both). Using
Framer Motion, add: (1) a smooth entrance animation when the fit
verdict cards appear, (2) a subtle "settling" animation on the avatar
when fit color changes, (3) animated transitions between pages. Keep
animations short (150-300ms) and respect prefers-reduced-motion, which
is already set up in globals.css.
```

---

## If you want to deploy it to show people

```
Help me deploy this Next.js app to Vercel. Walk me through connecting
the GitHub repo, setting environment variables for MongoDB connection
string and JWT secret, and any config I need for next.config.js given
this uses @react-three/fiber and loads .glb files from /public.
```
