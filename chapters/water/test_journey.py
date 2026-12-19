"""After starting the README server, run python3 chapters/water/test_journey.py."""
import os
from playwright.sync_api import sync_playwright

URL = os.getenv("H5_URL", "http://127.0.0.1:3100/").rstrip("/") + "/"
CHROME = os.getenv("CHROMIUM", "/usr/bin/chromium")


def journey(browser, width, height, touch, page=None):
    resume_fixture = page is None
    page = page or browser.new_page(viewport=dict(width=width, height=height),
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

    def hub(n, name):
        wait("#hub .active")
        assert page.evaluate("JSON.parse(localStorage['jinze.v2']).done")==[
            'panorama','mapIntro','fair','damaged','river','dock','waterside',
            'riverReturn','people','alley','marketSeal'][:n]
        assert page.locator("#hub .done").count() == n
        assert page.locator("#hub .active").count() == 1
        assert name in page.inner_text("#hub .active")
        assert page.locator("#hub .locked").count() == max(0, 10-n)

    def stamps(n):
        assert page.get_attribute("#collection", "data-count") == f"{n}/3"
        assert page.locator("#collection img:not(.locked)").count() == n
        assert page.evaluate("JSON.parse(localStorage['jinze.v2']).count") == n

    def seal(n):
        wait(".prize")
        stamps(n)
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
        press(".forward")
        assert page.eval_on_selector("audio", "a=>a.currentTime") > seconds + 4.9
        press(".rewind")
        assert abs(page.eval_on_selector("audio", "a=>a.currentTime") - seconds) < .1
        press("#mixer button")
        assert page.evaluate("JSON.parse(localStorage['jinze.audio']).muted")
        press("#mixer button")
        assert not page.evaluate("JSON.parse(localStorage['jinze.audio']).muted")
        press(".restart")
        page.wait_for_function("document.querySelector('audio').currentTime<1")

    def scrub():
        page.wait_for_function("document.querySelector('audio').currentTime>.1")
        page.eval_on_selector(".oral input", """bar=>{
            for (const value of [.84,.2,.72,.87]){
                bar.value=value
                bar.dispatchEvent(new Event('input'))
            }
        }""")
        page.wait_for_function("""()=>{
            const a=document.querySelector('audio')
            return !a.seeking && a.currentTime > a.duration*.87+.25
        }""")
        press(".play")
        page.eval_on_selector(".oral input", """bar=>{
            bar.value=.45
            bar.dispatchEvent(new Event('input'))
        }""")
        page.wait_for_timeout(950)
        assert page.eval_on_selector("audio", "a=>a.paused && Math.abs(a.currentTime-a.duration*.45)<.1")
        press(".play")
        page.wait_for_function("document.querySelector('audio').currentTime>41")

    if resume_fixture:
        # Resume a normal save immediately after chapter one. No developer jumps.
        page.add_init_script("""if(!localStorage.getItem('jinze.v2'))localStorage.setItem('jinze.v2',JSON.stringify({
            version:2,done:['panorama','mapIntro','fair','damaged'],count:1,marks:0,
            progress:0,opened:true,node:{name:'hub',data:{focus:true}}
        }))""")
        page.goto(URL)
    hub(4, "桥与流水")
    press("#hub .active")
    wait("[data-stage=river] .note")
    stamps(1)
    press("#collection")
    hub(4, "桥与流水")
    press("#step-back")
    wait("[data-stage=river] .note")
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
    hub(5, "码头旧事")
    stamps(1)
    press("#hub .active")
    wait("[data-stage=dock] .note")
    tap(*point())
    press(".route button:nth-of-type(2)")
    page.reload()
    wait(".route button:nth-of-type(2)[aria-pressed=true]")
    press(".advance")
    listen(12, "水闸")
    press(".skip")
    press(".advance")
    hub(6, "水畔日常")
    press("#step-back")
    wait("[data-stage=boatStory] .conclusion")
    press(".play")
    wait(".oral.playing")
    assert not page.locator(".conclusion").count()
    press(".skip")
    press(".advance")
    hub(6, "水畔日常")
    stamps(1)
    press("#hub .active")
    wait("[data-stage=waterside] .note")
    tap(*point())
    listen(79, "明矾")
    scrub()
    page.eval_on_selector("audio", "a=>a.currentTime=a.duration-.2")
    wait(".conclusion")
    press(".play")
    page.wait_for_function("document.querySelector('audio').currentTime>0")
    press(".forward")
    assert page.eval_on_selector("audio", "a=>a.currentTime") >= 5
    page.eval_on_selector("audio", "a=>a.currentTime=a.duration-.2")
    press(".advance")
    hub(7, "流水寻踪")
    stamps(1)
    press("#hub .active")
    wait("[data-stage=riverReturn] .note")
    tap(*point())
    seal(2)
    hub(8, "空巷寻访")
    page.reload()
    hub(8, "空巷寻访")
    press("#step-back")
    press(".review")
    stamps(2)
    press(".advance")
    hub(8, "空巷寻访")
    press("#hub .active")
    wait("[data-stage=people] .note")
    tap(*point())
    press("[data-stage=people] .advance")
    hub(9, "街巷烟火")
    stamps(2)
    press("#hub .active")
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
        page.reload()
        wait(".visit figcaption")
        assert "2 /" in page.inner_text("figcaption")
        stamps(2)
        press(".visit .advance")
    press("[data-stage=alley] .advance")
    hub(10, "重拾烟火")
    stamps(2)
    press("#hub .active")
    seal(3)
    hub(11, "终章")
    page.reload()
    hub(11, "终章")
    stamps(3)
    press("#hub .active")
    wait("#finale .stone:enabled")
    assert "3/3" in page.inner_text("#finale small")
    for i in range(3):
        press(f".stone:nth-child({i+1}):enabled")
    wait("#finale .oral")
    assert page.evaluate("JSON.parse(localStorage['jinze.v2']).marks") == 3
    page.eval_on_selector("#finale .oral input", """e=>{
        e.value=1
        e.dispatchEvent(new Event('input'))
    }""")
    press("[data-stage=epilogue] .reflection button")
    press("[data-stage=insight] .reflection button")
    press(".sources")
    assert page.locator(".list a").count() == 18
    press(".dismiss")
    press(".again")
    press(".confirm button:last-child")
    wait("#guide button")
    stamps(0)
    assert page.locator('#guide .locked').count()==3
    assert page.evaluate("JSON.parse(localStorage['jinze.v2']).marks")==0
    press('#guide button')
    hub(0,'桥边寻迹')
    page.reload()
    hub(0,'桥边寻迹')
    stamps(0)
    assert not errors, errors
    page.close()
    print(f"PASS {width}x{height} touch={touch}", flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME)
        for size in [(1440, 900, False), (1024, 768, True), (844, 390, True)]:
            journey(browser, *size)
        browser.close()
