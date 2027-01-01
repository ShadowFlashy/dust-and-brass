# Dust & Brass

[Play the gallery](https://shadowflashy.github.io/dust-and-brass/) · WebXR and desktop · Six shots per round

![The range, with a gold ring around the active target](assets/range.png)

Shoot the marked plate. The gold ring moves after every shot, even a miss. A hit scores 10, a bullseye 15. A perfect round scores 90.

## Start in VR

Use a WebXR browser on the PC connected to your headset. For Valve Index, start SteamVR with both controllers, verify SteamVR is the active OpenXR runtime, face forward and press **Enter VR** on the page. The environment is aligned once to your starting pose. Exit and re-enter to recenter. Some browser and runtime combinations do not expose immersive VR. The desktop mode remains available.

| Mode | VR controls | Mouse or touch |
| --- | --- | --- |
| Revolver | Pull the right stick down, let it return to centre, aim the cyan dot and press the right trigger. The lower trackpad or first face button can also cock if mapped. | Space or right-click cocks, left-click fires. On a touchscreen use one tap to cock, then tap the target. |
| Quick shot | Aim right and press the right trigger. | Click or tap the target. |
| Gatling | Aim with the left controller. Bring the right-hand marker to the wood handle, hold the right grip and circle in the vertical plane beside the gun. Each 60° of net rotation fires once. | Click or tap to lock aim. Drag around the dial. Release and set a new aim between shots. |

For a left-handed revolver, select **?** and tick the left-hand option before entering VR. This swaps Revolver and Quick shot hands. Gatling always uses the left controller to aim and the right to crank.

In VR, flick the support stick sideways to change modes and use the support trigger to replay after six shots (left by default, right if swapped). On desktop choose a mode or press 1, 2 or 3. R restarts and H shows help. Changing modes resets the current round.

## Session log

Select the bar chart after playing. Completed rounds stay in this tab until reload or close. Export CSV before leaving. The game sends no measurements to a server. The timer starts at the first full cock, attempted trigger pull or crank travel beyond 0.08 radians. It stops at shot six. A dry trigger counts as an early pull without using a round. The log distinguishes desktop and VR input.

The CSV also records the first-to-sixth shot interval in milliseconds for comparisons with the same starting event. For revolver strokes captured across multiple VR frames, the game records the number of usable strokes and their mean change in aim, in degrees. This is the angle between the controller directions near the start of the pull and at lock. It includes deliberate aiming. A blank mean means no measurable strokes. No raw hand positions are exported.

## Run locally

The compiled game, fonts and sounds run locally without a CDN. With Node.js installed, run `node serve.js` or double-click **Play locally.cmd** on Windows. Open [the loopback address](http://127.0.0.1:18766/) in Chrome. Keep the terminal open while playing. Use HTTPS for a hosted version.

## Change and test

Compare the [normal scene](https://shadowflashy.github.io/dust-and-brass/?profile) with [separate meshes](https://shadowflashy.github.io/dust-and-brass/?profile&batch=off). Keep the same window size and aim, then read the desktop draw call and triangle counts. These are counts of submitted work, not frame rate. The diagnostic line replaces temporary notices.

Use Node.js 22 and npm. Run `npm ci`, then `npm test` and `npm run build` after source edits. Commit the rebuilt `game.js` alongside the source. GitHub Pages serves the root of main.

- [rules.js](src/rules.js) handles the hammer latch, rotation, ray intersection and scoring.
- [controls.js](src/controls.js) maps WebXR controller values and checks crank grip distance.
- [main.js](src/main.js) connects desktop input and XR poses to the same rules, then updates the scene, scoreboard and CSV.
- [art.js](src/art.js) and [range.js](src/range.js) build the scene from geometry. [sound.js](src/sound.js) creates brief effects with Web Audio.

The interaction models thumb intent from controls. It does not measure a skeletal thumb joint. Haptics are optional. Automated tests cover the rules. Real controller mapping, reach and comfort need to be evaluated on the target headset.

Developed with assistance from OpenAI Codex. The original Western scene uses [Three.js](assets/Three-LICENSE.txt), [Rye](assets/Rye-LICENSE.txt) and [Barlow Condensed](assets/Barlow-LICENSE.txt).
