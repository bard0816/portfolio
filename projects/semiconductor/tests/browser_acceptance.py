"""Optional real Chromium acceptance; requires Python playwright + installed Chromium.
No external requests are needed. A missing browser or failed test exits nonzero.
"""
import csv, io, threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"dist")))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,chromium_sandbox=True)
        for viewport in [{"width":1280,"height":900},{"width":390,"height":844}]:
            page=browser.new_page(viewport=viewport,accept_downloads=True)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.route("**/*",lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
            page.goto(url)
            expect(page.locator("#record-count")).to_have_text("41")
            page.locator("#query").fill("Singapore")
            assert page.locator("#rows tr").count()==3
            page.locator("#rows tr button").first.click()
            assert page.locator("#detail a").first.get_attribute("href").startswith("https://")
            with page.expect_download() as download:
                page.locator("#export").click()
            data=Path(download.value.path()).read_text(encoding="utf-8-sig")
            assert len(list(csv.reader(io.StringIO(data))))==4
            page.locator("#query").fill("not-a-real-location")
            assert page.locator("#export").is_disabled()
            page.locator("#reset").click()
            page.locator("#country").select_option("Taiwan")
            assert page.locator("#rows tr").count()==9
            page.locator("#region").select_option("taiwan")
            assert page.locator("#plot-status").inner_text().startswith("9 of 9")
            page.locator("#plot button").first.focus()
            page.keyboard.press("Enter")
            assert page.locator("#detail a").count()>0
            assert not errors,errors
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),"page has horizontal overflow"
            page.close()
        browser.close()
    print("Real browser acceptance passed at desktop and mobile widths.")
finally:
    server.shutdown();server.server_close()
