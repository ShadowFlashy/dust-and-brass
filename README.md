# Dust & Brass

[Play the sandbox](https://shadowflashy.github.io/dust-and-brass/) · [Open the six-shot study](https://shadowflashy.github.io/dust-and-brass/?study) · WebXR and desktop

![The Western range with four breakable bottles, four cans and five swinging targets](assets/range.png)

## One range, four events

Aim at a hanging sign and pull the trigger or click it. In VR you can also touch the four buttons on your left. Select an event again to restart. The player stays in the same place.

- **Sandbox** gives you unlimited time to shatter glass bottles, ring the hinged steel plates and knock cans off barrels. The plates keep marks until reset and can be hit again as they swing. Bottles return after just under three seconds. Look down at the bench for the two revolvers and the lever rifle. The Gatling sits to your right on a tripod.
- **Study** sends you through six shots in a fixed order. The gold ring moves on each shot, including misses. A hit scores 10, a bullseye 15. Use Revolver and Quick shot to compare the extra thumb movement. Reloading is disabled.
- **Tin Rush** gives you 30 seconds to hit cans. Consecutive hits raise the multiplier up to 3×. A miss breaks the streak.
- **Duel** puts you up against a wooden outlaw for five bouts. Start with your aiming hand at your hip, or your pointer in the lower third. Hold low until the bell and **DRAW!** cue. Hit the chest before the time runs out. An early raise loses a bout. The window gets shorter each time. This event uses Quick shot.

## Start in VR

Use a WebXR browser on the PC connected to your headset. For Valve Index, start SteamVR with both controllers, verify that SteamVR is the active OpenXR runtime, face forward and press **Enter VR**. Exit and re-enter to recenter. Browser and runtime support varies. The **?** menu offers left-handed play and a vibration toggle before entering VR.

In Sandbox, squeeze near a grip on the bench to pick up a prop. Squeeze over its spot to return it. Pull the aiming stick down to draw the starting revolver directly. Flick the support stick sideways to switch modes, or press its trigger after a round to replay. Switching resets the round. The Gatling always uses the left hand to aim and right hand to crank.

| Mode | VR controls | Desktop controls |
| --- | --- | --- |
| 1 · Top-break revolver | Pull the aiming stick down to lock the hammer. Release, aim the cyan dot and press the trigger. | Space or right-click to cock, then click to fire. |
| 2 · Quick shot | Aim and press the trigger. | Click. |
| 3 · Gatling | Aim left. Grip the wood handle with the right hand and circle the axle. Each 36° of net rotation fires once. | Click to set aim, then drag around the crank dial. |
| 4 · Lever rifle | Grip the front marker with your support hand. Keep it steady. Push the trigger hand towards it about 10 cm, return and press the trigger. | Press and release Space before each click. |
| 5 · Gate revolver | Cock and fire as in mode 1. Its frame stays closed while you load through the side gate. | Space, then click. |

## One reload control

After firing in Sandbox or Tin Rush, point away from the event signs and press the **support trigger** (left by default) on any weapon. Empty weapons begin reloading automatically. On desktop press **E** to start, then **E** to insert.

- Top break and Quick shot use the same six-round loader. Bring it to the highlighted cylinder.
- The side gate and the rifle take a cartridge at a time. Release the grip and pick up the next round until the gate closes.
- For the Gatling, unlock the partially used stick with the same trigger. Lift it with the right grip, release, take the spare and place it in the feed. On desktop the first E removes the stick and the next E inserts one.
- Study keeps its six-shot comparison. Duel uses five single attempts without a reload.

## Finger movement on Valve Index

**For SteamVR curls on this PC** download and extract the [source ZIP](https://github.com/ShadowFlashy/dust-and-brass/archive/refs/heads/main.zip). Start SteamVR with both controllers, run **Play with Index.cmd**, then visit [the local Index game](http://127.0.0.1:18766/?index) in Chrome. The launcher needs Node.js and Python 3 for Windows. On first use it installs [openvr 2.18.401](https://pypi.org/project/openvr/2.18.401/) inside the project. Leave the window open. The ordinary launcher and public game run without Python.

Check the VR board while opening and closing one finger at a time.

| Board | Input |
| --- | --- |
| JOINTS | The browser provided 25 joint poses via the optional [WebXR Hand Input API](https://www.w3.org/TR/webxr-hand-input-1/). |
| INDEX | The local helper received five active finger curls from [SteamVR Skeletal Input](https://github.com/ValveSoftware/openvr/wiki/SteamVR-Skeletal-Input). The glove bends each digit separately. |
| ESTIMATED | The browser supplied controller buttons and axes. The trigger moves the index finger, thumb controls move the thumb and squeeze animates the other three fingers together. |

On the rifle and crank, the glove follows the moving handle and the fingers bend into a fitted grip. The sleeve follows an estimated elbow and shoulder. The Index helper can relax fingers around the handles. The three fingers inside the lever stay constrained. Direct joint poses follow the supplied hand data and may intersect virtual objects.

Use the controllers for the game actions. A stick pull cocks the hammer in every tracking mode. If the board stays on Estimated, check the exact local address including `?index`, the controller connection and the launcher window. A SteamVR curl is a bend amount, so the glove approximates knuckle angles. A desktop preview under **Inspect → Glove** has five independent sliders.

The optional helper starts with the local VR session. It sends curls over a loopback-only connection, ignores estimated-only skeletons and stops when the last connection closes. Stale readings expire after 250 ms. Curls are never written to the Study log or sent to GitHub.

**B** looks down at the bench in Sandbox. Click a prop to equip it. **I** opens the model viewer. Choose **Hammer view** for a revolver, **Lever view** for the rifle or **Crank view** for the Gatling. **Show tripod** steps back far enough to see the complete stand. Drag to rotate, scroll to zoom, or pause and scrub the animation. **1–5** change modes, **R** restarts and **H** opens help.

## Session log

Select the bar chart after playing. Only completed Study rounds stay in this tab until refresh or close. Export CSV before leaving. The game sends no measurements to a server. The HUD, results and log compare shots 1–6. The CSV keeps a separate `duration_ms` that begins with the first full cock, attempted trigger pull or crank travel beyond 0.08 radians. Both measures stop at shot six. A dry trigger counts as an early pull without using a round. The log distinguishes desktop and VR input.

Compare `first_to_sixth_ms` between the two revolver modes. It measures the five intervals after the first shot. Use the same input and hand on both runs. For revolver strokes captured across multiple VR frames, the game records the number of usable strokes and their mean change in aim, in degrees. This is the angle between the controller directions near the start of the pull and at lock. It includes deliberate aiming. A blank mean means no measurable strokes. No raw hand positions are exported.

## Run locally

The compiled game, fonts and sounds run locally without a CDN. With Node.js installed, run `node serve.js` or double-click **Play locally.cmd** on Windows. Open [the loopback address](http://127.0.0.1:18766/) in Chrome. Keep the terminal open while playing. Use HTTPS for a hosted version.

## Change and test

Compare the [normal scene](https://shadowflashy.github.io/dust-and-brass/?profile) with [separate meshes](https://shadowflashy.github.io/dust-and-brass/?profile&batch=off). Keep the same window size and aim, then read the desktop draw call and triangle counts. These are counts of submitted work, not frame rate. The diagnostic line replaces temporary notices.

Use Node.js 22 and npm. Run `npm ci`, then `npm test` and `npm run build` after source edits. Commit the rebuilt `game.js` alongside the source. GitHub Pages serves the root of main.

- [rules.js](src/rules.js) handles the hammer latch, rotation, ray intersection and scoring. [challenges.js](src/challenges.js) keeps the minigame state separate from Study.
- [sandbox.js](src/sandbox.js) handles the moving targets and two revolver reloads. [workbench.js](src/workbench.js) handles pickup and the stick magazine.
- [controls.js](src/controls.js) maps WebXR controller values and checks crank and lever movements. [main.js](src/main.js) connects desktop input and XR poses to the same rules and session log.
- [art.js](src/art.js) and [contours.js](src/contours.js) define shared shapes. [rifle.js](src/rifle.js) animates the lever, hammer and slide. [gatling.js](src/gatling.js) keeps the tripod still as the cradle turns, the barrels rotate and the visible stack drops. [revolver.js](src/revolver.js) builds and animates the two revolvers. [prop-finishes.js](src/prop-finishes.js) generates the wood grain, steel finishes and scrollwork. [inspect.js](src/inspect.js) previews copies with their own camera. [surfaces.js](src/surfaces.js) handles textures and [sound.js](src/sound.js) plays the [CC0 recordings from Freesound](assets/Recordings.md).

[targets.js](src/targets.js) transforms the ray into the moving plate’s coordinates. [bottles.js](src/bottles.js) checks the bottle profile, scatters glass and handles the reset. [effects.js](src/effects.js) shares a particle pool across rapid hits.

[hands.js](src/hands.js), [grips.js](src/grips.js) and [sleeve.js](src/sleeve.js) animate the gloves and cuffs. [fingers.js](src/fingers.js) checks the source values. Tests include desktop play and a stereo session with simulated controllers using [IWER](https://meta-quest.github.io/immersive-web-emulation-runtime/getting-started.html). Physical mapping, reach, comfort and vibration depend on the target hardware.

## References and credits

The articulated props are original game art. Their visible forms draw on the [Smith & Wesson Schofield](https://www.outdoorlife.com/guns/smith-wesson-schofield-revolver/), [Colt Model 1873](https://collections.museumsvictoria.com.au/items/817535), [Winchester Model 1866](https://www.metmuseum.org/art/collection/search/904559), [a museum Gatling](https://www.rmg.co.uk/collections/objects/rmgc-object-2603) and [a tripod-mounted 1874 reproduction](https://www.rockislandauction.com/detail/4093/3097/anderson-guncraft-model-1874-gatling-gun-with-tripod). The motions, capacities, loading shortcuts and reach tolerances serve the game. Internal mechanics and exact dimensions are outside the simulation.

The skinned hand meshes come from the [WebXR Input Profiles generic hand](https://github.com/immersive-web/webxr-input-profiles/tree/main/packages/assets/profiles/generic-hand), under the [MIT licence](assets/Hands-LICENSE.md). The game adds the leather finish, cuff and finger animation.

Developed with assistance from OpenAI Codex. The Western scene uses [Three.js](assets/Three-LICENSE.txt) and [Barlow Condensed](assets/Barlow-LICENSE.txt). [Rye](assets/Rye-LICENSE.txt) is included with the project.

The [CC0 assets from Poly Haven](https://polyhaven.com/license) are packaged locally. [Rogland Sunset](https://polyhaven.com/a/rogland_sunset) supplies the distant landscape and reflections, [Dry Ground Rocks](https://polyhaven.com/a/dry_ground_rocks) supplies the gravel and [Rough Wood](https://polyhaven.com/a/rough_wood) supplies the timber. The gameplay objects, buildings, grass, rocks and windmill are 3D geometry. The panorama is distant scenery and has no collision.
