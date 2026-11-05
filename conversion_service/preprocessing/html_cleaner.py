"""
HTML Cleaner and CSS inliner.
Strips unsafe/tracking tags and inlines critical CSS affecting visual formatting
(bold, italics, alignment, tables, borders) so Pandoc can accurately reproduce structure.
"""
import re
from typing import Tuple, List
from bs4 import BeautifulSoup, Tag


def clean_and_inline_html(html_content: str) -> Tuple[str, List[str]]:
    """
    Cleans HTML and inlines critical CSS.
    Returns (cleaned_html, list_of_sanitization_warnings).
    """
    warnings: List[str] = []
    soup = BeautifulSoup(html_content, "html.parser")

    # 1. Strip dangerous and tracking tags
    tags_to_remove = ["script", "noscript", "iframe", "embed", "object", "canvas"]
    for tag_name in tags_to_remove:
        found_tags = soup.find_all(tag_name)
        if found_tags:
            warnings.append(f"Stripped {len(found_tags)} <{tag_name}> tag(s)")
            for t in found_tags:
                t.decompose()

    # 2. Strip tracking 1x1 pixel images
    for img in soup.find_all("img"):
        w = img.get("width")
        h = img.get("height")
        src = img.get("src", "")
        if (w in ("0", "1") and h in ("0", "1")) or "pixel" in src.lower() or "tracker" in src.lower():
            warnings.append("Stripped 1x1 tracking image")
            img.decompose()

    # 3. Strip inline event handlers
    event_pattern = re.compile(r"^on[a-z]+", re.IGNORECASE)
    for tag in soup.find_all(True):
        attrs_to_remove = [attr for attr in tag.attrs if event_pattern.match(attr)]
        for attr in attrs_to_remove:
            del tag.attrs[attr]

    # 4. Parse simple CSS rules from <style> tags and inline them
    css_rules: dict[str, dict[str, str]] = {}
    for style_tag in soup.find_all("style"):
        style_text = style_tag.string or ""
        # Match selector { declaration }
        rule_matches = re.findall(r"([^{]+)\{([^}]+)\}", style_text)
        for selector, decls in rule_matches:
            selector = selector.strip()
            # Split declarations
            decl_dict = {}
            for item in decls.split(";"):
                if ":" in item:
                    k, v = item.split(":", 1)
                    prop = k.strip().lower()
                    val = v.strip().lower()
                    # Only keep critical layout/formatting rules
                    if prop in (
                        "font-weight",
                        "font-style",
                        "text-decoration",
                        "text-align",
                        "color",
                        "background-color",
                        "border",
                        "border-collapse",
                        "width",
                        "font-size",
                    ):
                        decl_dict[prop] = val
            if decl_dict and not selector.startswith("@"):
                css_rules[selector] = decl_dict

    # Apply parsed CSS rules to matching elements
    for selector, styles in css_rules.items():
        try:
            matches = soup.select(selector)
            for el in matches:
                existing_style = el.get("style", "")
                existing_rules = {}
                if existing_style:
                    for rule in existing_style.split(";"):
                        if ":" in rule:
                            k, v = rule.split(":", 1)
                            existing_rules[k.strip().lower()] = v.strip()
                # Merge (existing inline style takes precedence)
                for k, v in styles.items():
                    if k not in existing_rules:
                        existing_rules[k] = v
                merged_style = "; ".join(f"{k}: {v}" for k, v in existing_rules.items())
                el["style"] = merged_style
        except Exception:
            pass

    # 5. Ensure semantic tags for bold, italic, underline, alignment
    for el in soup.find_all(True):
        style = el.get("style", "").lower()
        if not style:
            continue

        # Convert text-align to align attribute for pandoc compatibility
        align_match = re.search(r"text-align:\s*(center|right|justify|left)", style)
        if align_match and el.name in ("p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "td", "th"):
            el["align"] = align_match.group(1)

        # Ensure table borders are explicit so Pandoc renders real tables
        if el.name == "table":
            if "border" not in el.attrs:
                el["border"] = "1"
            el["style"] = "border-collapse: collapse; " + el.get("style", "")

    # Return prettified or clean string
    return str(soup), warnings
