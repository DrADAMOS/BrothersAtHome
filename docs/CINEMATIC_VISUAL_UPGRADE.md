# Cinematic Bedroom Visual Pass

## Direction
Stylized cinematic realism: believable materials, soft natural light, grounded proportions and expressive characters. Preserve the approachable family-game identity and the existing red/blue player color coding.

## Scope and non-regression rules
- First visual benchmark: the bedroom level only.
- Keep gameplay systems, level identifiers, item and spill positions, colliders, navigation, pickups, drop-off zones, controls, save data, wardrobe options, room customization and localization behavior unchanged.
- Keep the current bedroom layout and its gameplay clearances unless a change is proven safe against the level collider and reachability tests.
- No new runtime asset dependency in the first pass; use procedural geometry/materials and existing Three.js facilities.
- Do not merge this work into the milestone branch until visual and gameplay checks pass.

## Visual priority correction

The first pass over-emphasized micro-detail. Those details are explicitly deferred until the large, camera-visible forms are convincing. Work in this order:

1. Character silhouettes and recognizable faces: redesign Yasser and Zain as a coherent pair with distinct age/proportion cues; retain red/blue identity and every gameplay rig attachment.
2. Mishmish's overall feline anatomy: believable torso, head, legs and tail before whiskers, toe pads or coat micro-detail.
3. Bedroom-wide composition: wall, window, bed, desk, storage, lighting and material contrast must read as a transformed room at normal gameplay camera distance.
4. Camera and motion readability, followed by remaining rooms.
5. Only after the above: stitching, tiny trim, small decorative accents and other close-up details.

A change is not a priority merely because it is easy to implement. It must create a clearly visible improvement from the normal gameplay camera.

## Implementation sequence

### 0. Baseline and instrumentation
- Record current bedroom screenshot, renderer settings, draw calls, triangle count and frame-time on a representative desktop and a mid-range device.
- Identify the active branch and confirm the bedroom model used by the running build.
- Run lint, tests and production build before visual changes.

### 1. Bedroom environment
- Introduce a small shared material palette for warm oak, painted plaster, brushed brass, cotton, linen, glass and ceramic.
- Upgrade wood with restrained albedo variation, directional grain, bump/roughness response and bevel highlights.
- Replace flat bedding blocks with layered mattress, duvet, folded blanket, pillow volumes, piping and subtle seam geometry.
- Give curtains visible folds and believable fabric response; improve window glass and daylight without expensive real-time transmission.
- Add restrained contact details: skirting, door/window trim, drawer gaps, handles, lamp shade and plant leaf variation.
- Preserve furniture footprints and collider alignment.

### 2. Cinematic lighting and camera
- Use a warm key light from the bedroom window, a soft ambient/fill contribution and subtle bounce impression.
- Tune ACES/AgX-compatible tone mapping, exposure and output color space consistently.
- Enable soft shadow filtering only where supported; cap shadow map size and use a quality tier for weaker GPUs.
- Add very restrained bloom only for emissive highlights; avoid washing out the room.
- Preserve camera framing and HUD legibility; use gentle camera easing rather than intrusive depth-of-field blur.

### 3. Character redesign
- Replace the toy-like primitive silhouette with a more natural stylized-human proportion system: head, neck, shoulders, torso, arms, hands, legs and shoes.
- Create distinct silhouettes for Zain and Yasser while preserving blue/red identity, relative age/height and existing rig attachment points.
- Improve skin, hair and cloth materials; add facial features with readable expressions at gameplay camera distance.
- Keep the existing BrotherRig contract, animation pivots, carry mount, active ring, guide arrow, wardrobe hooks and owner identity stable.
- If external GLB assets are later introduced, load them asynchronously with a procedural fallback and explicit license/source records.

### 4. Animation and interaction
- Retain existing movement and interaction state machines.
- Improve gait timing, foot planting, torso counter-swing, arm swing and pickup/drop poses without changing movement speed or interaction reach.
- Validate carried-item attachment, high-five, cleaning and AI navigation after rig changes.

### 5. Performance and acceptance
- Reuse geometries and materials; avoid per-frame allocations and unnecessary transparent layers.
- Track draw calls, triangles, texture memory and frame time before/after.
- Acceptance: bedroom screenshot visibly improved; no clipping or collider regression; all existing tests, lint and build pass; controls, scoring, pickups, drop-offs, customization and AI navigation remain functional.
- Test at desktop quality and a reduced quality tier.

## First implementation slice
Start with the bedroom material and detail pass. Keep character redesign as a separate follow-up commit so visual changes can be reviewed and reverted independently.


## GLB asset integration contract

The runtime loader lives in `src/game/models/animatedCharacterAsset.ts`. It loads GLB/GLTF asynchronously, normalizes a model to a requested world height, aligns its feet to the floor, enables mesh shadows, exposes named animation actions with cross-fades, and clamps animation delta updates.

### Asset acceptance before replacing procedural rigs
- Human models must be genuinely rigged (skinned mesh + skeleton), have a neutral/rest pose, and include at least Idle and Walk clips. Prefer Run, Carry, Wave and interaction clips.
- Cat models must have a four-legged skeleton with independently deforming legs, spine, neck/head and tail; include Idle, Walk and Sit at minimum.
- Inspect bone names, forward axis, scale, root motion and animation bounds in a standalone Three.js preview before connecting to the engine.
- Do not hide the existing procedural rig until a candidate passes the movement, pickup/drop, wardrobe, collision-clearance and camera-distance checks.
- Keep imported model assets local under `public/assets/characters/`; do not hotlink third-party URLs at runtime.
- Record the source URL, creator, license and any required attribution in `public/assets/characters/ATTRIBUTION.md`.

### Current asset limitation
The currently identified free realistic boy and tabby GLBs are static meshes without skeletons or animation clips. They are useful visual references, but are not acceptable runtime replacements. A rigged adult human or voxel cat is not an acceptable final substitute for the child characters or the naturalistic pet direction.

## December 23 implementation update

- Added a more expressive cat face: layered eye highlights, olive irises, soft muzzle pads, a small mouth and fine whiskers. Existing cat rig pivots and movement state remain unchanged.
- Added a stitched accent border and corner medallions to the bedroom rug. All new details sit on the existing rug surface and do not alter level geometry or colliders.
- Reworked A* search bookkeeping to use bounded typed arrays for costs, parents and closed nodes instead of allocating Maps and Sets on every route search. The binary min-heap and collision-aware path smoothing are retained.
- Explicitly dispose of the PMREM-generated scene environment texture when the game engine is torn down to reduce GPU resource retention across restarts.
- Added a compact brass-and-opal bedroom pendant with a warm practical point light, positioned above the room centre and kept clear of all gameplay footprints and colliders.

The imported GLB loader remains an isolated capability; no unverified third-party character asset is bundled or substituted into the live game. The existing procedural rigs and all gameplay hooks remain authoritative until a properly rigged, licensed asset passes the acceptance checks above.

- Upgraded the brothers' cloth, skin and footwear to physically based materials with restrained fabric sheen, soft skin response and controlled shoe clearcoat; refined sleeve seam detail and rounded eyebrow geometry without changing rig pivots or wardrobe contracts.
- Refined Mishmish's coat response, warm tabby palette, paw silhouette and tail markings. New tail rings are children of the existing animated tail pivot, so the current idle animation remains intact.

## December 24 lighting refinement

- Added a bedroom-specific daylight profile with the key light aligned to the rear window, warmer material response, restrained cool fill and stronger warm ceiling bounce.
- Added a separate sunset balance for the bedroom so the room keeps readable fabric and skin tones without the global orange wash overwhelming the scene.
- Other levels retain their existing lighting profiles; no gameplay geometry, colliders, camera framing or interaction systems were changed.

## December 24 bedding detail pass

- Added a restrained stitched-channel pattern across both bunk quilts using one shared line-segment draw call, keeping the existing blanket geometry, colors, bed footprint and collision layout intact.
- Added a bedroom regression test for the presence and finite coordinates of the stitching layer; existing physical-cloth and furniture-boundary tests remain in place.
- Extended room teardown to dispose line-based scene objects as well as meshes and points, so the new quilt stitching geometry and material are released with the room.


## December 24 visual-form pass

- Replaced the brothers' straight cylindrical upper-leg and sleeve silhouettes with rounded capsule forms while preserving their existing pivots and animation contracts.
- Adjusted head, ear and facial feature proportions for stronger readability at gameplay distance; player identity colors, wardrobe mounts, carry mounts and controls remain unchanged.
- Strengthened Mishmish's torso, haunch, head and tail proportions to improve the overall feline silhouette. Fine facial and coat details remain secondary.
- The previous line-detail cleanup and the new brother silhouette commit passed CI. The Mishmish silhouette update is queued for CI validation.


## December 24 environment form pass

- Replaced the six rigid cylindrical window-curtain placeholders with two continuous pleated cloth panels. Their cross-section has alternating fabric ridges and soft valleys, with a restrained lower-edge drift and small brass eyelets.
- The panels remain within the existing curtain footprint around the rear bedroom window; window position, room bounds, furniture footprints and gameplay colliders are unchanged.
- The visual target is now being judged by large forms at the normal gameplay camera distance, not by close-up micro-detail alone.
