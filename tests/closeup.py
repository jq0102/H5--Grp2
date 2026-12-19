from playwright.sync_api import sync_playwright
from pathlib import Path
import sys

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium')
    for touch in [False,True]:
        a=browser.new_page(viewport=dict(width=1024 if touch else 1440,height=768 if touch else 900),
                           has_touch=touch,reduced_motion='reduce')
        errors=[]
        a.on('pageerror',lambda e:errors.append(str(e)))
        if len(sys.argv)>1:
            a.context.set_offline(True)
            a.set_content(Path(sys.argv[1]).read_text(),timeout=120000)
        else:
            a.goto('http://localhost:3100/')
        a.set_default_timeout(12000)
        click=a.tap if touch else a.click
        tap=a.touchscreen.tap if touch else a.mouse.click
        click('#guide button')
        click('#hub .active')
        a.wait_for_selector('#explore-clue')
        assert not a.locator('#arrival').count()
        a.locator('#panorama-position').evaluate("e=>{e.value=e.max*.7;e.dispatchEvent(new Event('input'))}")
        r=a.locator('.explore-layer').bounding_box()
        tap(r['x']+1310*r['width']/2172,r['y']+490*r['height']/724)
        a.wait_for_selector('#arrival button')
        click('#arrival button')
        a.wait_for_selector('[data-state=TRACE_SKETCH]')
        town=a.locator('#town')
        bar=a.locator('#near-position')
        scene=a.locator('#riverside')
        assert town.evaluate("e=>getComputedStyle(e).cursor.startsWith('url')")!=touch,errors
        def point(x,y):
            r=scene.bounding_box()
            return r['x']+x*r['width']/1000,r['y']+y*r['width']/1000
        cdp=a.context.new_cdp_session(a)
        def stroke(x,y):
            left=scene.bounding_box()['x']
            x,y=point(x,y)
            if touch:
                for kind,offset in [('touchStart',0),('touchMove',85),('touchEnd',0)]:
                    cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x+offset,y=y)] if offset or kind=='touchStart' else []))
            else:
                a.mouse.move(x,y)
                a.mouse.down()
                a.mouse.move(x+85,y,steps=5)
                a.mouse.up()
        def slide(right):
            bar.evaluate("(e,r)=>{e.value=r?e.max:e.min;e.dispatchEvent(new Event('input'))}",right)
        assert a.locator("#detail-sketch.seeking").count()==1
        stroke(95,199)
        a.wait_for_selector("[data-state=bridge]")
        assert a.locator("#detail-sketch.seen").count()==1
        slide(False)
        stroke(300,253)
        assert town.get_attribute('data-state')=='bridge'
        slide(True)
        stroke(916,55)
        assert town.get_attribute('data-state')=='bridge'
        tap(*point(655,110))
        assert town.get_attribute('data-state')=='bridge'
        stroke(644,109)
        a.wait_for_selector('[data-state=shop]')
        stroke(300,253)
        a.wait_for_selector('[data-state=temple]')
        stroke(916,55)
        a.wait_for_selector('#archive button')
        assert a.inner_text('output')=='0/3' and not errors,errors
        click('#archive button')
        a.wait_for_selector('#hub .done')
        assert '桥庙相连' in a.inner_text('#hub .active')
        click('#step-back')
        a.wait_for_selector('#archive button')
        click('#step-back')
        a.wait_for_selector('[data-state=temple]')
        assert a.locator('#archive').count()==0
        assert not errors,errors
        print('PASS touch=',touch,flush=True)
        a.close()
