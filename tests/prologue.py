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
    page.evaluate('''() => {
      window.notes=[]
      const proto=AudioBufferSourceNode.prototype
      for(const action of ['start','stop']){
        const original=proto[action]
        proto[action]=function(...args){
          window.notes.push([action,this.buffer.duration,this.context.state])
          return original.apply(this,args)
        }
      }
    }''')
    page.wait_for_selector('[data-phase=rolled]')
    page.wait_for_timeout(700)
    assert page.is_hidden('section') and page.is_visible('#unroll')
    closed=page.locator('#mount').bounding_box()
    target='#unroll span' if len(sys.argv)>1 else '#unroll i'
    page.locator(target).click()
    assert page.is_disabled('#unroll')
    page.mouse.click(720,660)
    page.wait_for_timeout(1150)
    assert page.is_visible('[data-phase=unrolling]') and page.is_hidden('section')
    assert page.locator('.roller').count()==2
    page.wait_for_selector('[data-phase=observing]')
    assert page.locator('.roller').count()==0
    assert page.locator('#mount').bounding_box()==closed
    page.wait_for_timeout(1400)
    assert page.is_hidden('section')
    page.wait_for_selector('[data-phase=typing]')
    page.wait_for_function("""()=>{const p=document.querySelector("article p");return p.querySelector("span:not(.waiting)") && !!p.querySelector(".waiting")}""",timeout=4000)
    first=page.locator('article').first.locator('p')
    assert 0<first.locator('span:not(.waiting)').count()<18
    assert page.is_hidden('button') and page.is_disabled('button')
    assert page.is_hidden('li:first-child')
    before=page.locator('#mount').bounding_box()
    panel_box=page.locator('section').bounding_box()
    sizes=[]
    for i,title in enumerate(['你的身份','故事背景','你的任务'],1):
        page.wait_for_selector(f'section[data-stage="{i}"]')
        if i>1: page.wait_for_timeout(950)
        assert page.inner_text('h1')==title
        assert page.locator('article:visible').count()==1
        text=page.locator('article:visible p').first
        sizes.append(text.evaluate('e=>getComputedStyle(e).fontSize'))
        assert page.locator('section').bounding_box()==panel_box
        assert page.locator('#mount').bounding_box()==before
        if i==1:
            assert first.evaluate('e=>e.scrollWidth<=e.clientWidth && e.clientHeight<=parseFloat(getComputedStyle(e).lineHeight)+1')
        if i==2:
            lines=page.locator('article:visible p')
            assert lines.all_text_contents()==['金泽素以古桥闻名。', '你查阅了大量资料，描绘出一座座古桥、河道和沿岸屋舍。', '可当画作即将完成时，', '你却发现：画里的建筑清晰可见，整座古镇却显得空荡荡的。', '明明已经画出了金泽，为什么这幅画还是少了些什么？']
            assert lines.evaluate_all("""ps=>ps.every(p=>getComputedStyle(p).textAlign==='center'
                && p.scrollWidth<=p.clientWidth && p.clientHeight<=parseFloat(getComputedStyle(p).lineHeight)+1)""")
        if i!=3: assert page.is_hidden('li:first-child')
        if len(sys.argv)==1:
            page.click('#heading')
            page.wait_for_timeout(130)
            assert not text.locator('.waiting').count()
        if i<3:
            page.wait_for_selector('#continue-hint')
            notes=page.evaluate('window.notes')
            assert notes and notes[-1][0]=='stop',notes
            assert all(15<duration<16 and state=='running' for _,duration,state in notes)
            page.wait_for_timeout(1700 if i==1 else 300)
            assert page.inner_text('h1')==title and notes==page.evaluate('window.notes')
            page.click('#continue-hint')
    assert len(set(sizes))==1
    page.wait_for_selector('[data-phase=intro]')
    assert page.is_hidden('#continue-hint')
    log=page.evaluate('window.notes')
    assert [entry[0] for entry in log]==['start','stop']*(len(log)//2)
    print('audio segments',len(log)//2)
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
        assert panel["y"]>0
        assert box["y"]>panel['y']+panel['height']
        assert abs(box['x']+box['width']/2-w/2)<1
        assert box['y']+box['height']<=h
        if h>=700:
            assert page.locator('article:visible').evaluate('n=>n.scrollHeight<=n.clientHeight+1')
    page.set_viewport_size(dict(width=1024,height=768))
    paper=page.locator('#mount img').last.bounding_box()
    page.click('button')
    page.wait_for_selector('#ink',timeout=5000)
    assert page.is_disabled('button')
    page.wait_for_timeout(1100)
    assert page.locator('#mount img').last.bounding_box()==paper
    page.wait_for_selector('[data-phase=bridge]',timeout=12000)
    assert page.is_visible('#town') and page.is_hidden('#room') and page.is_hidden('section')
    assert not errors,errors
    if len(sys.argv)==1:
        touch=browser.new_page(has_touch=True,reduced_motion='reduce',viewport=dict(width=1024,height=768))
        touch.goto(url)
        touch.tap("#unroll")
        for i in range(2): touch.tap("#continue-hint")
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
