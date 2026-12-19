"""Validate old V2 saves, preview isolation and confirmed restart on the static server."""
from playwright.sync_api import sync_playwright

url='http://localhost:3100/'
first=['panorama','mapIntro','fair','damaged']
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    context=browser.new_context(viewport=dict(width=1024,height=768),has_touch=True,reduced_motion='reduce')
    page=context.new_page()
    page.set_default_timeout(12000)
    page.goto(url)
    page.wait_for_selector('#guide button')
    def seed(done,count,name,preview=False):
        # Write in another document after leaving the game, so pagehide cannot overwrite it.
        page.goto(url+'README.md')
        page.evaluate("(data)=>localStorage.setItem('jinze.v2',JSON.stringify(data))",
            dict(version=2,done=done,count=count,opened=True,marks=3,
                 node=dict(name=name,data=dict(preview=preview))))
        page.goto(url)
    def save():
        return page.evaluate("JSON.parse(localStorage['jinze.v2'])")
    def fresh():
        page.wait_for_selector('#guide button')
        assert page.locator('#guide .locked').count()==3
        assert save()['count']==save()['marks']==0 and save()['done']==[]
        page.tap('#guide button')
        page.wait_for_selector('#hub .active')
        assert '桥边寻迹' in page.inner_text('#hub .active')
        assert page.locator('#hub .locked').count()==10
        assert page.eval_on_selector('.land canvas',"""c=>{
          const before=c.toDataURL()
          c.getContext('2d').drawImage(document.querySelector('#mount img[src*="lineart"]'),0,0)
          return before===c.toDataURL()
        }""")
    fresh()
    seed(first,1,'river',True)
    fresh()
    seed(['fair','damaged','river'],3,'people')
    fresh()
    # An out-of-order entry cannot close the gap or unlock later memories.
    seed(['panorama','fair'],0,'hub')
    page.wait_for_selector('#hub .active')
    assert save()['done']==['panorama'] and '桥庙相连' in page.inner_text('#hub .active')
    seed(first,1,'route')
    page.wait_for_selector('[data-stage=route]')
    assert save()['done']==first+['river']
    for old,n,label in [(['river'],8,'空巷寻访'),(['river','people'],11,'终章')]:
        seed(first+old,len(old)+1,'hub')
        page.wait_for_selector('#hub .active')
        assert page.locator('#hub .done').count()==n and label in page.inner_text('#hub .active')
        assert save()['sectionCount']==11
        assert page.eval_on_selector_all('.anchors button',"""buttons=>{
          const boxes=buttons.map(b=>b.getBoundingClientRect())
          return boxes.every((a,i)=>boxes.slice(i+1).every(b=>
            a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top))
        }""")
    seed(first,1,'start')
    page.wait_for_selector('#guide button')
    assert page.locator('#guide .locked').count()==2
    page.tap('#guide button:first-of-type')
    page.wait_for_selector('#hub .active')
    assert '桥与流水' in page.inner_text('#hub .active')
    saved=save()
    preview=context.new_page()
    preview.goto(url+'?dev=1')
    for name,n in [('river',1),('people',2)]:
        preview.select_option('#jump',name)
        preview.wait_for_selector('[data-stage='+name+'] .note')
        assert preview.get_attribute('#collection','data-count')==f'{n}/3'
    preview.select_option('#jump','start')
    preview.wait_for_selector('#guide button')
    assert preview.locator('#guide .locked').count()==3
    preview.close()
    assert save()==saved
    page.once('dialog',lambda d:d.dismiss())
    page.tap('.restart-journey')
    assert save()==saved
    page.once('dialog',lambda d:d.accept())
    page.tap('.restart-journey')
    fresh()
    print('PASS clean canvas, invalid saves, real progress, test isolation and reset')
