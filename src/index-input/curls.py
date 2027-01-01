"""Optional SteamVR adapter. Output only ten curl values to the local game."""
import json
from pathlib import Path
import sys
import time

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / ".build" / "valve"))
import openvr as vr


def read_hand(device, handle):
    if not device.getSkeletalActionData(handle).bActive:
        return None
    # Ignore controllers where all five fingers are estimated by the driver.
    level = device.getSkeletalTrackingLevel(handle)
    if getattr(level, "value", level) == vr.VRSkeletalTracking_Estimated:
        return None
    data = device.getSkeletalSummaryData(handle, vr.VRSummaryType_FromDevice)
    return [round(max(0, min(1, value)), 3) for value in data.flFingerCurl]


def stream():
    # A background application coexists with the immersive browser session.
    vr.init(vr.VRApplication_Background)
    try:
        device = vr.VRInput()
        device.setActionManifestPath(str(HERE / "actions.json"))
        active = (vr.VRActiveActionSet_t * 1)()
        active[0].ulActionSet = device.getActionSetHandle("/actions/gloves")
        hands = {key: device.getActionHandle("/actions/gloves/in/" + key)
                 for key in ("left", "right")}
        while True:
            device.updateActionState(active)
            values = {}
            for side, handle in hands.items():
                try:
                    values[side] = read_hand(device, handle)
                except vr.error_code.InputError:
                    values[side] = None
            print(json.dumps(values), flush=True)
            time.sleep(1 / 60)
    finally:
        vr.shutdown()


if __name__ == "__main__":
    try:
        stream()
    except (BrokenPipeError, KeyboardInterrupt):
        pass
    except Exception as error:
        print("Index input unavailable. Check SteamVR and reopen the game.", error, file=sys.stderr)
        sys.exit(1)
