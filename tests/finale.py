"""Static server on port 3100 or pass the offline finale preview path."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(viewport=dict(width=1024,height=768),has_touch=True,reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(15000)
    if len(sys.argv)>1:
        page.context.set_offline(True)
        page.set_content(Path(sys.argv[1]).read_text(),timeout=60000)
    else:
        page.goto('http://localhost:3100/?dev=1')
    page.select_option('#jump','studioEnd')
    page.wait_for_selector('.stone:enabled')
    assert page.text_content('output')=='0/3'
    for n in range(3):
        page.wait_for_selector('.stone:enabled')
        assert page.locator('.stone:enabled').count()==1
        page.tap('.stone:nth-child('+str(n+1)+')')
        page.wait_for_selector('.imprint:nth-last-child('+str(3-n)+'):visible')
    page.wait_for_selector('.oral audio',state='attached')
    if page.eval_on_selector('.oral audio','e=>e.paused'):page.tap('.play')
    page.wait_for_function("document.querySelector('.oral audio').currentTime>0.1")
    page.tap('.play')
    box=page.locator('.oral').bounding_box()
    for seconds,expected in [(1,'那在桥旁边长大'),(9.8,''),(12.8,'9月重阳节')]:
        page.eval_on_selector('.oral audio','(a,t)=>a.currentTime=t',seconds)
        page.wait_for_function("s=>document.querySelector('.subtitle').textContent===s",arg=expected)
        assert page.locator('.oral').bounding_box()==box
    page.tap('.restart')
    page.wait_for_function("document.querySelector('.oral audio').currentTime<1")
    page.eval_on_selector('.oral audio','a=>a.currentTime=32')
    page.wait_for_selector('[data-stage=epilogue]')
    bounds=page.locator(".mounted").bounding_box()
    page.evaluate("window.scenery=document.querySelector('.landscape')")
    page.tap('.reflection button')
    page.wait_for_selector('[data-stage=insight]')
    assert bounds==page.locator(".mounted").bounding_box()
    assert page.evaluate("scenery===document.querySelector('.landscape')")
    page.tap('.reflection button')
    page.tap('.sources')
    assert page.locator('.list a').count()==18
    page.tap('.dismiss')
    page.tap('.again')
    page.tap('.confirm button:last-child')
    page.wait_for_selector('#guide button')
    assert page.text_content('output')=='0/3'
    page.evaluate("document.dispatchEvent(new CustomEvent('next-section',{detail:'chapter-three-complete'}))")
    assert not page.locator('#finale').count()
    assert not errors,errors
    print('PASS finale')
