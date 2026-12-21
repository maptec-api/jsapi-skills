#!/usr/bin/env python3
"""Validate jsapi-skills structure and public-facing guardrails."""

from __future__ import annotations

import re
import sys
from pathlib import Path


REQUIRED_SKILL_SECTIONS = [
    "安装接入",
    "鉴权",
    "功能列表",
    "能力路由",
    "强约束",
    "输出要求",
]

REQUIRED_README_SECTIONS = [
    "简介",
    "功能列表",
    "安装 Skill",
    "如何被 Agent 使用",
]

REAL_KEY_PATTERNS = [
    re.compile(r"Maptec\.apiKey\s*=\s*[\"'](?!YOUR_|<你的|YOUR_MAPTEC_KEY)[A-Za-z0-9_-]{16,}[\"']"),
    re.compile(r"Authorization:\s*Bearer\s+(?!\$MAPTEC_JSAPI_KEY)[A-Za-z0-9._-]{16,}"),
]

REQUIRED_CAPABILITY_REFERENCES = {
    "references/model-overlay.md": ["Maptec.ModelOverlay", "Maptec.ModelInstanceOverlay"],
    "references/text-overlay.md": ["Maptec.TextOverlay", "getItem"],
    "references/print-screen.md": ["map.printScreen", "returnType"],
    "references/icon-overlay.md": ["Maptec.IconOverlay", "getClusterExpansionZoom"],
    "references/circle-effects.md": [
        "Maptec.CircleOverlayType.Wave",
        "Maptec.CircleOverlayType.RadarScan",
        "enableCluster",
    ],
    "references/map-labels.md": ["map.language", "showLabels", "map.setLabelsVisible"],
    "references/overlay-manager.md": [
        "map.overlayManager",
        "getOverlayById",
        "removeAll",
    ],
    "references/query-rendered-features.md": [
        "map.queryRenderedFeatures",
        "map.pick",
        "updateItem",
        "overlays",
        "layers",
    ],
    "references/visualization-overlays.md": [
        "Maptec.PrismOverlay",
        "Maptec.HeatmapOverlay",
        "Maptec.Heatmap3DOverlay",
        "Maptec.HexagonOverlay",
        "Maptec.MaskOverlay",
        "Maptec.WallOverlay",
    ],
    "references/overlay-advanced.md": [
        "Maptec.PointOverlay",
        "Maptec.PulseLinkOverlay",
        "Maptec.Polyline3DOverlay",
    ],
    "references/custom-layer.md": [
        "map.addCustomLayer",
        "map.removeCustomLayer",
        "Maptec.MercatorCoordinate",
    ],
    "references/3d-scene.md": [
        "GLTFExporter",
        "Maptec.ModelOverlay",
        "ModelInstanceOverlay",
        "map.pick",
        "references/model-overlay.md",
    ],
    "references/map-style.md": ["traffic_dark", "traffic_light"],
}

THREE_D_SCENE_CROSS_LINKS = {
    "references/model-overlay.md": ["references/3d-scene.md"],
    "references/custom-layer.md": ["references/3d-scene.md"],
    "references/3d-scene.md": ["references/model-overlay.md"],
}

DEMO_REFERENCE_SNIPPETS = {
    "examples/3d-scene-logistics/src/scene-builders.js": ["GLTFExporter"],
    "examples/3d-scene-logistics/src/park.js": [
        "ModelOverlay",
        "ModelInstanceOverlay",
        ".pick(",
    ],
}


def line_of(text: str, index: int) -> int:
    return text.count("\n", 0, index) + 1


def check_frontmatter(skill_md: Path, text: str) -> list[str]:
    findings: list[str] = []
    if not text.startswith("---\n"):
        return [f"{skill_md}:1: missing YAML frontmatter"]

    end = text.find("\n---", 4)
    if end == -1:
        return [f"{skill_md}:1: malformed YAML frontmatter"]

    frontmatter = text[4:end]
    if not re.search(r"^name:\s*jsapi-skills$", frontmatter, re.M):
        findings.append(f"{skill_md}:1: missing or invalid name")
    if not re.search(r"^description:\s*.{40,}$", frontmatter, re.M):
        findings.append(f"{skill_md}:1: missing or too-short description")
    return findings


def find_reference_links(text: str) -> set[str]:
    return set(re.findall(r"references/[A-Za-z0-9_.-]+\.md", text))


def check_skill_md(skill_dir: Path) -> list[str]:
    findings: list[str] = []
    skill_md = skill_dir / "SKILL.md"
    if not skill_md.exists():
        return [f"{skill_md}: missing SKILL.md"]

    text = skill_md.read_text(encoding="utf-8", errors="ignore")
    findings.extend(check_frontmatter(skill_md, text))

    for section in REQUIRED_SKILL_SECTIONS:
        if f"## {section}" not in text:
            findings.append(f"{skill_md}:1: missing section '## {section}'")

    for required in ["不要发明", "需确认", "[lng, lat]", "MAPTEC_JSAPI_KEY"]:
        if required not in text:
            findings.append(f"{skill_md}:1: missing required guardrail '{required}'")

    for ref in find_reference_links(text):
        if not (skill_dir / ref).exists():
            findings.append(f"{skill_md}:1: missing referenced file {ref}")

    return findings


def check_readme(skill_dir: Path) -> list[str]:
    findings: list[str] = []
    readme = skill_dir / "README.md"
    if not readme.exists():
        return [f"{readme}: missing README.md"]

    text = readme.read_text(encoding="utf-8", errors="ignore")
    for section in REQUIRED_README_SECTIONS:
        if f"## {section}" not in text:
            findings.append(f"{readme}:1: missing section '## {section}'")

    for ref in find_reference_links(text):
        if not (skill_dir / ref).exists():
            findings.append(f"{readme}:1: missing referenced file {ref}")

    return findings


def check_references(skill_dir: Path) -> list[str]:
    findings: list[str] = []
    refs_dir = skill_dir / "references"
    if not refs_dir.exists():
        return [f"{refs_dir}: missing references directory"]

    refs = sorted(refs_dir.glob("*.md"))
    if not refs:
        return [f"{refs_dir}: no reference files"]

    for ref in refs:
        text = ref.read_text(encoding="utf-8", errors="ignore")
        if "## Agent 规则" not in text and "## Agent Rules" not in text:
            findings.append(f"{ref}:1: missing Agent 规则 section")
        if "TODO" in text:
            findings.append(f"{ref}:1: unresolved TODO")
        for linked_ref in find_reference_links(text):
            if not (skill_dir / linked_ref).exists():
                findings.append(f"{ref}:1: missing referenced file {linked_ref}")

    return findings


def check_3d_scene_cross_links(skill_dir: Path) -> list[str]:
    findings: list[str] = []
    for reference, required_links in THREE_D_SCENE_CROSS_LINKS.items():
        reference_path = skill_dir / reference
        if not reference_path.exists():
            findings.append(f"{reference_path}: missing file for 3d-scene cross-link check")
            continue
        text = reference_path.read_text(encoding="utf-8", errors="ignore")
        for link in required_links:
            if link not in text:
                findings.append(
                    f"{reference_path}:1: missing cross-link '{link}' for 3d-scene"
                )
    return findings


def check_3d_scene_demo(skill_dir: Path) -> list[str]:
    """Repo-only dev fixture; not published in npm `files` or install copies."""
    findings: list[str] = []
    demo_dir = skill_dir / "examples" / "3d-scene-logistics"
    if not demo_dir.is_dir():
        findings.append(f"{demo_dir}: missing 3d-scene logistics demo directory")
        return findings

    package_json = demo_dir / "package.json"
    if not package_json.exists():
        findings.append(f"{package_json}: missing demo package.json")

    for relative, snippets in DEMO_REFERENCE_SNIPPETS.items():
        path = skill_dir / relative
        if not path.exists():
            findings.append(f"{path}: missing demo entry file")
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        for snippet in snippets:
            if snippet not in text:
                findings.append(f"{path}:1: demo missing expected snippet '{snippet}'")

    scene_ref = skill_dir / "references" / "3d-scene.md"
    if scene_ref.exists():
        scene_text = scene_ref.read_text(encoding="utf-8", errors="ignore")
        if "examples/3d-scene-logistics/" not in scene_text:
            findings.append(
                f"{scene_ref}:1: missing pointer to examples/3d-scene-logistics/"
            )

    return findings


def check_capability_coverage(skill_dir: Path) -> list[str]:
    findings: list[str] = []
    skill_text = (skill_dir / "SKILL.md").read_text(
        encoding="utf-8", errors="ignore"
    )
    routed_references = find_reference_links(skill_text)

    for reference, required_apis in REQUIRED_CAPABILITY_REFERENCES.items():
        if reference not in routed_references:
            findings.append(
                f"{skill_dir / 'SKILL.md'}:1: capability reference is not routed: {reference}"
            )
            continue

        reference_path = skill_dir / reference
        if not reference_path.exists():
            continue

        reference_text = reference_path.read_text(
            encoding="utf-8", errors="ignore"
        )
        for api in required_apis:
            if api not in reference_text:
                findings.append(
                    f"{reference_path}:1: missing required capability API '{api}'"
                )

    return findings


def check_key_leaks(skill_dir: Path) -> list[str]:
    findings: list[str] = []
    for path in sorted(skill_dir.rglob("*")):
        if ".git" in path.parts or "node_modules" in path.parts or not path.is_file():
            continue
        if path.suffix not in {".md", ".yaml", ".yml", ".py", ".js", ".ts", ".html"}:
            continue

        text = path.read_text(encoding="utf-8", errors="ignore")
        for pattern in REAL_KEY_PATTERNS:
            for match in pattern.finditer(text):
                findings.append(f"{path}:{line_of(text, match.start())}: possible real key or bearer token")
    return findings


def main(argv: list[str]) -> int:
    skill_dir = Path(argv[1]) if len(argv) > 1 else Path.cwd()
    if not skill_dir.exists():
        print(f"ERROR: {skill_dir} does not exist")
        return 2

    findings: list[str] = []
    findings.extend(check_skill_md(skill_dir))
    findings.extend(check_readme(skill_dir))
    findings.extend(check_references(skill_dir))
    findings.extend(check_capability_coverage(skill_dir))
    findings.extend(check_3d_scene_cross_links(skill_dir))
    findings.extend(check_3d_scene_demo(skill_dir))
    findings.extend(check_key_leaks(skill_dir))

    if findings:
        for finding in findings:
            print(finding)
        return 1

    print("OK: jsapi-skills passes validation")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
