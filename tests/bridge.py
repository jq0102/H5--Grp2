"""Run against the website entry or a standalone HTML supplied on the command line."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium')
    page=browser.new_page(viewport=dict(width=1440,height=900))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    if len(sys.argv)>1:
        page.context.set_offline(True)
        page.set_content(Path(sys.argv[1]).read_text(),timeout=120000)
    else:
        page.goto('http://127.0.0.1:3100/index.html')
    page.click('#guide button')
    page.click('#hub .active')
    town=page.locator('#town')
    def check_exploring():
        assert town.get_attribute('data-state')=='EXPLORING'
        assert not page.locator('#arrival').count()
        assert not page.get_by_text('继续采风').count()
        assert page.is_visible('#explore-clue')
    page.wait_for_selector('[data-state=EXPLORING]')
    page.wait_for_selector('#explore-clue')
    page.wait_for_timeout(30000)
    check_exploring()
    print('1 PASS 30s',flush=True)
    bar=page.locator('#panorama-position')
    mouse=page.mouse
    for x in [300,800]:
        before=bar.input_value()
        mouse.move(550,300)
        mouse.down()
        mouse.move(x,300,steps=6)
        mouse.up()
        page.wait_for_timeout(650)
        assert before!=bar.input_value()
        check_exploring()
    print('2 PASS pan')
    bar.evaluate("e=>{e.value=e.max*.7;e.dispatchEvent(new Event('input'))}")
    def point(x,y):
        r=page.locator('.explore-layer').bounding_box()
        return r['x']+x*r['width']/2172,r['y']+y*r['height']/724
    for pos in [(1310,560),(1070,300),(1290,175)]:
        mouse.click(*point(*pos))
        check_exploring()
    print('3 PASS river, building, distant bridge')
    mouse.move(*point(1310,490))
    page.wait_for_timeout(600)
    assert page.evaluate('([x,y])=>getComputedStyle(document.elementFromPoint(x,y)).cursor.startsWith("url")',point(1310,490))
    check_exploring()
    print('4 PASS hover')
    mouse.down()
    mouse.move(*point(1360,490),steps=5)
    mouse.up()
    page.wait_for_timeout(700)
    check_exploring()
    print('5 PASS drag on bridge')
    mouse.click(*point(1310,490))
    page.wait_for_selector('#arrival')
    assert not page.locator('#explore-clue').count() and bar.is_disabled()
    assert town.get_attribute('data-state')=='NARRATING'
    assert page.is_hidden('#arrival button')
    print('6 PASS tap')
    for n in [1,2]:
        page.wait_for_timeout(300)
        page.click('#arrival')
        page.wait_for_timeout(300)
        assert page.locator(f'#arrival p:nth-child({n+1}) .waiting').count()
        page.click('#arrival')
    page.wait_for_selector('#arrival button')
    assert not page.locator('#arrival .waiting').count()
    assert page.locator('#arrival p').count()==3
    assert town.get_attribute('data-state')=='READY_TO_CONTINUE'
    print('7 PASS narration')
    page.click('#arrival button')
    page.wait_for_selector('[data-state=bridge]')
    assert page.is_visible('#riverside img') and not bar.count()
    assert not errors,errors
    print('8 PASS closeup')
    browser.close()
