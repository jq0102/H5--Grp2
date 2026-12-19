"""Run with the repository served on localhost:3100."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    for touch in (False, True):
        page = browser.new_page(has_touch=touch, reduced_motion='reduce',
            viewport=dict(width=1024 if touch else 1440, height=768 if touch else 900))
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(12000)
        page.goto('http://localhost:3100/?dev=1')
        click = page.tap if touch else page.click
        page.select_option('#jump', 'comparison')
        click('.dots button:nth-of-type(2)')
        click('.dots button:nth-of-type(3)')
        click('.ending button')
        page.wait_for_selector('#hub .done')
        click('#step-back')
        page.wait_for_selector('.ending button')
        assert page.inner_text('.dots span').endswith('3/3')
        page.select_option('#jump','damaged')
        page.wait_for_selector('#restore .hint')
        page.mouse.move(380, 245)
        page.mouse.down()
        page.mouse.move(235, 245, steps=6)
        page.mouse.up()
        assert page.is_visible('.hint')
        assert page.eval_on_selector('#panorama-position', 'e=>+e.value>0')
        page.eval_on_selector('#panorama-position', 'e=>{e.value=0;e.dispatchEvent(new Event("input"))}')
        (page.touchscreen.tap if touch else page.mouse.click)(340, 220)
        click('.discovery button')
        page.wait_for_selector('.oral')
        assert page.inner_text('output') == '0/3'
        assert page.eval_on_selector('audio','e=>e.paused')
        click('.play')
        page.wait_for_function("document.querySelector('audio').currentTime>.15")
        click('.play')
        for t, caption, photo in [(23,'38年正月初四','old'),(35,'92年','rebuilt'),(43,'这个这些','festival')]:
            page.eval_on_selector('.oral input', """(e,t)=>{
                e.value=t/document.querySelector('audio').duration
                e.dispatchEvent(new Event('input'))
            }""", t)
            assert caption in page.inner_text('.subtitle')
            assert photo in page.get_attribute('.shown img', 'src')
        click('.restart')
        page.wait_for_selector('.record.shown', state='detached')
        page.evaluate("window.recording=document.querySelector('audio');recording.currentTime=recording.duration-.4")
        page.wait_for_selector('.award button:enabled')
        assert page.inner_text('output') == '1/3'
        assert page.locator('li.locked').count() == 2
        assert page.evaluate("recording.paused")
        assert page.eval_on_selector('.roll canvas', """async c=>{
            const ctx=c.getContext('2d'),img=document.querySelector('#mount img[src*="lineart"]')
            const before=ctx.getImageData(0,0,2172,724).data
            ctx.drawImage(img,0,0)
            const after=ctx.getImageData(0,0,2172,724).data
            function equal(x,y,w,h){
              for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)
                if(before[(j*2172+i)*4]!==after[(j*2172+i)*4])return false
              return true
            }
            return equal(760,0,1412,724)&&equal(350,477,165,240)&&!equal(240,220,140,70)
        }""")
        click('#step-back')
        click('.resume')
        page.wait_for_selector('.award button:enabled')
        assert page.inner_text('output') == '1/3'
        assert page.locator('#restore').count() == 1
        click('#step-back')
        click('#step-back')
        click('.play')
        page.evaluate("window.lastAudio=document.querySelector('audio')")
        page.select_option('#jump','damaged')
        page.wait_for_selector('.hint')
        assert page.evaluate("lastAudio.paused")
        assert page.inner_text('output') == '1/3' and not errors, errors
        print('PASS restore touch=',touch,flush=True)
        page.close()
