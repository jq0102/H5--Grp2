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
        click('#unroll')
        click('#guide button')
        a.wait_for_selector('#explore-clue')
        assert not a.locator('#arrival').count()
        a.locator('#panorama-position').evaluate("e=>{e.value=e.max*.7;e.dispatchEvent(new Event('input'))}")
        r=a.locator('.explore-layer').bounding_box()
        tap(r['x']+1310*r['width']/2172,r['y']+490*r['height']/724)
        a.wait_for_selector('#arrival button')
        if not touch:a.emulate_media(reduced_motion='no-preference')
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
                for kind,offset in [('touchStart',0),('touchMove',25),('touchEnd',0)]:
                    cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x+offset,y=y)] if offset or kind=='touchStart' else []))
            else:
                a.mouse.move(x,y)
                a.mouse.down()
                a.mouse.move(x+32,y,steps=5)
                a.mouse.up()
            if town.get_attribute('data-state')!='OBSERVE_BRIDGE':
                assert scene.bounding_box()['x']==left
        def slide(right):
            r=bar.bounding_box()
            tap(r['x']+(r['width']-1 if right else 1),r['y']+22)
            a.wait_for_timeout(180)
        tap(*point(140,198))
        assert town.get_attribute('data-state')=='TRACE_SKETCH'
        slide(False)
        stroke(310,250)
        assert town.get_attribute('data-state')=='TRACE_SKETCH'
        for x in (88,102,116,130,144,158):
            stroke(x,201)
            if town.get_attribute('data-state')!='TRACE_SKETCH': break
        a.wait_for_selector('[data-state=FIND_DIFFERENCES]')
        assert a.locator('#detail-sketch.seen').count()==1,errors
        assert a.inner_text('#compare-hint span')=='已发现遗漏景物：0/2'
        for n,right in enumerate([touch,not touch],1):
            slide(right)
            for _ in range(2):
                stroke(*( (938,54) if right else (310,250) ))
                assert a.inner_text('#compare-hint span')==f'已发现遗漏景物：{n}/2'
            a.wait_for_timeout(950)
            a.screenshot(path=f'/tmp/check-{touch}-{n}.jpg')
        assert town.get_attribute('data-state')=='OBSERVATION_COMPLETE'
        assert a.inner_text('output')=='0/3' and not errors,errors
        a.wait_for_selector('#archive button',timeout=20000)
        assert a.locator('#archive strong').all_text_contents()==['桥桥有庙　庙庙有桥']
        click('#step-back')
        a.wait_for_selector('[data-state=OBSERVATION_COMPLETE]')
        assert a.locator('#archive').count()==0 and a.inner_text('#compare-hint span').endswith('2/2')
        click('#step-back')
        a.wait_for_selector('[data-state=FIND_DIFFERENCES]')
        assert a.inner_text('#compare-hint span').endswith('1/2')
        assert not errors,errors
        print('PASS touch=',touch,flush=True)
        a.close()
