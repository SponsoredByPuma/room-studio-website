"""Validate complete static translations before publishing either language."""
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from localization import localize, language_controls
from provider import FIELDS, render_provider


class LocalizationTests(unittest.TestCase):
    def test_every_source_page_has_complete_english_copy(self):
        catalog = json.loads((ROOT / "locales/en.json").read_text())
        for page in ROOT.glob("*.html"):
            with self.subTest(page=page.name):
                translated = localize(page.read_text(), catalog)
                self.assertIn('<html lang="en">', translated)
                self.assertNotIn('href="assets/', translated)
                self.assertNotIn('src="assets/', translated)
                for language, content in [("de", page.read_text()), ("en", translated)]:
                    rendered = language_controls(content, page.name, language)
                    self.assertEqual(rendered.count('aria-current="true"'), 1)
                    self.assertIn(f'data-language="{language}" aria-label=', rendered)

    def test_new_copy_must_be_translated(self):
        for html in ['<p>Neuer Text</p>', '<img alt="Neues Bild">',
                     '<meta name="description" content="Neue Beschreibung">']:
            with self.subTest(html=html), self.assertRaisesRegex(ValueError, "Missing English translation"):
                localize(html, {})

    def test_html_is_preserved_and_translation_is_plain_text(self):
        html = '<html lang="de"><p> Hallo\n Welt </p><a title="Hilfe" href="support.html#kontakt">↗</a><script>const x = "Deutsch";</script></html>'
        result = localize(html, {"Hallo Welt": "Hello & <world>", "Hilfe": 'Help "now"'})
        self.assertIn('<p> Hello &amp; &lt;world&gt; </p>', result)
        self.assertIn('title="Help &quot;now&quot;" href="support.html#kontakt"', result)
        self.assertIn('<script>const x = "Deutsch";</script>', result)

    def test_shared_provider_data_is_inserted_after_translation(self):
        catalog = json.loads((ROOT / "locales/en.json").read_text())
        provider = dict.fromkeys(FIELDS, "")
        provider["providerName"] = "Example & Co."
        provider["supportEmail"] = "support@example.org"
        page = localize((ROOT / "impressum.html").read_text(), catalog)
        result = render_provider(page, provider)
        self.assertIn('Example &amp; Co.', result)
        self.assertIn('<a href="mailto:support@example.org">support@example.org</a>', result)
        self.assertIn('[Street, building number, postal code, city, country]', result)


if __name__ == "__main__":
    unittest.main()
