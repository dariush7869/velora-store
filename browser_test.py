"""End-to-end tests for Velora. Run from the repository root."""
import functools
import http.server
import os
from pathlib import Path
import tempfile
import threading
from playwright.sync_api import sync_playwright, expect

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

ROOT = Path(__file__).resolve().parent
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None, args=["--no-sandbox"])
        for width, height in [(1440, 900), (390, 844), (320, 740)]:
            context = browser.new_context(viewport={"width": width, "height": height}, accept_downloads=True)
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(url)
            expect(page.locator(".product-card")).to_have_count(4)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"Page overflow at {width}px"
            page.locator("#catalog-search").fill("olive chair")
            expect(page.locator(".product-card")).to_have_count(1)
            expect(page.locator(".product-title")).to_have_text("Luma Lounge Chair")
            page.locator("#budget").select_option("under-800")
            expect(page.locator(".product-card")).to_have_count(0)
            page.locator("#clear-filters").click()
            expect(page.locator(".product-card")).to_have_count(4)
            page.locator("#budget").select_option("under-800")
            expect(page.locator(".product-card")).to_have_count(2)
            page.locator("#sort").select_option("price-low")
            expect(page.locator(".product-title").first).to_have_text("Halo Floor Lamp")
            page.locator("#clear-filters").click()
            page.locator('[data-save="luma"]').click()
            page.locator("#saved-filter").click()
            expect(page.locator(".product-card")).to_have_count(1)
            page.locator("#clear-filters").click()
            page.locator('[data-compare="luma"]').click()
            page.locator('[data-compare="cove"]').click()
            page.locator("#compare-open").click()
            expect(page.locator(".compare-card")).to_have_count(2)
            page.keyboard.press("Escape")
            expect(page.locator("#compare-dialog")).not_to_be_visible()
            page.locator('.product-title[data-detail="luma"]').click()
            page.locator('[data-variant="1"]').click()
            expect(page.locator("#gallery-image")).to_have_attribute("src", "chair-gallery-0.webp")
            page.locator('[data-gallery="2"]').click()
            expect(page.locator("#gallery-image")).to_have_attribute("src", "chair-gallery-3.webp")
            page.locator('[data-detail-qty="1"]').click()
            page.locator("#add-to-bag").click()
            expect(page.locator("#bag-count")).to_have_text("(2)")
            expect(page.locator(".cart-variant")).to_have_text("Warm taupe")
            expect(page.locator(".cart-subtotal strong")).to_have_text("$1,780")
            page.reload()
            expect(page.locator("#bag-count")).to_have_text("(2)")
            expect(page.locator('[data-save="luma"]')).to_have_attribute("aria-pressed", "true")
            page.locator("#cart-open").click()
            page.locator('[data-cart-adjust="-1"]').click()
            expect(page.locator("#bag-count")).to_have_text("(1)")
            page.locator("#checkout-open").click()
            expect(page.locator("#checkout-lines")).to_contain_text("Warm taupe · Qty 1")
            expect(page.locator("#checkout-total")).to_have_text("1 piece · $890")
            page.keyboard.press("Escape")
            expect(page.locator("#cart-dialog")).to_be_visible()
            page.locator("#checkout-open").click()
            page.locator("#checkout-confirm").click()
            expect(page.locator("#checkout-title")).to_have_text("Demo selection confirmed.")
            expect(page.locator("#bag-count")).to_have_text("(0)")
            with page.expect_download() as downloaded:
                page.locator("#checkout-download").click()
            with tempfile.TemporaryDirectory() as temp:
                receipt = Path(temp) / "selection.txt"
                downloaded.value.save_as(receipt)
                assert "Warm taupe" in receipt.read_text() and "Subtotal: $890" in receipt.read_text()
            page.locator("#checkout-done").click()
            page.locator('[data-preset="empty"]').click()
            page.locator('[data-room-add="cove"]').click()
            expect(page.locator("#room-count")).to_have_text("01")
            page.locator("#room-rotate").click()
            page.locator("#room-save").click()
            page.reload()
            expect(page.locator("#room-count")).to_have_text("01")
            page.locator("#room-add-bag").click()
            expect(page.locator(".cart-subtotal strong")).to_have_text("$760")
            page.locator("[data-remove]").click()
            expect(page.locator("#continue-browsing")).to_be_visible()
            assert not errors, errors
            context.close()
            print(f"PASS: {width}×{height} — filters, saved pieces, comparison, gallery, cart, checkout, receipt, Room Studio")

        # Malformed legacy data must not erase a separate valid saved collection.
        context = browser.new_context()
        page = context.new_page()
        page.goto(url)
        page.evaluate("""() => {
            localStorage.setItem('velora-bag-v1','broken JSON');
            localStorage.setItem('velora-saved-v1','["luma","luma","bad"]');
        }""")
        page.reload()
        expect(page.locator("#bag-count")).to_have_text("(0)")
        expect(page.locator('[data-save="luma"]')).to_have_attribute("aria-pressed", "true")
        page.evaluate("""() => localStorage.setItem('velora-bag-v1', JSON.stringify([
            {id:'luma',variant:0,qty:18},{id:'luma',variant:0,qty:7},
            {id:'luma',variant:999,qty:3},{id:'bad',variant:0,qty:1}
        ]))""")
        page.reload()
        expect(page.locator("#bag-count")).to_have_text("(20)")
        page.locator("#cart-open").click()
        expect(page.locator(".cart-row")).to_have_count(1)
        expect(page.locator('[data-cart-adjust="1"]')).to_be_disabled()
        page.locator("#cart-close").click()
        other = context.new_page()
        other.goto(url)
        page.evaluate("localStorage.setItem('velora-bag-v1', '[]')")
        expect(other.locator("#bag-count")).to_have_text("(0)")
        context.close()
        browser.close()
        print("PASS: malformed storage, duplicate quantities, limits, and cross-tab synchronization")
finally:
    server.shutdown()
