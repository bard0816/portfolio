"""Real Chromium acceptance; Python Playwright and installed Chromium needed."""
import threading, json
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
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
            page.locator("#locale").select_option("zh-TW")
            page.locator("#text").fill("我喜歡學習中文。我喜歡學習日文。")
            page.locator("#analyze").click()
            assert page.locator("#freq-rows tr").count()==5
            page.locator("#filter").fill("喜歡")
            assert page.locator("#freq-rows tr").count()==1
            page.locator("#freq-rows button").first.click()
            assert page.locator("#hits mark").count()==2
            with page.expect_download() as dl:page.locator("#hits-export").click()
            assert "喜歡" in Path(dl.value.path()).read_text(encoding="utf-8-sig")
            with page.expect_download() as dl:page.locator("#report").click()
            assert json.loads(Path(dl.value.path()).read_text())["summary"]["words"]==8
            page.locator("#file").set_input_files({"name":"japanese.txt","mimeType":"text/plain","buffer":"猫が好きです。犬も好きです。".encode()})
            expect(page.locator("#status")).to_contain_text("Loaded japanese.txt")
            page.locator("#locale").select_option("ja")
            page.locator("#analyze").click()
            page.locator("#query").fill("好き")
            page.locator("#find").click()
            assert page.locator("#hits mark").count()==2
            page.locator("#clear").click()
            assert page.locator("#output").is_hidden()
            assert not errors,errors
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),"Horizontal overflow"
            page.close()
        browser.close()
    print("Text analysis real browser acceptance passed.")
finally:
    server.shutdown();server.server_close()
