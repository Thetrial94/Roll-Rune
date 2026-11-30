#!/usr/bin/env python3
"""Run the APK's instrumentation on an explicitly selected disposable Android emulator."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import time
import build


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--serial", required=True, help="Emulator serial; never defaults to a physical device")
    parser.add_argument("--adb", default="adb")
    parser.add_argument("--apk", type=Path, default=build.DIST / ("roll-and-rune-" + build.version()[0] + ".apk"))
    args = parser.parse_args()
    if not re.fullmatch(r"emulator-\d+", args.serial):
        parser.error("Tests may modify app data; only an explicitly selected emulator is allowed")

    def adb(*command, timeout=60, check=True):
        result = subprocess.run([args.adb, "-s", args.serial, *command], text=True,
                                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=timeout)
        if check and result.returncode:
            raise RuntimeError(result.stdout)
        return result.stdout.strip()

    deadline = time.monotonic() + 300
    while adb("shell", "getprop", "sys.boot_completed", check=False) != "1":
        if time.monotonic() > deadline:
            raise RuntimeError("Emulator did not boot within 300 seconds")
        time.sleep(2)
    tool = build.bootstrap()
    test_apk = build.build_test(tool)
    report = json.loads(args.apk.with_suffix(".json").read_text(encoding="utf-8"))
    adb("install", "-r", str(args.apk.resolve()), timeout=120)
    adb("install", "-r", str(test_apk), timeout=120)
    # Prevent any external network access; the app must use packaged assets.
    adb("shell", "svc", "wifi", "disable")
    adb("shell", "svc", "data", "disable")
    adb("shell", "cmd", "connectivity", "airplane-mode", "enable")
    if adb("shell", "settings", "get", "global", "airplane_mode_on") != "1":
        raise RuntimeError("Emulator airplane mode was not enabled")
    adb("logcat", "-c")
    try:
        output = adb("shell", "am", "instrument", "-w", "-e", "webVersion", report["webVersion"],
                     "ru.leito.pathfinder.tests/ru.leito.pathfinder.SmokeInstrumentation", timeout=300)
        (build.DIST / "instrumentation.txt").write_text(output + "\n", encoding="utf-8")
        print(output)
        if "RNR_ANDROID_SMOKE_OK" not in output or "RNR_ANDROID_SMOKE_FAILED" in output:
            raise RuntimeError("Android runtime checks failed; inspect instrumentation.txt and logcat.txt")
    finally:
        logcat = adb("logcat", "-d", "-t", "2000", check=False)
        (build.DIST / "logcat.txt").write_text(logcat, encoding="utf-8")


if __name__ == "__main__":
    main()
