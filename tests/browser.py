from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:3100/demo.html')
    page.wait_for_timeout(400)
    assert not errors, errors
    world = page.locator('#world')
    notice = page.locator('#notice')
    for w,h in [(1920,1080),(2400,650),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(100)
        box = world.bounding_box()
        assert abs(box['width']/box['height']-3)<.001
        assert abs(box['height']-page.locator('main').bounding_box()['height'])<1
        assert abs(box['x']-max(0,(w-box['width'])/2))<1
    person = page.locator('[data-id=person]')
    person.click()
    assert '已点击人物' in notice.inner_text()
    page.click('#reset')
    box = person.bounding_box()
    x,y = box['x']+50,box['y']+80
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(1,y,steps=10)
    assert world.bounding_box()['x'] < -100
    page.mouse.move(x,y)
    page.mouse.up()
    assert '已点击' not in notice.inner_text()
    page.locator('[data-id=object]').tap()
    assert '已点击物件' in notice.inner_text()
    cdp = page.context.new_cdp_session(page)
    for action,pts in [('touchStart',[950]),('touchMove',[500]),('touchMove',[5]),('touchEnd',[])]:
        cdp.send('Input.dispatchTouchEvent',dict(type=action,touchPoints=[dict(x=v,y=400) for v in pts]))
    page.wait_for_timeout(150)
    box = world.bounding_box()
    assert abs(box['x']+box['width']-1024)<1
    page.locator('[data-id=area]').tap()
    assert '已点击区域' in notice.inner_text()
    page.emulate_media(reduced_motion='reduce')
    page.set_viewport_size(dict(width=2400,height=650))
    page.wait_for_timeout(150)
    def pixels():
        from PIL import Image
        import io
        shot = Image.open(io.BytesIO(world.screenshot()))
        return [shot.getpixel((int(shot.width*f),60)) for f in (.15,.51,.85)]
    start = pixels()
    for i in range(1,4):
        page.click('#unlock')
        assert [a!=b for a,b in zip(start,pixels())] == [n<i for n in range(3)]
        page.click('nav button:last-child')
        assert page.inner_text('strong') == f'{i} / 3'
        assert [a!=b for a,b in zip(start,pixels())] == [n<i for n in range(3)]
        assert person.bounding_box()['x']>page.locator('[data-id=object]').bounding_box()['x']
        page.click('nav button:first-child')
    assert page.is_disabled('#unlock')
    page.click('#reset')
    assert pixels()==start
    page.set_viewport_size(dict(width=768,height=1024))
    assert page.is_visible('#rotate')
    assert not errors, errors
    browser.close()
    print('Browser checks passed')
