"""V2 entry, fully open scroll, mobile pan, save boundary and audio settings."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    page=browser.new_page(viewport=dict(width=1024,height=768),has_touch=True)
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://localhost:3100/')
    page.wait_for_selector('#guide button')
    assert '桥渡时光' in page.inner_text('#guide')
    assert page.locator('#guide .locked').count()==3 and not page.locator('#jump').count()
    page.tap('#mixer button')
    page.wait_for_timeout(1200)
    page.tap('#guide button')
    page.wait_for_selector('#ink:visible')
    assert page.is_disabled('#guide button') and not page.locator('#hub').count()
    page.wait_for_selector('#hub .active')
    assert page.is_hidden("#ink") and not page.locator(".land i").count()
    assert page.locator(".land").evaluate("el=>getComputedStyle(el).clipPath")=="none"
    assert page.locator('.anchors button:disabled').count()==10
    cdp=page.context.new_cdp_session(page)
    for event,x in [('touchStart',850),('touchMove',250),('touchEnd',0)]:
        cdp.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=[dict(x=x,y=450)] if x else []))
    page.wait_for_timeout(700)
    x=float(page.input_value('#panorama-position'))
    assert x>400
    page.reload()
    page.wait_for_selector('#hub .active')
    assert page.is_hidden("#ink") and not page.locator(".land i").count()
    assert page.locator(".land").evaluate("el=>getComputedStyle(el).clipPath")=="none"
    assert page.inner_text('#mixer button')=='已静音'
    assert abs(float(page.input_value('#panorama-position'))-x)<1
    page.eval_on_selector('#panorama-position',"e=>{e.value=0;e.dispatchEvent(new Event('input'))}")
    page.tap('#hub .active')
    page.wait_for_selector('#explore-clue')
    page.tap('#collection')
    page.wait_for_selector('#hub .active')
    assert page.is_hidden("#ink") and not page.locator(".land i").count()
    assert page.locator(".land").evaluate("el=>getComputedStyle(el).clipPath")=="none"
    assert not page.locator('#hub .done').count()
    save=page.evaluate("localStorage['jinze.v2']")
    page.goto('http://localhost:3100/?dev=1')
    page.select_option('#jump','unlock')
    page.wait_for_selector('.award strong')
    assert save==page.evaluate("localStorage['jinze.v2']")
    assert not errors,errors
    print('PASS V2 entry, pan, restore and isolated jumps')
