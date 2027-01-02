"""Run python3 _scripts/navigation.py after adding articles or lessons."""
from pathlib import Path
import html
import json
import re

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://nixkube.com"
LEARN = ("Learn", "/docs/index.html")
TOOLS = ("Tools", "/index.html#tools")
DOMAINS = {"linux": "Linux", "kubernetes": "Kubernetes"}
LABELS = {
    "about": "About", "ai-infrastructure": "AI Infrastructure",
    "ai-copilot": "AI Copilot", "incident-analyzer": "Incident Analyzer",
    "privacy": "Privacy policy", "kubernetes-components": "Visual Learning",
    "kubernetes-architecture": "Visual Architecture",
    "linux-file-permissions": "File Permissions",
    "kubernetes-crashloopbackoff": "CrashLoopBackOff",
    "rhel-cheatsheet": "Linux Cheat Sheet", "kubectl-cheatsheet": "Kubectl Cheat Sheet",
    "slo-calculator": "SLO Calculator",
}


def trail(path, source):
    if path == Path("index.html"):
        return []
    items = [("Home", "/")]
    if path.parent.name in ("docs", "learn", "guides"):
        items.append(LEARN)
        if path.name == "index.html":
            return items
        key = path.stem.split("-")[0]
        if key in DOMAINS:
            items.append((DOMAINS[key], f"/docs/{key}.html"))
            if path.parent.name == "docs":
                return items
        elif key == "github":
            items.append(("DevOps", "/docs/index.html#devops"))
    elif path.parent.name == "tools":
        items.append(TOOLS)
    label = LABELS.get(path.stem)
    if not label:
        title = re.search(r"<h1[^>]*>(.*?)</h1>", source, re.S)[1]
        label = html.unescape(re.sub("<[^>]+>", "", title)).strip()
    return items + [(label, "/" + path.as_posix())]


def breadcrumbs(items, source):
    if not items:
        return ""
    rows = ['    <nav class="container breadcrumbs" aria-label="Breadcrumb">', '      <ol>']
    data = []
    for position, (name, url) in enumerate(items, 1):
        escaped = html.escape(name, quote=False)
        entry = {"@type": "ListItem", "position": position, "name": name}
        if position == len(items):
            rows.append(f'        <li aria-current="page">{escaped}</li>')
        else:
            rows.append(f'        <li><a href="{url}">{escaped}</a></li>')
            entry["item"] = SITE + url
        data.append(entry)
    rows.extend(["      </ol>", "    </nav>"])
    if 'content="noindex' not in source:
        schema = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": data}
        encoded = json.dumps(schema, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
        rows.append(f'    <script type="application/ld+json" id="breadcrumb-data">{encoded}</script>')
    return "\n" + "\n".join(rows)


def navigation():
    pages = [*ROOT.glob("*.html")]
    for folder in ("guides", "docs", "learn", "tools"):
        pages.extend((ROOT / folder).glob("*.html"))
    header = (ROOT / "_scripts/header.inc").read_text().rstrip()
    for page in pages:
        source = page.read_text()
        path = page.relative_to(ROOT)
        items = trail(path, source)
        # Existing root-page scripts use relative href selectors.
        markup = header
        if page.parent == ROOT:
            markup = re.sub(r'href="/([a-z-]+\.html)"', r'href="\1"', markup)
        if path.name == "index.html" and page.parent == ROOT:
            markup = markup.replace('/index.html#', '#').replace('href="/"', 'href="#top"')
        block = markup + breadcrumbs(items, source)
        result, count = re.subn(
            r'    <header class="site-header">.*?</header>'
            r'(?:\s*<nav class="container breadcrumbs".*?</nav>)?'
            r'(?:\s*<script type="application/ld\+json" id="breadcrumb-data">.*?</script>)?',
            lambda _: block, source, count=1, flags=re.S)
        if not count:
            raise ValueError(f"Missing header in {page}")
        if result != source:
            page.write_text(result)


def counts():
    def articles(key):
        source = (ROOT / f"docs/{key}.html").read_text()
        return len(set(re.findall(r'href="../guides/([^"]+\.html)"', source)))
    lessons = (ROOT / "learn/kubernetes-components.html").read_text().count(" data-scene=")
    values = {"linux": articles("linux"), "kubernetes": articles("kubernetes"), "concepts": lessons}
    for name in ("index", "kubernetes"):
        page = ROOT / f"docs/{name}.html"
        source = page.read_text()
        result = re.sub(r'(data-count="(\w+)">)\d+', lambda m: m[1] + str(values[m[2]]), source)
        if result != source:
            page.write_text(result)


if __name__ == "__main__":
    navigation()
    counts()
