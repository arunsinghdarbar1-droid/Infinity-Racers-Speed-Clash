from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(1280,900),(390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=width<500)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_content((Path(__file__).resolve().parent.parent/'index.html').read_text())
        page.locator('#start').click()
        page.wait_for_timeout(250)
        assert page.locator('#overlay').is_hidden()
        assert int(page.locator('#score').inner_text())>0
        page.locator('#left').click()
        page.keyboard.press('ArrowRight')
        page.locator('#pause').click()
        assert page.locator('#headline').inner_text()=='Paused'
        page.locator('#start').click()
        assert page.locator('#overlay').is_hidden()
        page.evaluate('s.items=[{lane:s.x,z:.879,kind:"traffic",pace:1,color:"#fff"}]; s.spawn=100')
        page.wait_for_function("document.getElementById('headline').textContent === 'Race over'")
        assert int(page.locator('#best').inner_text())>0
        page.locator('#start').click()
        assert page.locator('#overlay').is_hidden()
        assert not errors, errors
        print(f'PASS {width}x{height}: start, scoring, steering input, pause/resume, forced collision, best score, restart; no page errors')
        page.close()
    browser.close()
