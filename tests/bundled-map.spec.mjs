import {test,expect} from '@playwright/test';
test('default map starts and drives without external services',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{const url=new URL(route.request().url());return url.origin==='http://127.0.0.1:8000'?route.continue():route.abort()});
 await page.goto('http://127.0.0.1:8000/real-map/');
 await page.locator('#load').click();
 await expect(page.locator('#setup')).toBeHidden({timeout:60000});
 await expect(page.locator('#stats')).toContainText('roads');
 await page.keyboard.down('KeyW');
 await expect.poll(async()=>Number(await page.locator('#speed').innerText()),{timeout:15000}).toBeGreaterThan(10);
 await page.keyboard.up('KeyW');
 await page.locator('#pause').click();
 await expect(page.locator('#pause')).toHaveText('Resume');
 await page.locator('#reset').click();
 await expect(page.locator('#speed')).toHaveText('0');
 expect(errors).toEqual([]);
 await page.screenshot({path:'street-smoke.png'});
});
