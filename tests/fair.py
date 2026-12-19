"""Run against the static site or pass an offline developer HTML file."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for touch in (False,True):
        page=browser.new_page(has_touch=touch,reduced_motion='reduce',
            viewport=dict(width=1024 if touch else 1440,height=768 if touch else 900))
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        if len(sys.argv)>1:
            page.context.set_offline(True)
            page.set_content(Path(sys.argv[1]).read_text(),timeout=60000)
        else:
            page.goto('http://localhost:3100/?dev=1')
        click=page.tap if touch else page.click
        def jump(node):
            page.select_option('#jump',node)
        def swipe(selector):
            r=page.locator(selector).bounding_box()
            x,y=r['x']+r['width']*.6,r['y']+r['height']*.55
            if touch:
                cdp=page.context.new_cdp_session(page)
                for kind,delta in [('touchStart',0),('touchMove',-80),('touchEnd',0)]:
                    points=[] if kind=='touchEnd' else [dict(x=x+delta,y=y)]
                    cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
                cdp.detach()
            else:
                page.mouse.move(x,y)
                page.mouse.down()
                page.mouse.move(x-80,y,steps=6)
                page.mouse.up()
        jump('fair')
        click('.fair-intro small')
        page.wait_for_selector('.fair-hint')
        swipe('.street')
        assert page.is_visible('.fair-hint') and not page.is_visible('.schedule')
        click('.street path')
        click('.flip>img')
        click('.fair-zoom button')
        page.wait_for_selector('.play')
        assert page.eval_on_selector('audio','e=>e.paused')
        click('.play')
        page.wait_for_function("document.querySelector('audio').currentTime>.2")
        click('.play')
        assert page.eval_on_selector('audio','e=>e.paused')
        click('.restart')
        page.wait_for_function("document.querySelector('audio').currentTime>2.3")
        assert page.inner_text('.subtitle')=='阴历三月廿八'
        page.evaluate("window.saved=document.querySelector('audio')")
        click('#step-back')
        page.wait_for_selector('.fair-hint')
        assert page.evaluate('saved.paused')
        jump('oral')
        click('.play')
        page.evaluate("window.saved=document.querySelector('audio')")
        jump('comparison')
        page.wait_for_selector('.strip')
        assert page.evaluate('saved.paused')
        stationary=page.locator('.today').bounding_box()
        swipe('.strip')
        page.wait_for_function("document.querySelector('.dots span').textContent.endsWith('2/3')")
        click('.strip')
        click('.fair-zoom button')
        click('.today')
        click('.fair-zoom button')
        assert page.is_disabled('.ending button')
        click('.dots button:nth-of-type(3)')
        page.wait_for_selector('.ending button:enabled')
        assert page.locator('.today').bounding_box()==stationary
        assert page.inner_text('output')=='0/3' and not errors,errors
        print('PASS touch=',touch,flush=True)
        page.close()
