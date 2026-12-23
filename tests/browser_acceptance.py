"""Integrated real-browser smoke + basic new application flow.
Requires Python playwright and installed Chromium. Run npm run build first.
Existing project-specific full flows are under projects/*/tests.
"""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, struct, zlib
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"site")))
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
            entries=page.locator("#apps a.app").all()
            assert len(entries)==9
            hrefs=[x.get_attribute("href") for x in entries]
            for href in hrefs:
                page.goto(url+href)
                page.wait_for_load_state("networkidle")
                assert page.locator("h1").count()==1
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),href+": page overflow"
            page.goto(url+"apps/planner/index.html")
            page.locator("#project-name").fill("Test Project")
            page.locator("#project-form button").click()
            page.locator("#task-title").fill("Test Task")
            page.locator("#save").click()
            assert page.locator("#board .task-card").count()==1
            page.locator("#board .task-card").get_by_role("button",name="done",exact=True).click()
            assert "100%" in page.locator("#progress").inner_text()
            page.reload()
            assert "100%" in page.locator("#progress").inner_text()
            page.goto(url+"apps/library/index.html")
            for id,v in {"code":"TEST","title":"Test book","creator":"Test writer"}.items():page.locator("#"+id).fill(v)
            page.locator("#item-form button[type=submit]").click()
            page.locator("#borrower").fill("ANON")
            page.locator("#loan-save").click()
            assert "On loan" in page.locator("#catalog").inner_text()
            page.locator("#action").select_option("return")
            page.locator("#loan-save").click()
            assert "Available" in page.locator("#catalog").inner_text()
            page.goto(url+"apps/utilities/index.html")
            page.locator("#temp").fill("100")
            page.locator("#temp-form button").click()
            assert "212" in page.locator("#conversion").inner_text()
            # Real upload and rendering with untrusted text, never execute it.
            page.goto(url+"projects/data-tools/search/index.html")
            payload='<img src=x onerror="window.__QA_XSS=1"> shipment delay'
            page.locator("#files").set_input_files({"name":"qa.txt","mimeType":"text/plain","buffer":payload.encode()})
            expect(page.locator("#count")).to_contain_text("1 indexed")
            page.locator("#query").fill("shipment")
            page.locator("#form button[type=submit]").click()
            page.locator("#results button").first.click()
            assert payload in page.locator("#view-body").inner_text()
            assert page.locator("#view-body img").count()==0
            assert page.evaluate("window.__QA_XSS === undefined")
            page.locator("#close").click()
            with page.expect_download() as dl:page.locator("#export").click()
            assert "qa.txt" in Path(dl.value.path()).read_text()
            # CSP blocks outbound fetch on non-market pages, even to a local URL.
            assert page.evaluate("async () => {try {await fetch(location.href);return false} catch {return true}}")
            page.goto(url+"projects/data-tools/segmentation/index.html")
            page.locator("#file").set_input_files({"name":"qa.csv","mimeType":"text/csv","buffer":b"Age,Spending\n20,10\n21,11\n60,100\n61,101\n"})
            expect(page.locator("#run")).to_be_enabled()
            page.locator("#k").select_option("2")
            page.locator("#run").click()
            assert page.locator("#metric-rows").inner_text()=="4"
            with page.expect_download() as dl:page.locator("#export").click()
            assert "segment" in Path(dl.value.path()).read_text()
            # Build a small real PNG entirely locally, no user images.
            def chunk(kind,data):
                return struct.pack(">I",len(data))+kind+data+struct.pack(">I",zlib.crc32(kind+data)&0xffffffff)
            png=b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",16,16,8,0,0,0,0))+chunk(b"IDAT",zlib.compress(b"".join(b"\x00"+bytes([255]*5+[0]*3+[255]*8) for _ in range(16))))+chunk(b"IEND",b"")
            page.goto(url+"apps/glyph/index.html")
            for i in ["reference","practice"]:page.locator("#"+i).set_input_files({"name":"qa.png","mimeType":"image/png","buffer":png})
            page.locator("#compare").click()
            expect(page.locator("#results")).to_be_visible()
            assert "100.0%" in page.locator("#metrics").inner_text()
            with page.expect_download() as dl:page.locator("#export").click()
            assert '"dice": 1' in Path(dl.value.path()).read_text()
            assert not errors,errors
            page.close()
        browser.close()
    print("Integrated browser smoke passed.")
finally:
    server.shutdown();server.server_close()
