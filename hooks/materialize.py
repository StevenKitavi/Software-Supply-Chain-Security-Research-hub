"""Build a Material nav, keep existing permalinks, and restore the landing page."""

from __future__ import annotations

import os
import posixpath
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKIP_ROOT = {"index.md", "README.md", "CONTRIBUTING.md", "SECURITY.md"}
LEGACY_DEVSECOPS = {
    "pipeline.md",
    "scanning.md",
    "artifacts.md",
    "infrastructure.md",
    "source-and-repo.md",
}
GITHUB_ACTIONS_PAGES = (
    ("Overview", "devsecops/github-actions-overview.md"),
    ("Sample DevSecOps Pipeline", "devsecops/sample-devsecops-pipeline.md"),
)
GITHUB_ACTIONS_FILES = {Path(rel).name for _, rel in GITHUB_ACTIONS_PAGES}


def _front_matter(path: Path) -> str:
    text = path.read_text(encoding="utf-8", errors="replace")
    if not text.startswith("---"):
        return ""
    end = text.find("\n---", 3)
    if end == -1:
        return ""
    return text[3:end]


def _meta(path: Path) -> tuple[str, int, str]:
    fm = _front_matter(path)
    title = path.stem.replace("-", " ").replace("_", " ")
    order = 1000
    permalink = ""
    match = re.search(r'(?m)^title:\s*"?(.*?)"?\s*$', fm)
    if match:
        title = match.group(1).strip().strip('"')
    match = re.search(r"(?m)^nav_order:\s*(\d+)\s*$", fm)
    if match:
        order = int(match.group(1))
    match = re.search(r'(?m)^permalink:\s*"?(/[^"\s]*)"?\s*$', fm)
    if match:
        permalink = match.group(1).strip().strip('"')
    return title, order, permalink


def _natural_url(src_uri: str) -> str:
    parent, filename = posixpath.split(src_uri)
    stem = posixpath.splitext(filename)[0]
    if stem in ("README", "index"):
        return f"{parent}/" if parent else ""
    return posixpath.join(parent, stem) + "/"


def _apply_permalink(file) -> bool:
    """Point the built page at its Jekyll permalink. Return False to drop the file."""
    permalink = _meta(Path(file.abs_src_path))[2]
    if not permalink:
        return True
    target = permalink.strip("/")
    wanted = f"{target}/" if target else ""
    if wanted == _natural_url(file.src_uri):
        return True
    if wanted == "":
        return False
    file.dest_uri = posixpath.join(target, "index.html")
    file.url = wanted
    file.abs_dest_path = os.path.normpath(os.path.join(file.dest_dir, file.dest_uri))
    return True


def _pages_in(directory: Path) -> tuple[str | None, list[tuple[int, str, str]]]:
    index = None
    pages = []
    if not directory.is_dir():
        return None, []
    for path in directory.glob("*.md"):
        if path.name.startswith("#"):
            continue
        rel = path.relative_to(ROOT).as_posix()
        title, order, _ = _meta(path)
        if path.name in ("README.md", "index.md"):
            index = rel
            continue
        pages.append((order, title, rel))
    pages.sort(key=lambda item: (item[0], item[1].lower()))
    return index, pages


def _section(directory: Path, title: str, *, legacy: set[str] | None = None) -> dict:
    legacy = legacy or set()
    index, pages = _pages_in(directory)
    children = []
    if index:
        children.append({"Overview": index})
    kept = []
    legacy_pages = []
    for order, page_title, rel in pages:
        name = Path(rel).name
        if name in GITHUB_ACTIONS_FILES:
            continue
        if name in legacy:
            legacy_pages.append((order, page_title, rel))
        else:
            kept.append((order, page_title, rel))
    for _, page_title, rel in kept:
        children.append({page_title: rel})
    subsections = []
    for sub in directory.iterdir():
        if not sub.is_dir() or sub.name.startswith("."):
            continue
        index_file = sub / "README.md" if (sub / "README.md").exists() else sub / "index.md"
        if index_file.exists():
            sub_title, sub_order, _ = _meta(index_file)
        else:
            sub_title, sub_order = sub.name.replace("-", " ").title(), 1000
        subsections.append((sub_order, sub_title, sub))
    early = []
    late = []
    for sub_order, sub_title, sub in sorted(subsections, key=lambda item: (item[0], item[1].lower())):
        section = _section(sub, sub_title)
        # nav_order 50 and above stays under the GitHub Actions section.
        if sub_order >= 50:
            late.append(section)
        else:
            early.append(section)
    children.extend(early)
    if legacy_pages:
        github_actions = [{title: rel} for title, rel in GITHUB_ACTIONS_PAGES]
        github_actions.extend({page_title: rel} for _, page_title, rel in legacy_pages)
        children.append({"Practical DevSecOps with GitHub Actions": github_actions})
    children.extend(late)
    return {title: children}


def build_nav() -> list:
    supply = [
        {"Overview": "supply-chain.md"},
        _section(ROOT / "threats", "Threat Analysis"),
        _section(ROOT / "mitigations", "Mitigations"),
        _section(ROOT / "assessments", "Assessments"),
        _section(ROOT / "docs", "Documentation"),
        _section(ROOT / "experiments", "Experiments"),
        {"Changelog": "CHANGELOG.md"},
    ]
    return [
        {"Software Supply Chain": supply},
        _section(ROOT / "kubernetes-security", "Kubernetes Security"),
        _section(ROOT / "devsecops", "DevSecOps", legacy=LEGACY_DEVSECOPS),
        {"Container Security": "container-security.md"},
        {"SCA": "sca.md"},
        {"SAST": "sast.md"},
        {"Threat Modelling": "threat-modelling.md"},
    ]


def on_config(config):
    config["nav"] = build_nav()
    return config


def on_files(files, config):
    drop = []
    for file in files:
        if not file.is_documentation_page():
            continue
        name = posixpath.basename(file.src_uri)
        if name.startswith("#") or file.src_uri in SKIP_ROOT:
            drop.append(file)
            continue
        if not _apply_permalink(file):
            drop.append(file)
    for file in drop:
        files.remove(file)
    return files


def on_post_build(config):
    home = ROOT / "portal" / "home.html"
    if not home.exists():
        return
    target = Path(config["site_dir"]) / "index.html"
    shutil.copyfile(home, target)
