"""Real browser stock UI acceptance. Requires Python Playwright and installed Chromium."""
import threading, json, csv, io
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"dist")))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
def fixture(name,prices):
    body="Date,Close\n"+"\n".join(f"2025-01-{i+2:02},{v}" for i,v in enumerate(prices))
    return {"name":name,"mimeType":"text/csv","buffer":body.encode()}
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,chromium_sandbox=True)
        for viewport in [{"width":1280,"height":900},{"width":390,"height":844}]:
            page=browser.new_page(viewport=viewport,accept_downloads=True)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.route("**/*",lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
            page.goto(url+"stocks.html")
            page.locator("#files").set_input_files(fixture("synthetic-test.csv",[100,110,99]))
            page.locator("#import").click()
            expect(page.locator("#price-rows tr")).to_have_count(3)
            assert "-1.00%" in page.locator("#metrics").inner_text()
            with page.expect_download() as result:page.locator("#export").click()
            csv_data=Path(result.value.path()).read_text(encoding="utf-8-sig")
            assert len(list(csv.reader(io.StringIO(csv_data))))==4
            page.locator("#import-symbol").select_option("2303.TW")
            page.locator("#files").set_input_files(fixture("synthetic-test2.csv",[50,52,54]))
            page.locator("#import").click()
            expect(page.locator("#status")).to_contain_text("6 total")
            page.locator("#compare-choices input[value='2330.TW']").check()
            page.locator("#compare-choices input[value='2303.TW']").check()
            assert "3 common dates" in page.locator("#compare-status").inner_text()
            page.reload()
            assert page.locator("#price-rows tr").count()==3
            with page.expect_download() as result:page.locator("#backup").click()
            assert len(json.loads(Path(result.value.path()).read_text())["records"])==6
            page.once("dialog",lambda d:d.accept())
            page.locator("#clear").click()
            assert page.locator("#export").is_disabled()
            assert not errors,errors
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),"Horizontal overflow"
            page.close()
        browser.close()
    print("Stock real-browser acceptance passed")
finally:
    server.shutdown();server.server_close()
