"""Measure the real animated hub handoff, including the last market section."""
from playwright.sync_api import sync_playwright

url='http://localhost:3100/'
done='panorama mapIntro fair damaged river dock waterside riverReturn people alley'.split()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for width,height,touch in [(1366,768,False),(1024,768,True)]:
        p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch)
        p.set_default_timeout(18000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        p.goto(url+'README.md')
        p.evaluate("d=>localStorage.setItem('jinze.v2',JSON.stringify(d))",
            dict(version=2,sectionCount=11,done=done,count=2,node=dict(name='hub',data=dict(focus=True))))
        p.add_init_script("""window.tracks=[]
          const start=AudioBufferSourceNode.prototype.start
          AudioBufferSourceNode.prototype.start=function(...args){
            if(this.loop)tracks.push(this.loopEnd)
            return start.apply(this,args)
          }""")
        p.goto(url)
        click=p.tap if touch else p.click
        click('#hub .active')
        p.wait_for_selector('.prize')
        for file in ['temple.png','water.png','market.png','interview.mp3','03.mp3']:
            assert p.evaluate("file=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/'+file))",file),file
        click('.prize .advance')
        p.wait_for_selector('#hub .active')
        p.evaluate("""()=>{
          const button=document.querySelector('#hub .active')
          button.addEventListener('click',()=>{
            const t=performance.now()
            const ms=()=>Math.round(performance.now()-t)
            const metric=window.metric={}
            requestAnimationFrame(()=>{
              metric.feedback=ms()
              metric.ink=!!document.querySelector('.finale-ink')
              button.click()
            })
            const observer=new MutationObserver(()=>{
              if(document.querySelector('#finale')){
                metric.ready??=ms()
                if(!document.querySelector('.finale-ink')){
                  metric.end=ms()
                  observer.disconnect()
                }
              }
            })
            observer.observe(document.body,{childList:true})
          },{once:true,capture:true})
        }""")
        click('#hub .active')
        p.wait_for_function("window.metric?.end")
        metric=p.evaluate('metric')
        print(width,metric,flush=True)
        assert metric['ink'] and metric['ready']<metric['end']
        assert p.locator('#finale').count()==p.locator('.stone:enabled').count()==1
        assert p.eval_on_selector_all('#finale img','imgs=>imgs.every(i=>i.complete&&i.naturalWidth)')
        assert p.locator('.painting canvas').count()==2
        assert p.evaluate('tracks.filter(t=>t===69).length')==1
        click('#step-back')
        p.wait_for_selector('#hub .active')
        assert '终章' in p.inner_text('#hub .active') and not errors,errors
        p.close()
