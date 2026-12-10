"""Render public provider details into HTML so legal pages also work without JS."""
from html import escape
import re

FIELDS = {"providerName", "providerAddress", "supportEmail", "providerContact", "providerAdditionalInformation"}


def render_provider(content, values):
    if set(values) != FIELDS or any(not isinstance(value, str) for value in values.values()):
        raise ValueError("provider.json must contain exactly the documented string fields")
    email = values["supportEmail"]
    if email and not re.fullmatch(r"[^\s<>\"?&#:@]+@[^\s<>\"?&#:@]+\.[^\s<>\"?&#:@]+", email):
        raise ValueError("supportEmail must be an email address, without a mailto: prefix")

    def replace(match):
        key = match[2]
        if key not in FIELDS:
            raise ValueError(f"Unknown provider field: {key}")
        value = values[key].strip()
        if not value:
            return match[0]  # Keep the visible, documented draft placeholder.
        opening = match[1].replace('class="placeholder"', 'class="provider-value"')
        rendered = "<br />".join(escape(line) for line in value.splitlines())
        if key == "supportEmail":
            rendered = f'<a href="mailto:{escape(value, quote=True)}">{escape(value)}</a>'
        return f"{opening}{rendered}</p>"

    return re.sub(r'(<p\b[^>]*\bdata-provider="([^"]+)"[^>]*>).*?</p>', replace, content, flags=re.S)
