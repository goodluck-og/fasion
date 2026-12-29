# FitCheck 3D showroom: design

Preview: https://www.figma.com/design/QWDSSWEzXhnWgDZ0FhDJLY

## Why
Turn FitCheck into a full-screen interactive 3D site people want to try, while it
still tells them whether a garment will fit.

## Decided by you
- Dark showroom look.
- The avatar wears real 3D clothes.
- Fix the security problems too.
- Design add-ons only where needed.

## Screens
1. **Showroom (home).** Avatar on a glossy floor inside a light ring, one large word
   behind it, arrows and garment names to change outfit (lighting and word change
   with it), a "next look" card that lets the following outfit peek in, drag to turn.
   Scrolling moves the camera through shape, save, check.
2. **Measurements.** Same stage, sliders on a glass panel, camera moves to the body
   part being changed.
3. **Fit check.** The avatar wears the garment. Chest, waist and hip areas are
   coloured tight, good or loose, and the same verdict is written in the panel
   (never colour alone).
4. **Phone.** Same stage, controls in a bottom sheet, cheaper lighting and shadows.

## Approaches
| Option | Trade-off |
|---|---|
| **Live 3D (chosen).** Keep Next.js and React Three Fiber; new Blender models with shape keys | Real turning and live sliders. Lighting is close to the preview, not identical |
| Pre-rendered Blender video turned by scroll | Looks exactly like the renders, but sliders cannot reshape the body |
| 3D only on the home page | Least work, but the fit check stays as it is |

## Models (Blender, headless Python)
- One male and one female body in the same relaxed A-pose, with shape keys for
  chest, waist, hip, shoulder and bust. Height is a uniform scale.
- Shirt, trousers, dress and jacket with matching shape keys, so clothes follow the
  body. Real hems, collars and cuffs: the preview garments are rough stand-ins.
- Compressed GLB, target under 2 MB per model.
- The old four models and the "Classic/Athletic" picker are replaced. Saved profiles
  keep working; their model choice is ignored.

## Unchanged
Accounts, saved profiles (up to 3), database shape, and the fit calculation.

## Security
- Update Next.js, Mongoose and other packages until `npm audit` has no high or
  critical findings.
- Rate limit login and signup.
- Security headers, input validation on every API route, safe cookie settings.
- Refuse to start in production without a real `JWT_SECRET`.
- Check that one user cannot read or change another's profiles.
- Rotating the MongoDB password and setting production secrets stay with you.

## Quality bar
- Reduced-motion setting respected; all controls usable by keyboard.
- A plain fallback when 3D cannot load.
- Existing tests pass; new tests for the security rules and the area colouring.
- Checked in a browser at desktop and phone size.

## Not doing
Cloth physics, photo-real fabric, reading garment sizes from shop links, payments.

## Publishing
Work happens in `website/fashion`. Nothing is deployed or pushed without your yes.
