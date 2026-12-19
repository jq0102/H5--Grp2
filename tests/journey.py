"""Full journey through the normal route, without debug flags, plus offline review."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=768),reduced_motion='reduce')
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url[:130]) if r.status>=400 else None)
    offline=len(sys.argv)>1
    if offline:
        p.context.set_offline(True)
        p.set_content(Path(sys.argv[1]).read_text(),timeout=90000)
    else:
        p.goto('http://localhost:3100/')
    click=p.click
    def enter(i):
        p.wait_for_selector('#hub .active')
        assert p.locator('.anchors .done').count()==i
        assert p.locator('.anchors .active').count()==1
        click('#hub .active')
    def range_value(selector,v):
        p.eval_on_selector(selector,"(e,v)=>{e.value=v*e.max;e.dispatchEvent(new Event('input'))}",v)
    def listen():
        click('.play')
        p.wait_for_function("document.querySelector('audio').currentTime>.1")
        click('.play')
        click('.forward')
        assert p.eval_on_selector('audio','a=>a.currentTime>=5')
        click('.rewind')
        assert p.eval_on_selector('audio','a=>a.currentTime<5')
        range_value('.oral input',1)
    click('#guide button')
    enter(0)
    p.wait_for_selector('#explore-clue')
    range_value('#panorama-position',.7)
    r=p.locator('.explore-layer').bounding_box()
    p.mouse.click(r['x']+1310*r['width']/2172,r['y']+490*r['height']/724)
    click('#arrival button')
    for stage,x,y in [('bridge',644,109),('shop',300,253),('temple',916,55)]:
        p.wait_for_selector('[data-state='+stage+']')
        r=p.locator('#riverside').bounding_box()
        X,Y=r['x']+x*r['width']/1000,r['y']+y*r['width']/1000
        p.mouse.move(X,Y)
        p.mouse.down()
        p.mouse.move(X+86,Y,steps=5)
        p.mouse.up()
    click('#archive button')
    enter(1)
    click('.fragment small')
    click('.arch')
    click('.citation button')
    p.wait_for_selector('.pin')
    for i,j in [(0,1),(2,3)]:
        pins=p.locator('.pin')
        for k in [i,j]:
            r=pins.nth(k).bounding_box()
            p.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2)
            if k==i:p.mouse.down()
            else:p.mouse.up()
    click('small.relation-action')
    click('button.relation-action')
    enter(2)
    click('.fair-intro small')
    click('.street path')
    listen()
    click('.compare-next')
    click('.next')
    click('.prev')
    assert p.is_disabled('.ending button') and p.inner_text('.dots span').endswith('2/3')
    click('.prev')
    click('.ending button')
    enter(3)
    p.wait_for_selector('#restore .hint')
    p.mouse.click(340,220)
    click('.discovery button')
    listen()
    click('.award button')
    p.wait_for_selector('#hub .done')
    assert p.locator('#hub .done').count()==4 and '桥与流水' in p.inner_text('#hub .active')
    if not offline:
        p.reload()
        p.wait_for_selector('#hub .done')
        assert p.locator('#hub .done').count()==4
    assert p.get_attribute('#collection','data-count')=='1/3'
    if not offline:
        from runpy import run_path
        route=run_path(str(Path(__file__).resolve().parents[1]/'chapters/water/test_journey.py'))
        route['journey'](browser,1366,768,False,page=p)
    assert not errors,errors
    print('PASS journey', 'offline' if offline else 'website')
