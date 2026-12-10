"""Build complete static English pages from German HTML and a checked catalog."""
from html import escape
from html.parser import HTMLParser
import re


def normalize(text):
    return " ".join(text.split())


class EnglishPage(HTMLParser):
    def __init__(self, catalog):
        super().__init__(convert_charrefs=True)
        self.catalog = catalog
        self.output = []
        self.raw = False

    def translated(self, text):
        key = normalize(text)
        if not any(char.isalpha() for char in key):
            return text
        if not self.catalog.get(key):
            raise ValueError(f"Missing English translation: {key}")
        return self.catalog[key]

    def tag(self, tag, attrs, ending):
        values = dict(attrs)
        translated_attrs = {"aria-label", "alt", "title"}
        if tag == "meta" and (values.get("name") == "description" or
                              values.get("property") in {"og:title", "og:description"}):
            translated_attrs.add("content")
        rendered = []
        for key, value in attrs:
            if value is None:
                rendered.append(key)
                continue
            if tag == "html" and key == "lang":
                value = "en"
            elif key in translated_attrs:
                value = self.translated(value)
            elif tag == "meta" and values.get("property") == "og:image" and key == "content":
                value = value.replace("/social-preview.png", "/social-preview-en.png")
            elif key in {"href", "src"} and value.startswith("assets/"):
                value = "../" + value
            rendered.append(f'{key}="{escape(value, quote=True)}"')
        self.output.append("<" + tag + (" " if rendered else "") + " ".join(rendered) + ending)

    def handle_starttag(self, tag, attrs):
        self.tag(tag, attrs, ">")
        if tag in {"script", "style"}:
            self.raw = True

    def handle_startendtag(self, tag, attrs):
        self.tag(tag, attrs, " />")

    def handle_endtag(self, tag):
        self.output.append(f"</{tag}>")
        if tag in {"script", "style"}:
            self.raw = False

    def handle_data(self, data):
        if self.raw or not data.strip():
            self.output.append(data)
            return
        leading = re.match(r"\s*", data)[0]
        trailing = re.search(r"\s*$", data)[0]
        self.output.append(leading + escape(self.translated(data.strip()), quote=False) + trailing)

    def handle_comment(self, text):
        self.output.append(f"<!--{text}-->")

    def handle_decl(self, text):
        self.output.append(f"<!{text}>")


def localize(content, catalog):
    parser = EnglishPage(catalog)
    parser.feed(content)
    parser.close()
    return "".join(parser.output)


def language_controls(content, page, language):
    german = page if language == "de" else "../" + page
    english = "en/" + page if language == "de" else page
    links = []
    for lang, label, url in [("de", "Deutsch", german), ("en", "English", english)]:
        current = ' aria-current="true"' if lang == language else ""
        links.append(f'<a href="{url}" lang="{lang}" hreflang="{lang}" '
                     f'data-language="{lang}" aria-label="{label}"{current}>{lang.upper()}</a>')
    label = "Sprache wählen" if language == "de" else "Choose language"
    switch = f'<div class="language-switch" role="group" aria-label="{label}">' + "".join(links) + "</div>"
    if content.count("<!-- LANGUAGE_SWITCH -->") != 1:
        raise ValueError(f"{page}: expected one language switch placeholder")
    content = content.replace("<!-- LANGUAGE_SWITCH -->", switch)
    alternates = (f'  <link rel="alternate" hreflang="de" href="{german}" />\n'
                  f'    <link rel="alternate" hreflang="en" href="{english}" />\n'
                  f'    <link rel="alternate" hreflang="x-default" href="{german}" />\n'
                  f'    <meta property="og:locale" content="{"de_DE" if language == "de" else "en_GB"}" />\n')
    return content.replace("</head>", alternates + "  </head>")
