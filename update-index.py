"""Optional offline index updater. Requires Python 3.8+ and uses only its standard library.

Place a matching kebab-case.html and kebab-case.pdf in HTML and PDF.
Run python3 update-index.py from a terminal. On Windows use py update-index.py.
Adding a guide only requires the two files. You can also add an entry in GUIDES
to set its title, topic, and illustration number, or rearrange the entries.
The updater reads local filenames and HTML metadata. It only writes index.html.
"""
import re
from pathlib import Path
from html import escape, unescape
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
# file stem, title, topic (thinking, strategy, behavior, health, software, engineering, more), artwork (1–24)
GUIDES = [
    ("high-agency", "High Agency", "behavior", 1),
    ("first-principles-thinking", "First Principles Thinking", "thinking", 2),
    ("second-order-thinking", "Second-Order Thinking", "thinking", 3),
    ("game-theory", "Game Theory", "strategy", 4),
    ("learn-faster-and-forget-less", "Learn Faster and Forget Less", "thinking", 5),
    ("machiavelli-and-office-politics", "Machiavelli and Office Politics", "strategy", 6),
    ("claude-consulting", "Think Like a Consultant with Claude", "strategy", 7),
    ("increase-your-aura", "How to Increase Your Aura", "behavior", 8),
    ("the-hidden-psychology-of-addictive-apps", "The Hidden Psychology of Addictive Apps", "behavior", 9),
    ("reverse-type-2-diabetes", "Type 2 Diabetes and Remission", "health", 10),
    ("economics-explained", "Economics Explained", "thinking", 11),
    ("sql-from-zero-to-pro", "SQL from Zero to Pro 2027", "software", 12),
    ("forward-deployed-engineer", "How to Become a Forward Deployed Engineer in 2027", "software", 14),
    ("system-design-playbook", "The System Design Playbook 2027", "software", 15),
    ("dsa-roadmap", "The DSA Roadmap: From Zero to OA Ready for 2027", "software", 16),
    ("fde-interview-playbook", "The FDE Interview Playbook 2027", "software", 17),
    ("how-heat-moves", "How Heat Moves: Three Paths from a Mug to a Spacecraft", "engineering", 13),
    ("thermodynamics", "Where Energy Goes: Four Laws from a Kettle to a Power Plant", "engineering", 18),
    ("fluid-dynamics", "How Fluids Move: Pressure, Friction, and Wakes from a Tap to a Propeller", "engineering", 19),
    ("aerodynamics", "How Wings Hold Up the Sky: Air, Lift, and the Price of Speed", "engineering", 20),
    ("materials-engineering", "Why Things Bend, Stretch, and Snap: Materials from Atoms to Failure", "engineering", 21),
    ("electronics-engineering", "How Circuits Steer Charge: From a Single LED to a Switching Supply", "engineering", 22),
    ("structural-engineering", "Why Structures Stand: Forces, Shapes, and Margins from Joist to Tower", "engineering", 23),
    ("space-engineering", "How Spacecraft Fly: Orbits, Rockets, and Survival in Space", "engineering", 24),
]
TOPICS = {"thinking", "strategy", "behavior", "health", "software", "engineering", "more"}


def display_name(raw, stem):
    title = re.search(r"<title[^>]*>(.*?)</title>", raw, re.I | re.S)
    if title and title.group(1).strip():
        return " ".join(unescape(title.group(1)).split())
    return stem.replace("-", " ").replace("_", " ").title()


def render_card(num, title, topic, art, pages, html_path, pdf_path):
    if topic not in TOPICS or art not in range(1, 25):
        raise ValueError(f"Check topic or illustration for {title!r}")
    caption = f"<span>{pages} page{'s' if pages != 1 else ''}</span>" if pages else ""
    title = escape(title)
    link = lambda f: quote(f.relative_to(ROOT).as_posix())
    read = pdf = ""
    if html_path:
        read = f'<a class="action read" href="{link(html_path)}" aria-label="Read {title}"><span>Read<span class="long"> guide</span></span><svg aria-hidden="true"><use href="#arrow"/></svg></a>'
    if pdf_path:
        pdf = f'<a class="action pdf" href="{link(pdf_path)}" aria-label="Open {title} as a PDF"><svg aria-hidden="true"><use href="#file"/></svg>PDF</a>'
        if not html_path:
            read, pdf = pdf.replace("action pdf", "action read"), ""
    return f'''<article class="{topic}">
 <figure class="cover" aria-hidden="true"><svg viewBox="0 0 600 320"><use href="#plate-{art}"/></svg><span class="serial">{num:02}</span></figure>
 <div class="info"><div class="meta"><span>{topic.capitalize()}</span>{caption}</div><h2>{title}</h2></div>
 <div class="strip">{read}{pdf}</div>
</article>'''


def update():
    index = ROOT / "index.html"
    shell = index.read_text(encoding="utf-8")
    start, end = "<!-- guides start -->", "<!-- guides end -->"
    if shell.count(start) != 1 or shell.count(end) != 1:
        raise ValueError("The shelf markers in index.html are missing or duplicated.")
    source = {}
    for folder, suffix in (("HTML", ".html"), ("PDF", ".pdf")):
        for f in (ROOT / folder).iterdir():
            if not f.is_file() or f.name.startswith(".") or f.suffix.lower() != suffix:
                continue
            source.setdefault(f.stem, {})[folder] = f
    if not source:
        raise ValueError("Could not find any guides. The existing index is unchanged.")
    known = {stem: (title, topic, art) for stem, title, topic, art in GUIDES}
    ordered = [k for k in known if k in source] + sorted(source.keys() - known.keys(), key=str.casefold)
    pages = []
    cards = []
    more = False
    for n, stem in enumerate(ordered, 1):
        doc, pdf = source[stem].get("HTML"), source[stem].get("PDF")
        raw = doc.read_text(encoding="utf-8-sig") if doc else ""
        count = len(re.findall(r"<section\b[^>]*\sdata-page\s*=", raw, re.I))
        title, topic, art = known.get(stem, (display_name(raw, stem), "more", (n-1) % 10 + 1))
        more |= topic == "more"
        cards.append(render_card(n, title, topic, art, count, doc, pdf))
        pages.append(count)
    shell = shell.split(start)[0] + start + "\n" + "\n".join(cards) + "\n" + end + shell.split(end)[1]
    shell = re.sub(r'<span id="count">.*?</span>', f'<span id="count">{len(cards)} guide{"s" if len(cards) != 1 else ""}</span>', shell)
    total = f'{sum(pages)} page{"s" if sum(pages) != 1 else ""}' if all(pages) else 'Offline'
    shell = re.sub(r'<span id="pages">.*?</span>', f'<span id="pages">{total}</span>', shell)
    more_attr = "" if more else ' style="display:none"'
    shell = re.sub(r'<label for="more"[^>]*>', '<label for="more"' + more_attr + '>', shell)
    shell = re.sub(r'<input type="radio" name="topic" id="more"[^>]*>', '<input type="radio" name="topic" id="more"' + ('' if more else ' disabled') + '>', shell)
    temp = ROOT / ".index-new.html"
    temp.write_text(shell, encoding="utf-8")
    temp.replace(index)
    print(f"Indexed {len(cards)} guides in {index}")


if __name__ == "__main__":
    update()
