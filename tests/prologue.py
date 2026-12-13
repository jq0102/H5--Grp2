from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(viewport=dict(width=1440,height=900))
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    url='http://127.0.0.1:3100/'
    if len(sys.argv)>1:
        page.context.set_offline(True)
        page.set_content(Path(sys.argv[1]).read_text())
    else:
        page.goto(url)
    page.wait_for_selector('[data-phase=typing]')
    page.wait_for_timeout(850)
    assert 0<page.locator('p:first-child span:not(.waiting)').count()<30
    assert page.is_hidden('button') and page.is_disabled('button')
    assert page.is_hidden('li:first-child')
    before=page.locator('#mount').bounding_box()
    page.wait_for_selector('li:first-child:visible')
    assert page.is_hidden('button')
    page.wait_for_selector('[data-phase=intro]')
    assert before==page.locator('#mount').bounding_box()
    assert not page.is_disabled('button') and page.is_visible('button')
    assert page.locator('li').all_text_contents()==['桥庙记忆','水乡记忆','市井记忆']
    assert page.inner_text('output')=='0/3'
    assert page.locator('img').evaluate_all('imgs=>imgs.every(e=>e.naturalWidth)')
    for seal in page.locator('li img').all():
        assert 'grayscale(1)' in seal.evaluate('e=>getComputedStyle(e).filter')
        seal.hover()
        page.wait_for_timeout(480)
        assert seal.evaluate('e=>getComputedStyle(e).filter==="none" && getComputedStyle(e).opacity==="1"')
        page.mouse.move(0,0)
        page.wait_for_timeout(480)
        assert 'grayscale(1)' in seal.evaluate('e=>getComputedStyle(e).filter')
    assert page.inner_text('output')=='0/3'
    for w,h in [(768,1024),(1024,768),(1440,900),(1920,1080),(844,390)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(180)
        assert page.is_visible('#rotate')==(w<h)
        if w<h:
            continue
        box=page.locator('#mount').bounding_box()
        panel=page.locator('section').bounding_box()
        assert box['y']>panel['y']+panel['height']
        assert abs(box['x']+box['width']/2-w/2)<1
        assert box['y']+box['height']<=h
        if h>=700:
            assert page.locator('article').evaluate('n=>n.scrollHeight<=n.clientHeight+1')
    page.set_viewport_size(dict(width=1024,height=768))
    page.click('button')
    page.wait_for_selector('#ink',timeout=5000)
    assert page.is_disabled('button')
    page.wait_for_selector('[data-phase=bridge]',timeout=12000)
    assert page.is_visible('#town') and page.is_hidden('#room') and page.is_hidden('section')
    assert not errors,errors
    if len(sys.argv)==1:
        touch=browser.new_page(has_touch=True,reduced_motion='reduce',viewport=dict(width=1024,height=768))
        touch.goto(url)
        touch.wait_for_selector("[data-phase=intro]")
        stamp=touch.locator('li img').first
        pos=stamp.bounding_box()
        cdp=touch.context.new_cdp_session(touch)
        cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=pos['x']+20,y=pos['y']+20)]))
        touch.wait_for_selector('li.pressed')
        cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        touch.wait_for_selector('li.pressed',state='detached')
        touch.tap('button')
        assert touch.is_visible('#town') and touch.is_hidden('#ink')
    print('Prologue passed')
    browser.close()
