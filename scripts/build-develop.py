"""Build the separate Foundry development system. Requires fvtt on PATH."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from urllib.parse import urlsplit
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("base_url", help="Base URL serving the development channel directory")
parser.add_argument("version", help="Numeric Foundry development version, e.g. 0.2.1.1")
args = parser.parse_args()
base = args.base_url.rstrip("/")
url = urlsplit(base)
if url.scheme not in {"http", "https"} or not url.hostname or url.username or url.password or url.query or url.fragment:
    parser.error("Provide the channel base URL without credentials or query parameters")
if not all(part.isdecimal() for part in args.version.split(".")):
    parser.error("Version must contain only numeric components separated by dots")

root = Path(__file__).resolve().parent.parent
out = root / "dist/develop"
out.mkdir(parents=True, exist_ok=True)
manifest = json.loads((root / "system.json").read_text())
stable_id = manifest["id"]
dev_id = stable_id + "-dev"
archive = f"{dev_id}-{args.version}.zip"
manifest.update(id=dev_id, title=manifest["title"] + " (Develop)", version=args.version,
                url=manifest["url"].rstrip("/") + "/tree/develop",
                manifest=base + "/system.json", download=base + "/" + archive)
for media in manifest.get("media", []):
    for field in ("url", "thumbnail"):
        if media.get(field, "").startswith(f"systems/{stable_id}/"):
            media[field] = media[field].replace(f"systems/{stable_id}/", f"systems/{dev_id}/", 1)

with tempfile.TemporaryDirectory(dir=out) as tmp:
    staging = Path(tmp)
    package = staging / "package"
    package.mkdir()
    for name in ("quickstart.mjs", "quickstart.css", "module", "templates", "assets"):
        source = root / name
        target = package / name
        if source.is_dir():
            shutil.copytree(source, target)
        else:
            shutil.copyfile(source, target)
    for path in package.rglob("*"):
        if path.suffix in {".mjs", ".hbs", ".css", ".json"}:
            path.write_text(path.read_text().replace(stable_id, dev_id))
    for pack in manifest["packs"]:
        if pack.get("system") == stable_id:
            pack["system"] = dev_id
        source = root / "src" / pack["name"]
        documents = staging / "src" / pack["name"]
        shutil.copytree(source, documents)
        for path in documents.rglob("*.json"):
            contents = path.read_text().replace(f"systems/{stable_id}/", f"systems/{dev_id}/")
            contents = contents.replace(f"Compendium.{stable_id}.", f"Compendium.{dev_id}.")
            path.write_text(contents)
        destination = package / pack["path"]
        destination.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["fvtt", "package", "pack",
                        "-n", pack["name"], "--in", str(documents), "--out", str(destination.parent),
                        "--recursive"], check=True, env={**os.environ, "XDG_DATA_HOME": str(staging)})
        if not (destination / "CURRENT").is_file():
            raise RuntimeError(f"Compendium missing: {destination}")
    manifest_file = package / "system.json"
    manifest_file.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    with zipfile.ZipFile(staging / archive, "w", zipfile.ZIP_DEFLATED) as z:
        for path in sorted(package.rglob("*")):
            if path.is_file() and path.name not in {"LOCK", "LOG", "LOG.old"}:
                z.write(path, path.relative_to(package))
    (staging / archive).replace(out / archive)
    manifest_file.replace(out / "system.json")
print(out / "system.json")
