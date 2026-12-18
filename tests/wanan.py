from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium')
 for w,h in [(1440,900),(1024,768),(1280,720)]:
  a=b.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce',has_touch=w==1024)
  a.set_default_timeout(15000)
  errors=[]
  a.on('pageerror',lambda e:errors.append(str(e)))
  a.on('console',lambda msg: print(msg.text[:140]) if msg.type=='error' else None)
  if len(sys.argv)>1:
   a.context.set_offline(True)
   a.set_content(Path(sys.argv[1]).read_text(),timeout=45000)
  else:a.goto('http://localhost:3100/?dev=1')
  tap=a.tap if w==1024 else a.click
  a.select_option('#jump','book')
  tap('#archive button')
  a.wait_for_selector('.fragment small')
  tap('.fragment')
  a.wait_for_selector('.question')
  a.mouse.click(w*.4,h*.39)
  assert a.locator('.question').count()
  tap('.arch')
  a.wait_for_selector('.citation button')
  tap('.photo')
  tap('.magnify button')
  tap('.citation button')
  a.wait_for_selector('.pin')
  pins=a.locator('.pin')
  cdp=a.context.new_cdp_session(a)
  def drag(i,j):
   def pt(i):
    r=pins.nth(i).bounding_box()
    return (r['x']+r['width']/2,r['y']+r['height']/2)
   x,y=pt(i)
   X,Y=pt(j)
   if w==1024:
    for kind,u,v in [('touchStart',x,y),('touchMove',X,Y),('touchEnd',X,Y)]:
     cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[] if kind=='touchEnd' else [dict(x=u,y=v)]))
   else:
    a.mouse.move(x,y);a.mouse.down();a.mouse.move(X,Y,steps=5);a.mouse.up()
   a.wait_for_timeout(100)
  drag(0,3)
  assert a.inner_text('.operation small').endswith('0/2')
  drag(*( (2,3) if w==1024 else (0,1) ))
  assert a.inner_text('.operation small').endswith('1/2')
  drag(*( (1,0) if w==1024 else (3,2) ))
  a.wait_for_selector('small.relation-action')
  drawing=a.locator('.drawing')
  before=drawing.bounding_box()
  assert drawing.locator('line').count()==2
  tap('small.relation-action')
  a.wait_for_selector('button.relation-action')
  assert a.inner_text('button.relation-action')=='顺着桥头老街去看看'
  assert not a.locator('#archive').count()
  assert drawing.bounding_box()==before and drawing.locator('line').count()==2
  assert '金泽地处江南水网地区' in a.inner_text('.meaning')
  a.evaluate("document.addEventListener('next-section',e=>window.dest=e.detail)")
  tap('button.relation-action')
  assert a.evaluate('window.dest')=='old-street'
  a.wait_for_selector('.fair-intro small')
  for key in ['button.relation-action','small.relation-action','.operation small','.operation small','.citation button','.question','.fragment small','#archive button']:
   tap('#step-back')
   a.wait_for_selector(key)
   if key=='.operation small':print(a.inner_text(key))
  for key,selector in [('mapIntro','.fragment small'),('wanan','.arch'),('records','.citation button'),('links','.pin'),('meaning','small.relation-action'),('summary','button.relation-action')]:
   a.select_option('#jump',key)
   a.wait_for_selector(selector)
   assert a.locator('#wanan').count()==1
   assert a.inner_text('output')=='0/3'
  assert not errors,errors
  print('passed',w)
  a.close()
