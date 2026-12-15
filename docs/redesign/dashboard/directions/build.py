"""Build dashboard direction prototypes a.html, b.html, c.html.

Reads the original prototype (../index.html), keeps its data, dialog, menu,
toast and secondary views, then layers each direction's CSS and JS from src/.
Run from anywhere:  python docs/redesign/dashboard/directions/build.py
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / "src"
ORIGINAL = (HERE.parent / "index.html").read_text(encoding="utf-8")

DIRECTIONS = {
    "a": "NetQuest dashboard, open page",
    "b": "NetQuest dashboard, learning path",
    "c": "NetQuest dashboard, study desk",
}


def swap(html, old, new, count=1):
    found = html.count(old)
    if found != count:
        raise SystemExit(f"expected {count} of {old!r}, found {found}")
    return html.replace(old, new)


def build(key, title):
    html = ORIGINAL
    # One folder deeper than the original, so asset paths gain a level.
    html = html.replace("../../../public/pip/", "../../../../public/pip/")
    html = swap(html, "<title>NetQuest dashboard prototype</title>", f"<title>{title}</title>")
    html = swap(html, "<body>", f'<body class="dir dir-{key}">')
    shared = (SRC / "shared.css").read_text(encoding="utf-8")
    css = (SRC / f"{key}.css").read_text(encoding="utf-8")
    html = swap(html, "</style>", f"\n/* ===== Direction {key.upper()} ===== */\n{shared}\n{css}\n</style>")
    js = (SRC / "shared.js").read_text(encoding="utf-8") + "\n" + (SRC / f"{key}.js").read_text(encoding="utf-8")
    html = swap(html, "\nrender();\n</script>", f"\n/* ===== Direction {key.upper()} ===== */\n{js}\nrender();\n</script>")
    (HERE / f"{key}.html").write_text(html, encoding="utf-8")
    print(f"wrote {key}.html ({len(html):,} bytes)")


for k, t in DIRECTIONS.items():
    build(k, t)
