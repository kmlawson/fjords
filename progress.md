# Lysefjord development log

## 19 December 2026

The last published baseline is commit `189014f`. The following work is local. Open **Full hike → Walk trail** on [Preikestolen](http://localhost:8078/?view=preikestolen&hike=1) or [Kjerag](http://localhost:8078/?view=kjerag&hike=1). Refresh an already open tab to pick up changed JavaScript.

### What the 20-agent visual pass changed

The one-hour pass ran from 07:22 to 08:22 UTC. One coordinator and 19 collaborators worked on the existing geometry and procedural materials. Several assignments were testing and performance work. Most visual effects are subtle and depend on distance, lighting or movement. The pass left the underlying 1 m terrain, tree distribution and overall silhouettes largely unchanged.

| Roles | Visible changes or test results | Where to look |
|---|---|---|
| 2–4 | Soft ground shadows under hikers and livestock, fine granite relief, wind in leaf and branch tips | [Contacts](walk/visual/contacts.js), [stone](walk/visual/stone.js), [wind](walk/visual/wind.js) |
| 5–7 | Broader clouds, contact shading beneath objects, more variation in turf | [Sky](walk/visual/sky.js), [occlusion](walk/visual/occlusion.js), [turf](walk/visual/turf.js) |
| 8–10 | Damp trail margins, softer distant slopes, weathered rock and lichen | [Trail](walk/visual/trail.js), [light](walk/visual/light.js), [lichen](walk/visual/lichen.js) |
| 11–13 | Checked mobile layout and repeated entry, added shading to hiker gear and brighter exposed foliage | [Hikers](walk/visual/hiker.js), [botany](walk/visual/botany.js) |
| 14–16 | Ground contact at posts, weathered planks and worn step edges | [Hardware](walk/visual/supports.js), [wood](walk/visual/wood.js), [steps](walk/visual/steps.js) |
| 17–20 and coordinator | Reduced stretching on steep faces, inspected contact shading, tested both summit approaches and compared performance | [Integration](walk/visual/index.js) |

The team completed both walks at 5× and six entry/exit cycles. It fixed a shader cache issue on repeat entry. Its 4,320-frame comparison averaged about 60 fps both ways on a desktop GPU with a phone-sized viewport. That result predates the heavier textures and vegetation below. Physical phone performance is unknown. The test script also worked around slider focus by blurring the slider, which left a real keyboard issue in the app.

### Later changes after local review

These comparisons show the local build **with** the one-hour pass already active on the left and the subsequent texture, lighting and vegetation changes on the right. The camera positions match. Lighting differs. These are not measurements of the one-hour pass alone.

| Scene | Before | After |
|---|---|---|
| Preikestolen stairs, 2.00 km | ![Earlier steps](progress/steps-before.jpg) | ![New steps](progress/steps-after.jpg) |
| Kjerag valley, 1.06 km | ![Earlier valley](progress/valley-before.jpg) | ![New valley](progress/valley-after.jpg) |

- Added four 1K [Poly Haven CC0](https://polyhaven.com/license) surface scans, loaded only when walking. [Rock](https://polyhaven.com/a/rock_face_03), [lichen](https://polyhaven.com/a/mossy_rock), [leaves](https://polyhaven.com/a/leafy_grass) and [soil](https://polyhaven.com/a/forest_ground_04) provide material detail. These are illustrative surfaces. The location and relief still come from the terrain model.
- Increased trees and shrubs in wooded stretches and ground cover in both valleys. Kept exposed summits mostly bare.
- Added free exploration, a return to the nearest trail point, Q/E turning, mouse look and nearby camera icons. Reproduced the speed control retaining focus. Chrome moved 0 m before and 13 m after the fix in the same 0.9-second test at 10×.
- Added time and weather choices in both walks. [Monthly weights](walk/climate.js) use 40,183 daytime hours per area from [ERA5 via Open-Meteo](https://open-meteo.com/en/docs/historical-weather-api) (2015–2024, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). [Classification](process/walk_weather.py) estimates fog from low cloud and humidity. Whiteout is a manual effect. This simulation does not provide current conditions.
- The parallel five-hour project added the trailhead scenes, emergency shelter, marsh and bridge changes and sourced stop descriptions. Its follow-up history project reported 87 expanded place profiles and checked all 89 in English and Norwegian at desktop and phone widths.

### Weather and trail encounters

The giant white rectangles were overlapping point sprites. The scene uses kilometres while the walker works in metres. [Precipitation](walk/precipitation.js) now caps particle sizes in pixels, fades drops near the eye and masks out the corners of each sprite. Wind and viewing direction determine the streak angle. Wet terrain, splash rings and snowflakes are separate effects. References include [fxguide's environment breakdown](https://www.fxguide.com/fxfeatured/game-environments-partb/) and [SIGGRAPH's real-time rain presentation](https://www.realtimerendering.com/advances/s2006/Chapter3-Artist-Directable_Real-Time_Rain_Rendering_in_City_Environments.pdf).

| Rain at the trailhead | Whiteout at the cliff |
|---|---|
| ![Rain](progress/rain.jpg) | ![Whiteout](progress/whiteout.jpg) |

- Both walks have [visitors](walk/encounters.js) stopping for lunch, emptying a shoe, taking selfies or photographing the view. A solo runner and children run uphill. Terrain checks can skip a stop on steep ground. Look near Tjødnane on Preikestolen for three tent shapes and campers. These scenes are illustrative.
- A [folklore encounter](walk/troll.js) patrols two off-trail areas per hike. Approaching within about four metres in Free roam triggers a grab and a return option. Chrome tests moved the player beside the troll on each hike and confirmed that the return button restored trail mode.
- Chrome checks covered rain, snow, fog, clear weather and whiteout, keyboard movement after a speed change, turning in place, mouse capture and opening a nearby photo. The geotagged photo set currently covers Preikestolen. No matched Kjerag photographs were found.

### Sunset, rain levels and steep terrain

| Kjerag, 21 June 2036 at 21:48 Oslo time | Preikestolen, uphill in free roam |
|---|---|
| ![Solar disc above the ridge](progress/sunset.jpg) | ![Climbing hands](progress/climb.jpg) |

- Hold Shift for 3× the selected walking speed. Chrome covered about 3.3 metres in 0.75 seconds on both trails at 1× with Shift held.
- The sky now renders a separate half-degree solar disc, amber glow, violet upper sky and cloud accents. A ridge can hide the sun before astronomical sunset. Checked SunCalc against pvlib SPA every six hours from 19 December 2026 through 19 December 2036 at the two scene coordinates. Across 29,226 samples the mean angular separation was 0.151° and the maximum was 0.255°. This compares geometric positions, excluding refraction and terrain. Oslo civil time depends on the browser's time zone rules.
- Reclassified rainy hours in the historical mix as light (below 1 mm/h), medium (1 to under 4 mm/h) or heavy (4 mm/h and up). These are simulation thresholds. Drop counts, splash counts, surface wetness and fog vary together.
- In free roam the walker now checks the terrain at intervals of at most 35 cm. Steep uphill movement slows and animates the arms, with occasional slips. A sharp drop triggers a fall, blackout and recovery at the last position before the edge. Verified the uphill and fall sequences on both terrain grids in Chrome. Handholds are animated approximations. Reduced motion suppresses the falling camera movement and climbing bob.

### Rain hoods and distant trolls

- Hikers, runners, children and resting visitors put up coat-coloured hoods in all three rain settings. Switching back to dry weather restores hats.
- Added 19 patrols to the original four. The 11 Preikestolen and 12 Kjerag patrols use four designs inspired by the supplied photographs. Small forest glades retain ground cover. Only patrols within 155 m are drawn.
- Checked Chrome views from the path around 0.85 and 1.21 km in the Preikestolen forest and 4.25 km on Kjerag. Verified the Free roam grab and return on both routes.

| Forest sighting | Rain hood |
|---|---|
| ![Troll on the left slope](progress/forest-troll.jpg) | ![Hiker in rain](progress/hood.jpg) |

### Walking time, wandering trolls and trail clothing

- Walking the mapped route advances Oslo time by two hours outbound for [Preikestolen](https://lysefjorden365.com/wp-content/uploads/2022/01/Lysefjord-top-10-day-hikes.pdf) and 2 h 45 min for [Kjerag](https://lysefjorden365.com/kjerag-4/). Free roam uses terrain distance at 0.556 m/s, from 8 km in four hours and 11 km in 5½ hours. Map jumps and standing still do not advance time. Sunrise and sunset are astronomical estimates without local ridge occlusion.
- Both Chrome simulations crossed sunset and midnight, updated the date and counted 30 minutes for a simulated kilometre off trail.
- Trolls sample dry, walkable destinations inside a radius bounded by the nearest trail segment. Added rock texture, articulated knees and elbows, facial detail and forked wooden staffs. Tested automatic recovery in Free roam on both hikes. The screen fades to black, then returns the walker about 11 metres away or at the nearest trail point if no suitable footing is found.
- More jacket colours, trousers, builds and pack sizes. An occasional underdressed visitor wears a T-shirt and shorts, shivers and slips. [Rainy trail screenshot](progress/tourist.jpg).

### Troll footing, close-up detail and compact weather

- The weather sheet uses sentence case and places its monthly distribution and sources under an expandable heading. Chrome checked the [compact panel](progress/weather-panel.jpg) and expanded data at 390 px without horizontal overflow.
- Trolls plant a foot in world coordinates and step with the other, sampling terrain under heels and toes. An isolated terrain test exercised all 23 trolls over 23,466 updates with a grounded heel in every update. This checks the motion math, not every rendered angle.
- Added higher resolution, uneven close surfaces, rock bump detail, curved hair, eye highlights, side faces, nails and tusks. [Three-headed troll in Kjerag](progress/troll-close.jpg).
- After the fade, [two high-contrast buttons](progress/troll-return.jpg) let the player return to the nearest trail point or resume free roam nearby. Only the player relocates. The troll pauses for five seconds before resuming its patrol. Verified trail return on both hikes in Chrome.

### Night walking, running and troll chases

- The regional backdrop now follows the same light as the nearby 1 m terrain. Clear skies fade into a fixed illustrative star field as the sun drops below the horizon. [Kjerag at 2.43 km and 22:02](progress/kjerag-night.jpg).
- After civil twilight passing hikers head toward the trailhead, the campers withdraw and tents glow. Troll eyes glow amber and turn redder during pursuit.
- Shift covers three times the ground for the same clock advance. A one-second keyboard test covered 1.45 m walking and 4.34 m running. Both fed about 1.45 walking metres into the clock.
- Moved several trolls farther up the valleys. Off-trail pursuit checks terrain sightlines and weather visibility. Returning to the path or getting out of range ends a chase. A normal-speed walker can sprint faster than a troll on open ground.
- Kjerag trolls occasionally hunt grazing sheep. A caught sheep disappears for two minutes. Verified a player chase and escape in Chrome, then forced the random hunt selection for a repeatable sheep chase and confirmed one catch. An isolated terrain test exercised all 24 trolls.

### Southern Norway night sky and cliff warning

- Replaced the illustrative stars with 3,652 entries from [D3-Celestial](https://github.com/ofrohn/d3-celestial), filtered for southern Norway. [Catalogue licence](walk/stars-LICENSE.txt). The walk converts J2000 positions to east, up and south using precession, local sidereal time and hike coordinates. See [US Naval Observatory](https://aa.usno.navy.mil/faq/alt_az). Relative brightness and colours are stylized. No planets, refraction or individual stellar proper motion. [Clear night at Kjerag](progress/catalog-sky.jpg).
- Polaris stayed within one degree of north and between 58.57° and 59.50° altitude in four Kjerag samples on 19 December 2026.
- Free roam now stops at a detected cliff with a [warning](progress/cliff-warning.jpg) and a brief camera shake unless reduced motion is enabled. Checked both hikes in Chrome. Holding W stopped the walker, a second press toward the drop triggered the fall and recovery returned the walker to the edge.

### Freefall and Kjerag parachuting

- Gravity and sampled terrain determine impact. The camera stays with the player until landing. The fade then returns them to the edge. A ledge can interrupt a long drop.
- [Deploy parachute](progress/launch.jpg) appears on high north-facing Kjerag drops with a clear descent toward the fjord. Press Space or click to deploy at the warning or during freefall. A/D steer, W/S adjust speed and touchscreen buttons provide the same controls. [In flight](progress/parachute.jpg).
- Chrome tests launched at 968 m, turned and reached the water after about 139 simulated seconds. A second test deployed during freefall and also reached the water. The tests accelerated the long middle portion of the descent. Checked warning and impact behavior against the terrain on both hikes. Flight is a game simulation.

### Full hikes by default

Both site buttons and plain site URLs now load the full hike. Chrome verified each default camera, the summit switch and legacy summit camera links. Compared all overlapping elevation samples for both hikes and found exact matches. The full map uses a 2 m overview mesh and refines nearby tiles to 1 m at close zoom.

### Walk quality and summit visitors

Added persistent Low, Medium, High and Ultra High settings for rendering resolution, texture filtering, hiker geometry and vegetation range. Desktop defaults to High and coarse pointers to Medium. Chrome at 900 CSS pixels rendered 675, 900, 1350 and 2025 pixels across on both walks. The selection persisted across trails.

Preikestolen visitors lying down now follow a terrain scan to the cliff lip. Checked the first-person view in Chrome and separated the orange visitor from a seated photographer. Summit photographers now grip their phones with articulated arms. Added varied builds, hair lengths and colours, skin tones, children at picnics, optional headwear and clear-day sunglasses. The figures remain stylised.

### Preikestolen field gallery

Matched seven supplied JPGs to the originals and added IMG_6784 and the 13.8-second IMG_3207 ledge video. Used embedded GPS coordinates for the trail pins and nearby media. The lake in mist is outside the hike grid, so it appears in the article and Photo trail without a misplaced pin. Verified eight gallery photos and 1080p video playback in the walk in Chrome.

### Fjord face and Røssdalen photos

Added water-level views 6928 and 6931 to the Preikestolen gallery and five GPS-based pins along the Røssdalen approach. Regional camera pins appear below 3 km map width. Used the cliff views as references for local granite colour, vertical seams and vegetation on ledges. Checked all seven pins in Chrome, gallery count and ledge video playback.

### Ultra High walk models

The walk now registers model quality handlers before applying the saved setting. Ultra High builds detailed nearby flora, sheep, hikers, trolls, tents and trail structures. It also streams more detailed rock and step geometry and retains the measured 1 m terrain to a longer range (280 m tile margin versus 160 m). Fine anatomy, clothing, plant variants and building fittings are procedural interpretations. Locations and source elevations are unchanged.

Checked Preikestolen and Kjerag in Chrome with software WebGL, including repeated switches through all four tiers, starting directly on Ultra High, weather changes, and exit. Geometry and texture counts were stable across three returns to Ultra High at fixed viewpoints. Hardware frame rates were not measured.

### Walk controls, distance and seasonal detail

C toggles mouse capture. Captured Q/E sidestep and enter free roam. Released Q/E turn the view. At the trail end A/D, left/right arrows or a sideways left-thumb drag enter free roam. Space jumps while roaming, with cliff warnings and parachute deployment taking priority. During a chase aim with the centre dot. Use a captured click or Throw rock. Hits interrupt pursuit for 2.6 seconds and the tenth triggers retreat. The share fragment stores UTC date and named weather, and accepts older numeric links.

Both walks retain detailed nearby terrain and share a coarse 250 m outer horizon from Kartverket NHM (process/horizon.py). Clear weather has longer visibility. Waymarks use angular rubble and rough painted strokes. Seasonal details include bilberries and occasional summer swimmers. Nature sounds are synthesized and opt-in.

### Water, terrain and satellite tools

Settings enables 8,072 NVE ELVIS stream reaches on both maps. Symbol widths follow stream order and are illustrative. Explore includes the Espedalsvatnet volume curve, Forsand tide replay, terrain drainage and 56 Kjerag spring and summer satellite classifications. The quay reference is a DTM estimate. Catchments can be truncated at the map edge. Cloud and shadow masks leave unknown ground unclassified. The short comparison series is not a climate normal. The Sun panel estimates direct sunlight using terrain horizons. Bathymetry includes a survey footprint filter. Featured trail continuity can be checked with node process/check_routes.mjs.
