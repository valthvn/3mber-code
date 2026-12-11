"""Bundles art.py + theme.css + role colors from index.css into 3mber-ember.json.

Pipeline inspired by the Nyx theme build; art and styles are original.
Run:
    python3 scripts/theme/build.py
Requires numpy and Pillow (requirements.txt next to this file).
Install the result with: t3 theme set scripts/theme/3mber-ember.json
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))

from art import Sky, build_art_data_url  # noqa: E402

SKY = Sky(width=480, height=270, seed=20261211, speckles=True)


def extract_block(lines, start_idx):
    depth = 0
    inner = []
    for i in range(start_idx, len(lines)):
        line = lines[i]
        depth += line.count("{") - line.count("}")
        if i > start_idx:
            inner.append(line)
        if depth == 0:
            return inner, i
    raise RuntimeError("unbalanced CSS block")


def parse_vars(block_lines):
    text = "\n".join(block_lines)
    return {
        m.group(1): " ".join(m.group(2).split())
        for m in re.finditer(r"(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);", text)
    }


def dark_role_colors(css_path: Path):
    """Resolve theme color roles from the dark token blocks of index.css."""
    lines = css_path.read_text().splitlines()

    root_vars = {}
    for i, line in enumerate(lines):
        if line.strip() == ":root {":
            block, _ = extract_block(lines, i)
            if any("--background:" in x for x in block):
                root_vars = parse_vars(block)
                break

    dark_vars = {}
    for i, line in enumerate(lines):
        if "@variant dark {" in line:
            block, _ = extract_block(lines, i)
            if any("--background:" in x for x in block):
                dark_vars.update(parse_vars(block))

    map_start = next(
        i for i, l in enumerate(lines)
        if l.startswith('html[data-theme-id]:not([data-theme-id=""])')
    )
    map_lines, _ = extract_block(lines, map_start)
    role_to_base = {
        m.group(2): m.group(1)
        for m in re.finditer(
            r"(--[a-zA-Z0-9-]+)\s*:\s*var\((--app-theme-[a-zA-Z0-9-]+)\)",
            "\n".join(map_lines),
        )
    }

    def resolve(var, seen=None):
        seen = seen or set()
        if var in seen:
            return None
        seen.add(var)
        value = dark_vars.get(var) or root_vars.get(var)
        if value is None:
            return None
        ref = re.fullmatch(r"var\((--[a-zA-Z0-9-]+)\)", value.strip())
        return resolve(ref.group(1), seen) if ref else value

    def var_to_role(var):
        parts = var.removeprefix("--app-theme-").split("-")
        return parts[0] + "".join(p.capitalize() for p in parts[1:])

    colors = {}
    for app_var, base_var in role_to_base.items():
        value = resolve(base_var)
        if value is None or "color-mix" in value or "var(" in value:
            continue
        colors[var_to_role(app_var)] = value
    return colors


def main() -> None:
    css = (HERE / "theme.css").read_text()
    css = css.replace("__ART_WIDTH__", str(SKY.width))
    css = css.replace("__ART__", build_art_data_url(SKY))
    theme = {
        "version": 1,
        "name": "Ember",
        "appearance": "dark",
        "colors": dark_role_colors(REPO_ROOT / "apps/web/src/index.css"),
        "css": css,
    }
    out = HERE / "3mber-ember.json"
    out.write_text(json.dumps(theme, indent=2) + "\n")
    print(f"wrote {out} ({out.stat().st_size} bytes, "
          f"{len(theme['colors'])} color roles, css {len(css)} chars)")


if __name__ == "__main__":
    main()
