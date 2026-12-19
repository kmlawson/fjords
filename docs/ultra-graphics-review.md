# Fjords desktop graphics review

**Start with visibility, the direction of the light and the scale of the surface detail.** In the two forest captures a single branch can obscure most of the subject. In the summit captures the stone has fine grain, yet the light does little to separate a person from the ground or one ledge from the next. Extra pixels alone have little leverage over either problem.

This review covers the **Ultra High walking view** at Preikestolen and Kjerag. The baseline is the local `sources/ultra/test3.log` run and its associated captures, before subsequent edits. The numbered items address that baseline. During the review, the working tree gained a near-leaf fade, metre conversions, sun-aware cloud projection and hiker shadows. Items 1, 2, 3 and 5 also serve as checks for those changes. Costs and thresholds are estimates for testing. The survey heights, route, collision model, measurements, overview and lighter quality settings should remain intact.

## What changed during the review

The follow-up build includes near-camera foliage thinning, corrected metre conversions, sun-driven cloud projection, projected hiker shadows and simpler hiker bodies beyond 50 m. Recommendations 1, 2, 3 and 5 now have initial implementations to evaluate. The wider work on consistent sunlight across all materials remains open.

The follow-up Chrome checks used a 900 × 580 viewport with software WebGL available. These are rendering counters from individual frames, not GPU timings. Crowd poses can vary between runs.

| View | Draw calls | Triangles submitted |
| --- | ---: | ---: |
| Preikestolen visitors | 143 | 2,194,010 |
| Down the fjord | 136 | 1,718,648 |
| Troll | 97 | 5,093,514 |
| Forest | 79 | 3,809,284 |
| Kjerag sheep | 113 | 3,772,575 |
| Kjerag overlook | 200 | 3,294,947 |
| Emergency shelter | 72 | 2,500,734 |

Repeated High → Ultra → Medium → Ultra → High switches returned to the same geometry and texture counts on both routes. The troll and forest views deserve the first desktop GPU measurements because their geometry counts remain high.

## What Afterlight does

The [public Afterlight page](https://afterlight-piscine-des-ormes.openai.chatgpt.site/?utm_source=substack&utm_medium=email) presents an abandoned pool at golden hour. Its HTML selects Native quality and Temporal Advanced anti-aliasing, exposes separate controls for exposure, sharpness, light shafts, bounced light and reflections, and describes a 2.5-megapixel limit on Smooth. Those are markup defaults. An active session can use other settings.

The [public renderer module for the inspected build](https://afterlight-piscine-des-ormes.openai.chatgpt.site/r/4bd35df7c9cd9b77ce8c/assets/index-D7B1Zu8Q.js) gives more specific evidence than the controls. These findings come from reading the delivered code. They establish capabilities, with no claim that every effect runs in every room, browser or preset.

| Evidence in the renderer | What it likely contributes visually |
| --- | --- |
| Material definitions pair color and normal textures with roughness. Separate weathering, trace and microdetail maps appear in the shaders. | Glaze, concrete and worn paint can read as distinct materials in the same light. |
| Directional irradiance data separates a sky contribution from indirect light. Local screen-space occlusion also estimates nearby reflected color. | Broad, colored fill keeps interiors readable while small gaps and contacts retain depth. |
| The pool lighting shader samples blocker depth and glazing transmission. The desktop Native atmosphere path uses half-resolution data and gathers it by depth. | Sunbeams follow window openings and stay behind foreground objects. |
| Reflected camera matrices, bounded viewports, reuse tests, refraction and separate treatment of wet surfaces appear in the water paths. | Highlights and reflected architecture respond to the viewer and the shape of the surface. |
| A WebGPU path resolves prior frames using camera transforms, jitter correction, optional actor motion and limits on accumulated history. Exposure, bloom, a filmic highlight curve and motion-sensitive sharpening follow. | Subpixel edges can settle over time while bright water and windows keep gradation. |

**Interpretation for Fjords.** The transferable idea is to spend work at the scale where a cue is visible. A window can shape a shaft of light in a pool. A ridge can shape a whole sunlit valley here. A baked outdoor visibility field and a few well-placed ground shadows suit this WebGL walk. A full indoor reflection and temporal rendering pipeline would need a separate performance case.

## What Fjords already spends

`map.js` creates an antialiased Three.js WebGL renderer. The walk draws directly to the canvas, with a loop capped near 60 updates per second. `walk/quality.js` requests a 2.25–3× Ultra pixel ratio with a 28 MP ceiling and a texture dimension limit. At 1920 × 1080 CSS pixels on a 1× display that requests **4320 × 2430**, or 10.50 MP per frame. At 2560 × 1440 on a 2× display the ceiling limits the 33.18 MP request to about 28 MP. Actual multisampling and GPU time were not captured.

`walk/materials.js` upgrades four shared diffuse scans and an optional rock normal map. The five Ultra files total about 8.7 MiB on disk. Five 2048² RGBA8 textures with full mip chains would use about **107 MiB** of GPU storage before other assets, decoded images or framebuffers. The estimate assumes uncompressed uploads. The logged texture count alone cannot establish memory usage.

| Preikestolen camera | Draw calls | Submitted triangles | Textures | Visible issue in the baseline capture |
| --- | ---: | ---: | ---: | --- |
| People | 140 | 2,184,238 | 27 | Small contact patches beneath hikers, little directional shadow |
| Fjord | 133 | 1,708,876 | 27 | Busy foreground stone, soft distant ridges and uniformly blue water |
| Troll | 98 | 5,888,598 | 30 | A blurred branch obscures much of the encounter |
| Forest | 78 | 3,859,528 | 30 | A broad leaf card crosses the sightline at eye height |

The local `sources/ultra/qa.cjs` harness used a 900 × 580 CSS viewport with SwiftShader permitted. These are per-frame Three.js counters. The separate mesh lists come from traversing visible objects and can include off-camera geometry. Neither source measures FPS, GPU time or actual fragment work. The separate Kjerag run in `kj2.log` covers sheep, the boulder and the shelter. The logs and captures are local QA artifacts excluded from version control.

## Forty recommendations

The first eight make the largest visible problems easier to fix or free resources for the rest. **Saving** means a likely reduction in work. **Small** means an existing pass, bounded geometry or an infrequent update. **Trial** marks changes with meaningful memory, compatibility or frame-time risk. These labels describe expected runtime impact, independent of engineering effort.

### First pass

1. **Clear the sightline inside tree crowns.** In `walk/w7.js`, thin only foliage within roughly 0.85–2.35 m of the camera. Keep trunks, stems and branches solid. Check the transition while walking backward through the forest and turning toward the troll. **Small**, using the existing cutout shader.

2. **Use metres consistently for close detail.** In `walk/journey.js` the walk group scales local metres by 0.001. Convert the length of Three.js view-space positions to metres before applying leaf, trail and stair thresholds in `walk/visual/{botany,trail,steps}.js`. Verify each fade with a false-color distance ramp. **Small**, one scalar multiply per affected path.

3. **Make one sun drive the whole view.** Pass the weather sun vector explicitly into `walk/visual/light.js`, sky and foliage. A single string replacement can leave a second fixed direction in forward scattering. Derive cloud offsets from the same vector and clamp near the horizon. Compare morning and evening on the same ledge. **Small**, uniform arithmetic.

4. **Separate terrain color from baked directional light.** The hike maps built by `process/hikes.py` contain directional shading. For Ultra, retain their broad relief and concavity while removing the fixed light bias. Apply current sun incidence in the custom `MeshBasicMaterial` terrain shader. Confirm that a cliff can change from dark to lit as time advances. **Small**, mostly offline work.

5. **Give hikers a cast shadow.** Extend `walk/visual/contacts.js` with a few soft, elongated torso and leg stamps projected opposite the sun onto the local slope. Retain the sharp sole contacts, shorten seated shadows and cap their length at dusk. Fade casts under cloud cover. **Small**, reuse the existing instanced batch.

6. **Stop rendering distant hikers at close-up density.** Route entire 30-part poses in `walk/w10.js` to a cheaper sphere batch according to projected height, extending the approach in `walk/encounters.js`. Keep slot order for clothing and contacts. For scale, 480 spheres at 32 × 24 submit 706,560 triangles. At 12 × 9 they would submit 92,160 if all qualified. **Saving**, proportional to the distance mix.

7. **Cull plant clusters before drawing them.** The 99 m tree scatter in `walk/w7.js` can put a whole species in one large bounding sphere. Cache 12–20 m cells, reject cells outside an expanded view, then compact survivors into the existing species batches. Include wind sway in the bounds and retain off-camera shadow casters. **Saving**, with a bounded CPU visibility test.

8. **Measure the return on supersampling.** In `walk/quality.js`, compare the current Ultra ratio with near-native motion rendering and a higher settled ratio. Keep texture and model quality fixed. Change resolution only after sustained pressure or rest, with hysteresis and a fixed-resolution override. **Trial**, potentially the largest fill-rate saving. Watch for resize hitches and visible pumping.

### Terrain and materials

9. **Keep a continuous surface across 1 m and 2 m tiles.** In `hike.js`, derive edge normals from a shared height halo and stitch odd boundary samples to the neighboring coarse edge. Inspect grazing light at every 200 m boundary. **Small**, restricted to tile creation and neighbor changes.

10. **Spend fine geometry on silhouettes.** Supplement the 280 m Ultra refinement radius in `walk/journey.js` with projected height error from the measured 1 m samples. Prioritize visible crest lines and steep edges. Hold a small safety ring behind the camera for turns. **Saving**, fewer unnecessary flat tiles at full density.

11. **Keep distant cliffs readable.** In `walk/w12.js` and `landscape.js`, bring the regional slope detail and long vertical fractures through the patch transition. Fade fine noise first and retain broad rock planes across the valley. Match the two sides of the seam in the fjord capture. **Small**, reuse slope and exposure data.

12. **Prevent the rock scan from flattening the geology.** In `walk/materials.js`, separate the scan’s local contrast from its broad brightness offline. Modulate the existing bedding and joints with that detail instead of mixing up to 81% toward one scan. Compare a cliff face and a horizontal slab side by side. **Small**, no extra sampler.

13. **Make the normal map affect the actual lighting response.** In `scan()`, transform each projected normal into the same frame, including mirrored axes. Blend around the geometric normal and use the result for sun and wet highlights. Test a rotating light across all six face directions. **Small**, reuse the three close normal reads.

14. **Spend triplanar samples where the planes meet.** Use a dominant-axis path for flat or nearly vertical stone in `walk/materials.js`. Keep the blended path near turns and use explicit UV gradients computed before divergent branches. Compare seams during slow pans. **Saving** if coherent regions outweigh branching cost.

15. **Filter mineral sparkle at the pixel footprint.** In `walk/visual/stone.js`, widen quartz edges with screen derivatives and fade their contrast before they become subpixel. Skip the fine field reads entirely beyond the last useful footprint with a gradient-safe path. **Saving**, especially when looking out from the summit.

16. **Put wear where people walk.** Share the `walk/w11.js` path wear weights with `walk/visual/trail.js` and `steps.js`. Smooth the tread center, leave rough contact edges, and collect dark grit in seams. Inspect a switchback in side light. **Small**, existing vertex channels and grit map.

17. **Make rain follow the terrain.** Bake a drainage and hollow mask from the height grid into spare packed data. Use it in `walk/weather.js` for dark vertical streaks, shallow reflective depressions and relatively dry raised stone. Keep it visual only. **Small**, one shared mask lookup or a reused channel.

18. **Give the shelter a weather history.** In `walk/shelter.js`, encode eave occlusion, runoff below joints and a splash band at ground height into the block attributes. Preserve the sign atlas and vary the darkening across stones. **Small**, one-time instance data.

### Light, atmosphere and water

19. **Let mountains block direct sunlight.** Adapt the horizon sweep in `sunlight.js` to a coarse regional grid, with finer local data near each walk. Compute a visibility mask off the main thread on meaningful solar-angle changes. Blend updates and check valley sunrise. **Trial**, cached work with no per-frame terrain ray march.

20. **Add colored fill in sheltered places.** Bake sky openness and a broad ground tint from nearby slopes and vegetation. Feed the same low-frequency field into terrain and sampled actor colors. Keep open rock cooler and use subdued green bounce under trees. **Small**, vertex or instance sampling when positions change.

21. **Move canopy shadows with time.** In `walk/floor.js`, keep the two cached crown slices. Replace fixed diagonal offsets with bounded sun projections by slice height. Include quantized solar angle and cloud cover in the stamp cache key so stationary time changes redraw shadows. **Small**, infrequent canvas updates.

22. **Carry shadows across the trail.** Sample the grove field on the `walk/w11.js` path, steps and nearby timber in the same local coordinates as the floor. Avoid a bright ribbon cutting through a shadowed grove and apply attenuation only once per surface. **Small**, one local texture read where needed.

23. **Bake the soft contact surround into the stamp.** The Ultra path in `walk/visual/occlusion.js` gathers a center and four neighbors. Precompute the wider halo into the stamp or a second channel during the 512² map refresh. Check overlapping rocks and posts before removing the extra taps. **Saving**, trades fragment work for infrequent updates.

24. **Make cloud gaps agree with ground light.** Share a low-resolution coverage field and wind phase between `walk/visual/sky.js` and `light.js`. Project it onto terrain and suppress artificial moving shade under clear skies. Verify reduced-motion mode freezes both. **Small** if this replaces current noise samples.

25. **Separate successive ridges with height haze.** Use the same distance and altitude falloff for the patch and regional backdrop in `walk/weather.js`. Let mist gather low in the fjord while high ridges retain contrast. Match the final color to the sky horizon. **Small**, analytic fog in existing passes.

26. **Shape light shafts around the terrain.** Extend the midpoint sample in `walk/visual/light.js` with the cached ridge visibility from item 19. Evaluate only in humid, forward-lit views. Stop the effect at the shaded ridge and compare it at noon and sunset. **Small**, a bounded sample count.

27. **Make water reflect the sky at grazing angles.** In the walk variant of `landscape.js`, use view angle and the existing wave field to blend a sky gradient over the mapped water color. Keep the same horizon tint on both sides of the patch boundary. **Small**, no second scene render.

28. **Align the glitter path with the sun.** Use the reflected view direction, a broad roughness lobe and the wind field to place broken glints on the fjord. Filter small glints by pixel footprint and remove them under dense cloud or terrain shadow. **Small**, replaces some fixed bright streaks.

29. **Anchor distant banks in the water.** Bake a coarse bank-height and distance field from the shoreline and terrain. Stretch a dark, ripple-distorted reflection below steep faces and shorten it at low shores. Keep this illustrative shading independent of bathymetry. **Trial**, limited to visible water with a fallback gradient.

### Vegetation, people and wildlife

30. **Increase real leaf resolution.** Rebuild the two 256² seeded branch canvases in `walk/w7.js` at 512² or 1024² for Ultra. Render finer needle and vein shapes, pad cutout colors and preserve the white wood corner. **Small** at 512², about 2 MiB extra for the pair with RGBA8 mips.

31. **Preserve foliage coverage at distance.** Generate alpha-coverage-preserving mip levels for the existing 0.44 cutoff. Where the actual render target is multisampled, compare alpha-to-coverage against hard clipping. Check for thinning crowns and shimmer against the sky. **Trial**, dependent on sample count and driver behavior.

32. **Reserve fully modeled branches for large crowns.** In `walk/w7.js`, blend the current 42 m tree and 9 m scrub thresholds with projected size. Use stable per-plant thresholds and a hysteresis band so neighboring trees change detail at different moments. **Saving**, especially for short ridge pines.

33. **Make ground cover respond to the same light as the trees.** Modulate the unlit `walk/understory.js` vertex colors by cached canopy exposure and the weather tint. Preserve the existing darker roots and warm tips. Check that ferns no longer glow at night. **Small**, shared uniforms and per-instance data.

34. **Spend creature geometry on visible contours.** In `walk/encounters.js`, reserve the 72 × 52 sculpt for large head and torso silhouettes. Route smaller forms to the existing lighter mesh. The logged 50 close spheres alone account for 367,200 triangles before culling. **Saving**, preserve the face and hands during close encounters.

35. **Break up the round outlines of clothing.** In `walk/visual/hiker.js`, use the existing body slots to taper cuffs, flatten pack backs and shape boot soles in local space. Adjust normals consistently and keep the ankle contact point fixed. **Small**, no added body parts or draw calls.

36. **Give wool a continuous surface.** In `walk/w6.js`, reduce the contrast between overlapping locks and the body. Add a soft grazing-light rim and clustered vertex tint. Keep individual curls on the silhouette of nearby sheep. **Saving** if fewer interior locks are submitted.

### Image quality and delivery

37. **Protect bright detail with a shared highlight curve.** Apply a gentle shoulder in linear light before output conversion in Ultra terrain, sky and lit objects. Use the weather state for a bounded exposure adjustment. Check cloud edges, snow and dark jackets together. **Small** if integrated into existing shaders with a single output conversion.

38. **Resolve extra detail for a still image on demand.** For a photo capture, freeze the clock, actors, waves and wind. Average four to eight jittered views in a temporary linear target, then apply the display curve once. Restore the camera and release targets immediately. **Trial**, capture-only cost with no history ghosting during play.

39. **Keep the scan upgrade within a memory budget.** Compare mipmapped KTX2 assets with the WebP path in `walk/materials.js`. Test normals separately for compression artifacts and retain the current fallback. Stage uploads to avoid a burst when all five decodes complete. **Trial**, weigh decoder startup and image fidelity against GPU memory savings.

40. **Make each improvement pass a paired camera test.** Extend the local QA harness to save lossless matched frames and frame-time distributions at fixed drawing-buffer sizes. Include an unobstructed troll, a moving forest pan, wet ground and low sun. Log shader errors, sampler counts and tier changes. **Small**, test-only instrumentation.

## How to judge the result

The baseline uses Preikestolen at 2026-07-19 12:01 UTC with clear weather. The local camera positions below are in metres. Yaw and pitch are in radians.

| Camera | X | Z | Yaw | Pitch |
| --- | ---: | ---: | ---: | ---: |
| People | 3144 | 1065 | 0.05 | −0.23 |
| Fjord | 3148 | 1059 | 2.80 | −0.35 |
| Troll | 1233 | 699 | 0 | 0.17 |
| Forest | 600 | 500 | −1.00 | −0.25 |

A useful comparison holds camera, scene time, weather, browser and device constant. First compare equal render sizes to isolate improvements in lighting and materials. Then compare the proposed motion and still settings at the same display size. A clear sky, overcast rain, low sun and night expose different mistakes.

A suggested desktop acceptance target is a 60 Hz walk where the baseline already sustains it, with no material regression in slower scenes. A 60 Hz frame has 16.7 ms. Record median and 95th-percentile frame intervals after warm-up on both integrated and discrete graphics. Where available, record asynchronous GPU timer queries and discard disjoint samples. Include a cold entry, a turn through dense foliage, a 200 m tile transition and repeated High → Ultra → Medium → Ultra switches.

A successful first pass makes the troll visible through nearby branches, keeps hikers grounded, changes the lit side of a cliff with the sun, and preserves needles and mineral detail without shimmer. The strongest evidence is a matched moving sequence and its timing on the same machine.
