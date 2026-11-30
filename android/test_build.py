"""Regression checks for tool downloads and archive boundaries; no network or SDK required."""
import io
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch
import zipfile
import build


class BuildBoundaries(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)

    def test_zip_cannot_write_outside_destination(self):
        archive = self.root / "bad.zip"
        with zipfile.ZipFile(archive, "w") as z:
            z.writestr("../escaped", "unsafe")
        with self.assertRaisesRegex(RuntimeError, "Unsafe archive path"):
            build.extract(archive, self.root / "destination")
        self.assertFalse((self.root / "escaped").exists())

    def test_zip_symlink_is_rejected(self):
        archive = self.root / "link.zip"
        with zipfile.ZipFile(archive, "w") as z:
            entry = zipfile.ZipInfo("link")
            entry.create_system = 3
            entry.external_attr = 0o120777 << 16
            z.writestr(entry, "../escaped")
        with self.assertRaisesRegex(RuntimeError, "ZIP symlink"):
            build.extract(archive, self.root / "destination")

    def test_tar_link_cannot_escape_destination(self):
        archive = self.root / "link.tar.gz"
        with tarfile.open(archive, "w:gz") as tar:
            entry = tarfile.TarInfo("link")
            entry.type = tarfile.SYMTYPE
            entry.linkname = "../escaped"
            tar.addfile(entry)
        with self.assertRaisesRegex(RuntimeError, "Unsafe archive path"):
            build.extract(archive, self.root / "destination")

    def test_tampered_cached_tool_is_rejected_without_using_network(self):
        downloads = self.root / "downloads"
        downloads.mkdir()
        (downloads / "tool.jar").write_bytes(b"corrupt")
        with patch.object(build, "TOOLS", self.root), patch.object(build.urllib.request, "urlopen") as network:
            with self.assertRaisesRegex(RuntimeError, "Cached tool checksum mismatch"):
                build.fetch({"file": "tool.jar", "url": "https://example.invalid/tool.jar", "sha256": "0" * 64})
            network.assert_not_called()

    def test_failed_download_does_not_replace_cache(self):
        with patch.object(build, "TOOLS", self.root), patch.object(build.urllib.request, "urlopen", return_value=io.BytesIO(b"corrupt")):
            with self.assertRaisesRegex(RuntimeError, "Checksum mismatch"):
                build.fetch({"file": "tool.jar", "url": "https://example.invalid/tool.jar", "sha256": "0" * 64})
        self.assertFalse((self.root / "downloads/tool.jar").exists())
        self.assertFalse((self.root / "downloads/tool.jar.part").exists())

    def test_next_client_route_payloads_are_preserved(self):
        for name in ("character.html", "character.txt", "character/__next._full.txt", "updates/web.zip"):
            file = self.root / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text("payload")
        self.assertEqual(set(build.source_assets(self.root)),
                         {"character.html", "character.txt", "character/__next._full.txt"})

    @unittest.skipUnless(build.OS == "windows", "Windows native path regression")
    def test_windows_path_keeps_java_source_extension(self):
        source = build.ROOT / "src/ru/leito/pathfinder/AssetWebViewClient.java"
        native = build.native_path(source)
        self.assertTrue(native.isascii())
        self.assertTrue(native.endswith("AssetWebViewClient.java"))
        self.assertEqual(Path(native).read_bytes(), source.read_bytes())


if __name__ == "__main__":
    unittest.main()
