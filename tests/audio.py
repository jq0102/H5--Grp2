"""Measure real Web Audio sources and gain automation in Chromium."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(reduced_motion='reduce')
    p.set_default_timeout(14000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("""window.sources=[];window.channels=new Map()
      const connect=AudioNode.prototype.connect, start=AudioBufferSourceNode.prototype.start
      AudioNode.prototype.connect=function(node,...args){
        channels.set(this,node)
        return connect.call(this,node,...args)
      }
      AudioBufferSourceNode.prototype.start=function(...args){
        sources.push(this)
        return start.apply(this,args)
      }""")
    p.goto('http://localhost:3100/?dev=1')
    p.wait_for_selector('#guide button')
    p.click('#guide h1')
    def playing(seconds):
        p.wait_for_function('n=>sources.some(s=>s.loopEnd===n)',arg=seconds)
    playing(124)
    p.click('#guide button')
    playing(155)
    p.select_option('#jump','oral')
    p.click('.play')
    p.wait_for_function("document.querySelector('audio').currentTime>.6")
    p.click('.play')
    assert p.evaluate('channels.get(sources.find(s=>s.loopEnd===155)).gain.value')<.02
    p.select_option('#jump','repair')
    p.wait_for_function('sources.some(s=>Math.abs(s.buffer.duration-18)<.1)')
    p.wait_for_timeout(1600)
    assert p.evaluate('sources.filter(s=>s.loopEnd===155).length')==1
    assert p.evaluate('channels.get(sources.find(s=>s.loopEnd===155)).gain.value')>.06
    p.select_option('#jump','stamping')
    playing(69)
    p.click('#mixer button')
    p.wait_for_timeout(300)
    assert p.evaluate('channels.get(channels.get(sources.find(s=>s.loopEnd===69))).gain.value')<.001
    assert not errors,errors
    print('PASS BGM 1/2/3, market, duck, resume, mute')
