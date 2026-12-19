"""After starting the README server, run python3 chapters/water/test_journey.py."""
import os
from playwright.sync_api import sync_playwright

URL = os.getenv("H5_URL", "http://127.0.0.1:3100/").rstrip("/") + "/"
CHROME = os.getenv("CHROMIUM", "/usr/bin/chromium")


def journey(browser, width, height, touch):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=touch, reduced_motion="reduce")
    page.set_default_timeout(15000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    press = page.tap if touch else page.click
    tap = page.touchscreen.tap if touch else page.mouse.click
    wait = page.wait_for_selector

    def point():
        bounds = page.locator(".journey .explore-layer g").bounding_box()
        return (bounds["x"] + bounds["width"] / 2, bounds["y"] + bounds["height"] / 2)

    def seal(n):
        wait(".prize")
        assert page.inner_text("output") == f"{n}/3"
        assert page.locator("#memories li:not(.locked)").count() == n
        press(".inspect")
        press(".review")
        press(".advance")

    def listen(seconds, text):
        wait(".oral .play")
        page.wait_for_function("document.querySelector('audio').duration>10")
        if page.eval_on_selector("audio", "a=>a.paused"):
            press(".play")
        page.wait_for_function("document.querySelector('audio').currentTime>0")
        press(".play")
        page.eval_on_selector(".oral input", """(e,t)=>{
            e.value=t/document.querySelector('audio').duration
            e.dispatchEvent(new Event('input'))
        }""", seconds)
        assert text in page.inner_text(".subtitle")
        press(".ear")
        assert page.eval_on_selector("audio", "a=>a.muted")
        press(".ear")
        press(".restart")
        page.wait_for_function("document.querySelector('audio').currentTime<1")

    page.goto(URL + "?dev=1")
    page.select_option("#jump", "unlock")
    press(".award button:enabled")
    wait("[data-stage=river] .note")
    assert page.inner_text("output") == "1/3"
    page.set_viewport_size(dict(width=height, height=width))
    wait("#rotate")
    page.set_viewport_size(dict(width=width, height=height))
    page.wait_for_function("""()=>
        Math.abs(Number(document.querySelector('#panorama-position').max)
                 -(innerHeight*3-innerWidth))<1""")
    # Drag from inside a live hot spot, then tap its new position.
    x, y = point()
    before = float(page.input_value("#panorama-position"))
    if touch:
        cdp = page.context.new_cdp_session(page)
        for event, dx in [("touchStart", 0), ("touchMove", -45), ("touchEnd", None)]:
            points = [] if dx is None else [dict(x=x+dx, y=y)]
            cdp.send("Input.dispatchTouchEvent", dict(type=event, touchPoints=points))
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x-45, y, steps=4)
        page.mouse.up()
    page.wait_for_function("v=>Number(document.querySelector('#panorama-position')?.value)>v+7",
                           arg=before)
    assert page.locator("[data-stage=river]").count() == 1
    tap(*point())
    press(".advance")
    wait("[data-stage=dock] .note")
    tap(*point())
    press(".route button:nth-of-type(2)")
    press(".advance")
    listen(12, "水闸")
    press(".skip")
    press(".advance")
    wait("[data-stage=waterside] .note")
    press("#step-back")
    wait("[data-stage=boatStory] .conclusion")
    press(".play")
    wait(".oral.playing")
    assert not page.locator(".conclusion").count()
    press(".skip")
    press(".advance")
    wait("[data-stage=waterside] .note")
    tap(*point())
    listen(79, "明矾")
    page.eval_on_selector("audio", "a=>a.currentTime=a.duration-.2")
    press(".advance")
    wait("[data-stage=riverReturn] .note")
    tap(*point())
    seal(2)
    wait("[data-stage=people] .note")
    press("#step-back")
    press(".review")
    assert page.inner_text("output") == "2/3"
    press(".advance")
    wait("[data-stage=people] .note")
    tap(*point())
    for i in range(3):
        wait(".spot")
        assert page.locator(".spot:disabled").count() == 2-i
        press(f".spot:nth-of-type({i+1})")
        wait(".visit")
        if i == 0:
            wait(".speaker")
            assert "AI 生成" in page.inner_text(".speaker")
            assert page.eval_on_selector("audio", "a=>a.paused")
            listen(6, "15块")
        press("figcaption button:last-child")
        assert "2 /" in page.inner_text("figcaption")
        press(".visit .advance")
    press("[data-stage=alley] .advance")
    seal(3)
    wait("#finale .stone:enabled")
    assert "3/3" in page.inner_text("#finale small")
    for i in range(3):
        press(f".stone:nth-child({i+1}):enabled")
    wait("#finale .oral")
    assert not errors, errors
    page.close()
    print(f"PASS {width}x{height} touch={touch}", flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME)
        for size in [(1440, 900, False), (1024, 768, True), (844, 390, True)]:
            journey(browser, *size)
        browser.close()
