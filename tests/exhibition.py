"""Landscape layout, auto narration and one-tap skip."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for width,height in [(1366,768),(1024,768),(1180,820),(1280,600),(1920,1080)]:
        touch=width in (1024,1180)
        p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch)
        p.set_default_timeout(12000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto('http://localhost:3100/?dev=1')
        tap=p.tap if touch else p.click
        def jump(stage):
            p.select_option('#jump',stage)
            p.wait_for_selector('[data-stage='+stage+']')
        def box(selector):
            rect=p.locator(selector).bounding_box()
            assert rect['x']>=0 and rect['x']+rect['width']<=width,rect
            assert rect['y']>=0 and rect['y']+rect['height']<=height,rect
            return rect['y'],rect['y']+rect['height']
        jump('insight')
        p.wait_for_selector('.reflection p span')
        if width!=1366:
            assert p.locator('.reflection p .waiting').count()
            tap('.reflection')
        p.wait_for_selector('.reflection button')
        assert not p.locator('.reflection .waiting').count()
        assert box('.mounted')[1]<box('.reflection p:first-child')[0]
        assert box('.reflection p:last-of-type')[1]<box('.reflection button')[0]
        jump('finished')
        p.wait_for_selector('.again')
        assert box('header')[1]<box('.mounted')[0]
        assert box('.mounted')[1]<box('.maxim')[0]
        assert box('.again')[1]<box('.sources')[0]
        assert p.evaluate('document.documentElement.scrollHeight===innerHeight')
        assert not errors,errors
        print('PASS',width,height,flush=True)
        p.close()
