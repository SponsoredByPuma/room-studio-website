"""Public legal/contact data must survive disabled JavaScript and remain plain text."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from provider import FIELDS, render_provider


class ProviderRenderingTests(unittest.TestCase):
    def setUp(self):
        self.values = dict.fromkeys(FIELDS, "")

    def test_unset_data_keeps_visible_placeholders(self):
        html = '<p class="placeholder" data-provider="supportEmail">[Kontakt fehlt]</p>'
        self.assertEqual(render_provider(html, self.values), html)

    def test_provider_text_is_escaped_and_address_lines_survive(self):
        self.values["providerAddress"] = 'Example & Co.\n<script>alert("x")</script>'
        html = '<p data-provider="providerAddress" class="placeholder">[Anschrift]</p>'
        rendered = render_provider(html, self.values)
        self.assertIn('class="provider-value"', rendered)
        self.assertIn('Example &amp; Co.<br />&lt;script&gt;', rendered)
        self.assertNotIn('<script>', rendered)

    def test_email_is_a_static_link_on_every_contact_page(self):
        self.values["supportEmail"] = "support@example.org"
        for name in ["support", "impressum", "datenschutz"]:
            html = (Path(__file__).resolve().parents[1] / f"{name}.html").read_text()
            self.assertIn('<a href="mailto:support@example.org">support@example.org</a>',
                          render_provider(html, self.values))

    def test_invalid_fields_or_mail_links_fail_before_publishing(self):
        for email in ["mailto:a@example.org", 'a@example.org?bcc=someone@example.org', "a@b.org\n"]:
            with self.subTest(email=email):
                self.values["supportEmail"] = email
                with self.assertRaises(ValueError):
                    render_provider("", self.values)
        with self.assertRaises(ValueError):
            render_provider("", {"providerName": "Wrong structure"})


if __name__ == "__main__":
    unittest.main()
