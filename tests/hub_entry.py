"""Check the actual ink reveal, with animations enabled, on a fresh visit."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(viewport=dict(width=1366, height=768))
    page.goto('http://localhost:3100/')
    page.wait_for_selector('#guide button')
    assert not page.is_visible('#jump')
    page.evaluate("""() => {
      window.framesChecked = []
      requestAnimationFrame(function check(){
        const land = document.querySelector('#hub .land')
        if (land) {
          const canvas = land.querySelector('canvas')
          const ink = document.querySelector('#ink')
          framesChecked.push({
            covered: !ink.hidden,
            width: canvas.width,
            clip: getComputedStyle(land).clipPath,
            rolling: !!land.querySelector('i') || !!land.getAnimations().length,
            opaque: canvas.getContext('2d').getImageData(2100,360,1,1).data[3]
          })
        }
        requestAnimationFrame(check)
      })
    }""")
    page.click('#guide button')
    page.wait_for_selector('#hub .active')
    page.wait_for_timeout(2800)
    frames = page.evaluate('framesChecked')
    assert frames[0]['covered'] and not frames[-1]['covered']
    assert all(f['width']==2172 and f['opaque'] and f['clip']=='none' and not f['rolling'] for f in frames), frames[0]
    print('PASS ink reveal', len(frames), 'frames')
