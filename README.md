# Dust & Brass

[Play the sandbox](https://shadowflashy.github.io/dust-and-brass/) · [Open the six-shot study](https://shadowflashy.github.io/dust-and-brass/?study) · WebXR and desktop

![The Western range with four cans and five swinging targets](assets/range.png)

## One range, four events

Aim at a hanging sign and pull the trigger or click it. In VR you can also touch the four buttons on your left. Select an event again to restart. The player stays in the same place.

- **Sandbox** gives you unlimited time to ring the plates and knock cans off barrels. Look down at the bench for the two revolvers and the lever rifle. The Gatling sits to your right on a tripod.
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

After a shot the support trigger opens a revolver early. An empty revolver opens automatically. Grip the glowing loader and bring it to the highlighted socket. The top break takes a full refill. The gate takes one round per grab. For the Gatling, grip and lift the empty 12-round stick, release, then grip the spare on the right and place it in the feed. On desktop use **E** to open or remove and **E** to insert. Quick shot and the lever rifle have unlimited reserve ammunition.

**B** looks down at the bench in Sandbox. Click a prop to equip it. **I** opens the model viewer. Drag to rotate, scroll to zoom, or pause and scrub the animation. **1–5** change modes, **R** restarts and **H** opens help.

## Session log

Select the bar chart after playing. Only completed Study rounds stay in this tab until refresh or close. Export CSV before leaving. The game sends no measurements to a server. The timer starts at the first full cock, attempted trigger pull or crank travel beyond 0.08 radians. It stops at shot six. A dry trigger counts as an early pull without using a round. The log distinguishes desktop and VR input.

The CSV also records the first-to-sixth shot interval in milliseconds for comparisons with the same starting event. For revolver strokes captured across multiple VR frames, the game records the number of usable strokes and their mean change in aim, in degrees. This is the angle between the controller directions near the start of the pull and at lock. It includes deliberate aiming. A blank mean means no measurable strokes. No raw hand positions are exported.

## Run locally

The compiled game, fonts and sounds run locally without a CDN. With Node.js installed, run `node serve.js` or double-click **Play locally.cmd** on Windows. Open [the loopback address](http://127.0.0.1:18766/) in Chrome. Keep the terminal open while playing. Use HTTPS for a hosted version.

## Change and test

Compare the [normal scene](https://shadowflashy.github.io/dust-and-brass/?profile) with [separate meshes](https://shadowflashy.github.io/dust-and-brass/?profile&batch=off). Keep the same window size and aim, then read the desktop draw call and triangle counts. These are counts of submitted work, not frame rate. The diagnostic line replaces temporary notices.

Use Node.js 22 and npm. Run `npm ci`, then `npm test` and `npm run build` after source edits. Commit the rebuilt `game.js` alongside the source. GitHub Pages serves the root of main.

- [rules.js](src/rules.js) handles the hammer latch, rotation, ray intersection and scoring. [challenges.js](src/challenges.js) keeps the minigame state separate from Study.
- [sandbox.js](src/sandbox.js) handles the moving targets and two revolver reloads. [workbench.js](src/workbench.js) handles pickup and the stick magazine.
- [controls.js](src/controls.js) maps WebXR controller values and checks crank and lever movements. [main.js](src/main.js) connects desktop input and XR poses to the same rules and session log.
- [art.js](src/art.js) builds the articulated props. [inspect.js](src/inspect.js) previews copies with their own camera. [surfaces.js](src/surfaces.js) handles textures and [sound.js](src/sound.js) plays the [CC0 recordings from Freesound](assets/Recordings.md).

The controller inputs represent thumb intent. The game has no skeletal thumb tracking. Tests include desktop play and a stereo session with simulated controllers using [IWER](https://meta-quest.github.io/immersive-web-emulation-runtime/getting-started.html). Physical mapping, reach, comfort and vibration depend on the target hardware.

## References and credits

The models are original game art. Their visible forms draw on the [Smith & Wesson Schofield](https://www.outdoorlife.com/guns/smith-wesson-schofield-revolver/), [Colt Model 1873](https://collections.museumsvictoria.com.au/items/817535), [Winchester Model 1866](https://www.metmuseum.org/art/collection/search/904559), [a museum Gatling](https://www.rmg.co.uk/collections/objects/rmgc-object-2603) and [a tripod-mounted 1874 reproduction](https://www.rockislandauction.com/detail/4093/3097/anderson-guncraft-model-1874-gatling-gun-with-tripod). The motions, capacities, loading shortcuts and reach tolerances serve the game. Internal mechanics and exact dimensions are outside the simulation.

Developed with assistance from OpenAI Codex. The Western scene uses [Three.js](assets/Three-LICENSE.txt) and [Barlow Condensed](assets/Barlow-LICENSE.txt). [Rye](assets/Rye-LICENSE.txt) is included with the project.

The [CC0 assets from Poly Haven](https://polyhaven.com/license) are packaged locally. [Rogland Sunset](https://polyhaven.com/a/rogland_sunset) supplies the distant landscape and reflections, [Dry Ground Rocks](https://polyhaven.com/a/dry_ground_rocks) supplies the gravel and [Rough Wood](https://polyhaven.com/a/rough_wood) supplies the timber. The gameplay objects, buildings, grass, rocks and windmill are 3D geometry. The panorama is distant scenery and has no collision.
