#!/usr/bin/env python3
"""Build and verify the offline APK with a project-local, pinned toolchain."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import re
import shutil
import subprocess
import tarfile
import tempfile
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parent
TOOLS = ROOT / ".tools"
WORK = ROOT / ".work"
DIST = ROOT / "dist"
OS = platform.system().lower()
EXE = ".exe" if OS == "windows" else ""


def digest(path, algorithm="sha256"):
    h = hashlib.new(algorithm)
    with Path(path).open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def fetch(spec):
    target = TOOLS / "downloads" / spec["file"]
    target.parent.mkdir(parents=True, exist_ok=True)
    algorithm = "sha256" if "sha256" in spec else "sha1"
    if not target.exists():
        partial = target.with_suffix(target.suffix + ".part")
        print("Downloading", spec["url"], flush=True)
        try:
            with urllib.request.urlopen(spec["url"], timeout=120) as response:
                with partial.open("wb") as stream:
                    shutil.copyfileobj(response, stream)
            if digest(partial, algorithm) != spec[algorithm]:
                raise RuntimeError("Checksum mismatch: " + spec["file"])
            partial.replace(target)
        finally:
            partial.unlink(missing_ok=True)
    if digest(target, algorithm) != spec[algorithm]:
        raise RuntimeError("Cached tool checksum mismatch; remove only " + str(target))
    return target


def extract(archive, directory):
    directory = Path(directory).resolve()
    directory.mkdir(parents=True, exist_ok=True)

    def contained(name):
        candidate = (directory / name).resolve()
        if not candidate.is_relative_to(directory):
            raise RuntimeError("Unsafe archive path: " + name)

    if zipfile.is_zipfile(archive):
        with zipfile.ZipFile(archive) as source:
            for entry in source.infolist():
                contained(entry.filename)
                if (entry.external_attr >> 16) & 0o170000 == 0o120000:
                    raise RuntimeError("Unexpected ZIP symlink: " + entry.filename)
            source.extractall(directory)
            if OS != "windows":
                for entry in source.infolist():
                    mode = entry.external_attr >> 16
                    if mode & 0o111:
                        (directory / entry.filename).chmod(mode & 0o777)
    else:
        with tarfile.open(archive) as source:
            for entry in source:
                contained(entry.name)
                if entry.issym():
                    contained(str(Path(entry.name).parent / entry.linkname))
                elif entry.islnk():
                    contained(entry.linkname)
                elif not entry.isfile() and not entry.isdir():
                    raise RuntimeError("Unexpected TAR entry: " + entry.name)
            source.extractall(directory, filter="data")


def bootstrap():
    if OS not in ("windows", "linux") or platform.machine().lower() not in ("amd64", "x86_64"):
        raise RuntimeError("Pinned toolchain supports Windows/Linux x64")
    for generated in (TOOLS, WORK, DIST):
        if not generated.resolve().is_relative_to(ROOT):
            raise RuntimeError("Generated directory escaped Android project: " + str(generated))
    lock = json.loads((ROOT / "toolchain.json").read_text(encoding="utf-8"))
    paths = {}
    for name, spec in lock.items():
        spec = spec.get(OS, spec)
        archive = fetch(spec)
        if "root" in spec:
            directory = TOOLS / name
            ready = directory / ".verified-tool"
            signature = digest(archive)
            if not ready.exists() or ready.read_text() != signature:
                # Tool directories are owned by this script, never user SDKs.
                if not directory.resolve().is_relative_to(TOOLS.resolve()):
                    raise RuntimeError("Tool directory escaped project tools root")
                print("Extracting", name, flush=True)
                if directory.exists():
                    shutil.rmtree(directory)
                extract(archive, directory)
                ready.write_text(signature)
            paths[name] = directory / spec["root"]
        else:
            paths[name] = archive
    paths["java"] = paths["jdk"] / "bin" / ("java" + EXE)
    return paths


def run(command, capture=False, cwd=ROOT):
    result = subprocess.run([native_path(x) if isinstance(x, Path) else str(x) for x in command], cwd=cwd, check=True,
                            capture_output=capture, text=True, encoding="utf-8", errors="replace")
    return result.stdout if capture else ""


def native_path(path):
    # apktool's bundled Windows aapt2 cannot open Unicode paths. Use the OS's
    # existing short name, including for not-yet-created output files.
    if OS != "windows" or str(path).isascii():
        return str(path)
    import ctypes
    ancestor = path
    tail = []
    # Preserve ASCII file names/extensions (javac requires a literal .java).
    while ancestor.name.isascii():
        tail.insert(0, ancestor.name)
        ancestor = ancestor.parent
    buffer = ctypes.create_unicode_buffer(32768)
    if not ctypes.windll.kernel32.GetShortPathNameW(str(ancestor), buffer, len(buffer)):
        raise RuntimeError("Cannot resolve a Windows short path for " + str(ancestor))
    result = str(Path(buffer.value).joinpath(*tail))
    if not result.isascii():
        raise RuntimeError("Android packaging needs an ASCII checkout path when Windows 8.3 names are disabled")
    return result


def version():
    source = (ROOT / "apktool.yml").read_text(encoding="utf-8")
    return (re.search(r"versionName: '([^']+)'", source)[1],
            int(re.search(r"versionCode: '(\d+)'", source)[1]))


def inspect_apk(apk, tool):
    badging = run([tool["build-tools"] / ("aapt" + EXE), "dump", "badging", apk], True)
    package = re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'", badging)
    if not package:
        raise RuntimeError("Cannot read APK metadata: " + str(apk))
    certificates = run([tool["java"], "-jar", tool["build-tools"] / "lib/apksigner.jar",
                        "verify", "--print-certs", apk], True)
    hashes = re.findall(r"Signer #\d+ certificate SHA-256 digest: ([0-9a-f]+)", certificates)
    if len(hashes) != 1:
        raise RuntimeError("Expected exactly one verified APK signer")
    return {"applicationId": package[1], "versionCode": int(package[2]), "versionName": package[3],
            "minSdk": int(re.search(r"sdkVersion:'(\d+)'", badging)[1]),
            "targetSdk": int(re.search(r"targetSdkVersion:'(\d+)'", badging)[1]),
            "debuggable": "application-debuggable" in badging, "certificateSha256": hashes[0]}


def source_assets(export):
    # Keep Next's route .txt payloads; a WebView performs client-side navigation.
    return {p.relative_to(export).as_posix(): p for p in export.rglob("*")
            if p.is_file() and p.relative_to(export).parts[0] != "updates"}


def verify(apk, export, tool, previous=None):
    meta = inspect_apk(apk, tool)
    baseline = inspect_apk(previous, tool) if previous else json.loads(
        (ROOT / "release-baseline.json").read_text(encoding="utf-8"))
    for key in ("applicationId", "certificateSha256", "minSdk"):
        if meta[key] != baseline[key]:
            raise RuntimeError("Update compatibility changed: " + key)
    expected_name, expected_code = version()
    if (meta["versionName"], meta["versionCode"]) != (expected_name, expected_code):
        raise RuntimeError("APK version does not match apktool.yml")
    if meta["versionCode"] <= baseline["versionCode"]:
        raise RuntimeError("New versionCode must exceed previous APK")
    if meta["debuggable"]:
        raise RuntimeError("Release APK must not enable application debugging")
    expected = source_assets(export)
    with zipfile.ZipFile(apk) as archive:
        actual = {name[len("assets/www/"):] for name in archive.namelist()
                  if name.startswith("assets/www/") and not name.endswith("/")}
        if actual != expected.keys():
            raise RuntimeError("APK assets differ: " + repr(actual.symmetric_difference(expected.keys())))
        for name, path in expected.items():
            if hashlib.sha256(archive.read("assets/www/" + name)).hexdigest() != digest(path):
                raise RuntimeError("APK asset hash mismatch: " + name)
        meta["webVersion"] = json.loads(archive.read("assets/www/version.json"))["web"]
        if "classes.dex" not in archive.namelist():
            raise RuntimeError("APK is missing compiled Java code")
    meta.update({"apk": str(apk.resolve()), "sha256": digest(apk), "bytes": apk.stat().st_size,
                 "assetCount": len(expected), "previousVersionCode": baseline["versionCode"],
                 "previousApkCompared": bool(previous)})
    return meta


def compile_java(tool, sources, destination, classpath=None):
    classes = destination / "classes"
    classes.mkdir()
    arguments = ["-encoding", "UTF-8", "-source", "8", "-target", "8", "-bootclasspath",
                 tool["platform"] / "android.jar", "-d", classes]
    if classpath:
        arguments += ["-classpath", classpath]
    run([tool["jdk"] / "bin" / ("javac" + EXE), *arguments, *sources])
    jar = destination / "classes.jar"
    run([tool["jdk"] / "bin" / ("jar" + EXE), "cf", jar, "-C", classes, "."])
    dex = [tool["java"], "-cp", tool["build-tools"] / "lib/d8.jar", "com.android.tools.r8.D8",
           "--min-api", "24", "--lib", tool["platform"] / "android.jar", "--output", destination, jar]
    if classpath:
        dex += ["--classpath", classpath]
    run(dex)
    return jar


def package_apk(stage, output, tool, work, export=None):
    unsigned = work / "unsigned.apk"
    framework = TOOLS / "apktool-framework"
    framework.mkdir(exist_ok=True)
    run([tool["java"], "-jar", tool["apktool"], "b", stage, "-p", framework, "-o", unsigned])
    # Appending before signing avoids copying thousands of Next chunks through
    # a temporary tree. zipalign in the signer runs after assets are added.
    if export:
        with zipfile.ZipFile(unsigned, "a", zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            for name, source in sorted(source_assets(export).items()):
                archive.write(source, "assets/www/" + name)
    signed = work / "signed"
    run([tool["java"], "-jar", tool["signer"], "--apks", unsigned, "--out", signed, "--allowResign"])
    artifacts = list(signed.glob("*-aligned-debugSigned.apk"))
    if len(artifacts) != 1:
        raise RuntimeError("Signer did not produce exactly one APK")
    shutil.copy2(artifacts[0], output)


def build(export, tool, previous=None):
    for required in ("index.html", "404.html", "version.json", "licenses.html", "OGL-1.0a.txt"):
        if not (export / required).is_file():
            raise RuntimeError("Missing static export asset: " + str(export / required))
    WORK.mkdir(exist_ok=True)
    DIST.mkdir(exist_ok=True)
    name, _ = version()
    output = DIST / ("roll-and-rune-" + name + ".apk")
    with tempfile.TemporaryDirectory(prefix="build-", dir=WORK) as tmp:
        work = Path(tmp)
        stage = work / "stage"
        stage.mkdir()
        for filename in ("AndroidManifest.xml", "apktool.yml"):
            shutil.copy2(ROOT / filename, stage / filename)
        shutil.copytree(ROOT / "res", stage / "res")
        compile_java(tool, sorted((ROOT / "src").rglob("*.java")), work)
        shutil.copy2(work / "classes.dex", stage / "classes.dex")
        candidate = work / "candidate.apk"
        package_apk(stage, candidate, tool, work, export)
        # A failed verification must not replace the last known good artifact.
        meta = verify(candidate, export, tool, previous)
        candidate.replace(output)
        meta["apk"] = str(output)
    report = output.with_suffix(".json")
    report.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(meta, indent=2, ensure_ascii=False))
    return output


def build_test(tool):
    """Build a same-certificate instrumentation APK, without third-party test libraries."""
    WORK.mkdir(exist_ok=True)
    DIST.mkdir(exist_ok=True)
    output = DIST / "roll-and-rune-tests.apk"
    with tempfile.TemporaryDirectory(prefix="tests-", dir=WORK) as tmp:
        work = Path(tmp)
        app = work / "app"
        app.mkdir()
        app_jar = compile_java(tool, sorted((ROOT / "src").rglob("*.java")), app)
        test = work / "test"
        test.mkdir()
        compile_java(tool, sorted((ROOT / "tests").rglob("*.java")), test, app_jar)
        stage = work / "stage"
        stage.mkdir()
        shutil.copy2(ROOT / "tests/AndroidManifest.xml", stage / "AndroidManifest.xml")
        shutil.copy2(ROOT / "apktool.yml", stage / "apktool.yml")
        shutil.copy2(test / "classes.dex", stage / "classes.dex")
        package_apk(stage, output, tool, work)
    print("Instrumentation APK:", output)
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--export", type=Path, default=ROOT.parent / "site/out")
    parser.add_argument("--previous-apk", type=Path, help="Verify upgrade identity against an actual previous APK")
    parser.add_argument("--verify", type=Path, metavar="APK", help="Verify an existing APK without building")
    parser.add_argument("--tools-only", action="store_true")
    parser.add_argument("--test-apk", action="store_true", help="Build Android runtime instrumentation")
    args = parser.parse_args()
    tool = bootstrap()
    if args.tools_only:
        print("Toolchain ready:", tool["java"])
    elif args.test_apk:
        build_test(tool)
    elif args.verify:
        print(json.dumps(verify(args.verify.resolve(), args.export.resolve(), tool, args.previous_apk), indent=2))
    else:
        build(args.export.resolve(), tool, args.previous_apk.resolve() if args.previous_apk else None)


if __name__ == "__main__":
    main()
