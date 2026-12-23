"""Actual browser acceptance; requires Python Playwright + installed Chromium."""
import threading, json
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"dist")))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,chromium_sandbox=True)
        for viewport in [{"width":1280,"height":900},{"width":390,"height":844}]:
            page=b.new_page(viewport=viewport,accept_downloads=True)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.route("**/*",lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
            page.goto(url)
            for ident,value in {"sku":"BK-001","title":"Test book","author":"Tester","cost":"12.50","opening":"5","reorder":"2"}.items():
                page.locator("#"+ident).fill(value)
            page.locator("#save-book").click()
            assert page.locator("#units").inner_text()=="5"
            page.locator("#move-type").select_option("ISSUE")
            page.locator("#move-qty").fill("6");page.locator("#move-note").fill("Sale")
            page.locator("#move-save").click()
            assert "Insufficient" in page.locator("#status").inner_text()
            assert page.locator("#units").inner_text()=="5"
            page.locator("#move-qty").fill("3");page.locator("#move-save").click()
            assert page.locator("#units").inner_text()=="2"
            page.reload()
            assert page.locator("#units").inner_text()=="2"
            with page.expect_download() as download:page.locator("#backup").click()
            assert len(json.loads(Path(download.value.path()).read_text())["events"])==3
            page.locator("#filter").select_option("low")
            assert page.locator("#catalog tr").count()==1
            assert not errors,errors
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),"page overflow"
            page.close()
        b.close()
    print("Real browser acceptance passed")
finally:
    server.shutdown();server.server_close()
