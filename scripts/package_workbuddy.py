#!/usr/bin/env python3
"""Build the standalone WorkBuddy skill ZIP from the shared source."""

import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parent.parent


def main():
    package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    source = (ROOT / "SKILL.md").read_text(encoding="utf-8")
    match = re.match(r"\A---\n(.*?)\n---\n", source, re.S)
    if not match:
        raise ValueError("SKILL.md is missing YAML frontmatter")
    name = re.search(r"^name:\s*([a-z0-9-]+)\s*$", match[1], re.M).group(1)
    fields = {
        "name": name,
        "display_name": "Maptec JSAPI 地图开发",
        "display_name_en": "Maptec JSAPI Development",
        "description": "当用户需要使用 Maptec JSAPI 创建地图应用、添加覆盖物、检索地点或展示路线时使用，提供 API 选型、参数约束、代码生成和生命周期清理指导。",
        "description_zh": "使用 Maptec JSAPI 开发地图应用，支持地图加载、交互、覆盖物、可视化、地点检索和路线展示。",
        "description_en": "Build map applications with Maptec JSAPI, including map setup, interactions, overlays, visualization, place search, and route display.",
        "version": package["version"],
        "author": "云图知行",
        "examples_zh": ["生成一个以新加坡为中心的地图页面。", "在地图上批量展示站点图标，并启用点聚合。", "搜索乌节路附近的咖啡馆，并将结果标注在地图上。"],
        "examples_en": ["Create a map page centered on Singapore.", "Display station icons on a map with clustering enabled.", "Search for cafes near Orchard Road and mark the results on a map."],
    }
    # JSON-quoted strings are valid YAML scalars and preserve Unicode safely.
    lines = []
    for key, value in fields.items():
        if isinstance(value, list):
            lines.append(f"{key}:")
            lines.extend(f"  - {json.dumps(item, ensure_ascii=False)}" for item in value)
        else:
            lines.append(f"{key}: {json.dumps(value, ensure_ascii=False)}")
    skill = "---\n" + "\n".join(lines) + "\n---\n" + source[match.end():]
    files = {f"{name}/SKILL.md": skill.encode("utf-8")}
    for path in sorted((ROOT / "references").glob("*.md")):
        files[f"{name}/references/{path.name}"] = path.read_bytes()
    files[f"{name}/LICENSE"] = (ROOT / "LICENSE").read_bytes()
    for ref in set(re.findall(r"references/[A-Za-z0-9_.-]+\.md", skill)):
        if f"{name}/{ref}" not in files:
            raise ValueError(f"Missing packaged reference: {ref}")

    output = ROOT / "dist" / f"jsapi-skills-workbuddy-{package['version']}.zip"
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
        for filename, data in files.items():
            archive.writestr(filename, data)
    # Verify the actual archive, including content integrity and layout.
    with ZipFile(output) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist()) == set(files)
        for filename, data in files.items():
            assert archive.read(filename) == data
    print(f"Created: {output} ({len(files)} files, {output.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
