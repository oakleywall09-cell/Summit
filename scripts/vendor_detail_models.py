#!/usr/bin/env python3
"""Vendor up to 100 relevant CC0 nature/detail models from the Poly Haven API."""
import hashlib
import json
import os
import re
import sys
import time
from pathlib import Path
from urllib.parse import unquote, urlparse

import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "environment" / "details"
API = "https://api.polyhaven.com"
HEADERS = {"User-Agent": "SUMMIT/0.2 (https://github.com/oakleywall09-cell/Summit; alpine game scenery)"}
MAX_MODELS = int(os.getenv("SUMMIT_DETAIL_MODEL_LIMIT", "100"))
MAX_FILE_BYTES = 24 * 1024 * 1024
KEYWORDS = {
    "branch": 12, "branches": 12, "log": 12, "logs": 12, "wood": 8,
    "stump": 12, "bark": 8, "tree": 7, "pine": 9, "spruce": 9,
    "root": 10, "roots": 10, "twig": 12, "stick": 10, "deadwood": 12,
    "rock": 10, "stone": 10, "boulder": 10, "pebble": 9, "gravel": 8,
    "moss": 8, "grass": 7, "shrub": 10, "bush": 10, "plant": 5,
    "fern": 8, "weed": 7, "leaf": 6, "leaves": 6, "debris": 9,
    "forest": 6, "soil": 7, "dirt": 7, "mud": 8, "snow": 12,
    "ice": 12, "frost": 10, "crack": 4, "dry": 3, "dead": 7,
}
BAD_NAMES = ("chair", "table", "vehicle", "car", "building", "house", "interior",
             "furniture", "shelf", "ukulele", "picture", "pier", "mousetrap",
             "heater", "chest", "crutch", "bucket", "football", "potato",
             "potted", "tropical", "island_tree", "jacaranda", "anthurium",
             "calathea", "pachira", "periwinkle", "quiver_tree", "fire_pit",
             "planter", "picke_dirty", "grass_bermuda", "wild_rooibos", "iceplant")
NATURE_NAMES = ("branch", "twig", "log", "stump", "trunk", "root", "bark",
                "tree", "pine", "spruce", "fir", "rock", "stone", "boulder",
                "pebble", "moss", "grass", "shrub", "bush", "fern", "weed",
                "leaf", "leaves", "debris", "forest", "soil", "dirt", "mud",
                "snow", "ice", "frost", "gravel", "plant", "cliff")

session = requests.Session()
session.headers.update(HEADERS)


def get_json(url):
    response = session.get(url, timeout=45)
    response.raise_for_status()
    return response.json()


def score_asset(slug, info):
    label = (slug + " " + info.get("name", "")).lower()
    if any(word in label for word in BAD_NAMES):
        return -100
    if not any(word in label for word in NATURE_NAMES):
        return -100
    words = " ".join([label, info.get("category", ""), " ".join(info.get("tags", []))]).lower()
    if info.get("type") != 2 or info.get("polycount", 0) > 600000:
        return -100
    return sum(weight for word, weight in KEYWORDS.items()
               if re.search(r"\b" + re.escape(word) + r"\b", words))


def walk_files(node, trail=()):
    if isinstance(node, dict):
        if isinstance(node.get("url"), str):
            yield trail, node
        for key, value in node.items():
            if key == "include" and isinstance(value, dict):
                for filename, entry in value.items():
                    if isinstance(entry, dict) and isinstance(entry.get("url"), str):
                        yield trail + ("include", filename), entry
            elif isinstance(value, (dict, list)):
                yield from walk_files(value, trail + (key,))
    elif isinstance(node, list):
        for index, value in enumerate(node):
            yield from walk_files(value, trail + (str(index),))


def choose_gltf(file_tree):
    choices = []
    for trail, entry in walk_files(file_tree):
        name = unquote(urlparse(entry["url"]).path).lower()
        if name.endswith(".gltf"):
            rank = 0 if "1k" in "/".join(trail).lower() else 1
            choices.append((rank, trail, entry))
    if not choices:
        return None
    choices.sort(key=lambda item: item[0])
    rank, trail, main = choices[0]
    # Poly Haven stores dependencies inside the selected file record
    # (fileWithIncludes.include), not beside it in the parent directory.
    dependencies = main.get("include", {}) if isinstance(main, dict) else {}
    files = {}
    for filename, entry in dependencies.items():
        if isinstance(entry, dict) and entry.get("url"):
            files[filename] = entry
    return main, files


def safe_name(value):
    value = unquote(value).replace("\\", "/").split("/")[-1]
    return re.sub(r"[^A-Za-z0-9._-]+", "_", value) or "asset.bin"


def download_entry(entry, destination):
    url = entry["url"]
    size = int(entry.get("size", 0) or 0)
    if size > MAX_FILE_BYTES:
        raise ValueError(f"file too large ({size} bytes)")
    response = session.get(url, timeout=90, stream=True)
    response.raise_for_status()
    data = bytearray()
    for chunk in response.iter_content(1024 * 256):
        if chunk:
            data.extend(chunk)
            if len(data) > MAX_FILE_BYTES:
                raise ValueError("download exceeded size limit")
    expected = entry.get("md5")
    if expected and hashlib.md5(data).hexdigest().lower() != expected.lower():
        raise ValueError("MD5 mismatch")
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(data)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    assets = get_json(API + "/assets?type=models")
    candidates = [(score_asset(slug, info), slug, info)
                  for slug, info in assets.items() if isinstance(info, dict)]
    candidates = [item for item in candidates if item[0] >= 7]
    candidates.sort(key=lambda item: (-item[0], item[1]))
    manifest = []
    seen = set()
    for score, slug, info in candidates:
        if len(manifest) >= MAX_MODELS:
            break
        try:
            tree = get_json(f"{API}/files/{slug}")
            chosen = choose_gltf(tree)
            if not chosen:
                continue
            main_file, dependencies = chosen
            folder = OUT / slug
            folder.mkdir(parents=True, exist_ok=True)
            main_name = safe_name(urlparse(main_file["url"]).path)
            download_entry(main_file, folder / main_name)
            downloaded_dependencies = set()
            for filename, entry in dependencies.items():
                relative = Path(filename)
                if relative.is_absolute() or ".." in relative.parts:
                    raise ValueError(f"Unsafe dependency path: {filename}")
                download_entry(entry, folder / relative)
                downloaded_dependencies.add(relative.as_posix())
            # Refuse to publish a model whose glTF still points at missing
            # binary buffers or image maps.
            gltf_data = json.loads((folder / main_name).read_text())
            for dependency in gltf_data.get("buffers", []) + gltf_data.get("images", []):
                uri = dependency.get("uri", "")
                if not uri or uri.startswith("data:"):
                    continue
                relative = Path(unquote(uri))
                if relative.is_absolute() or ".." in relative.parts:
                    raise ValueError(f"Unsafe glTF URI: {uri}")
                if not (folder / relative).is_file():
                    raise ValueError(f"Missing glTF dependency: {uri}")
            record = {
                "slug": slug,
                "name": info.get("name", slug),
                "category": info.get("category", ""),
                "tags": info.get("tags", []),
                "polycount": info.get("polycount"),
                "score": score,
                "path": f"./assets/environment/details/{slug}/{main_name}",
                "license": "CC0 1.0",
                "source": f"https://polyhaven.com/a/{slug}"
            }
            manifest.append(record)
            seen.add(slug)
            print(f"[{len(manifest):03d}/{MAX_MODELS}] {slug} ({main_name})")
        except Exception as error:
            print(f"SKIP {slug}: {error}", file=sys.stderr)
    (OUT / "manifest.json").write_text(json.dumps({
        "source": "Poly Haven",
        "license": "CC0 1.0",
        "assets": manifest
    }, indent=2) + "\n")
    print(f"Finished: {len(manifest)} unique CC0 glTF assets downloaded.")
    if len(manifest) < 20:
        raise SystemExit("Too few useful models were downloaded; refusing to publish a thin asset pack.")


if __name__ == "__main__":
    main()
