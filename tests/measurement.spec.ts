import {test, expect, type Page} from '@playwright/test';
import {preferenceKey} from '../app/attribution';

const button = (page:Page,name:string) => page.getByRole('button',{name,exact:true}).click();
const events = (page:Page) => page.evaluate(()=>window.dataLayer ?? []);
const stored = (page:Page) => page.evaluate(k=>JSON.parse(localStorage.getItem(k) || 'null'),preferenceKey);
async function fill(page:Page) {
  await page.getByLabel('Full name').fill('Morgan Example');
  await page.getByLabel('Work email').fill('alex@example.invalid');
  await page.getByLabel('Company').fill('Fictional Co');
}
test.beforeEach(async({page})=>{
  await page.goto('/?utm_source=search&gclid=test123');
  await expect(page.getByRole('button',{name:'Accept'})).toBeVisible();
  expect(await events(page)).toEqual([]);
  expect(await stored(page)).toBeNull();
});

test('failed submit, retry and repeat request',async({page})=>{
  await button(page,'Accept');
  await fill(page);
  await page.route('**/api/demo',route=>route.fulfill({status:500,json:{accepted:false}}),{times:1});
  await button(page,'Request a demo');
  await expect(page.getByText(/Request failed/)).toBeVisible();
  expect(await events(page)).toHaveLength(2);
  for(let n=0;n<2;n++){
    if(n){await button(page,'Try another request');await fill(page)}
    const pending=page.waitForResponse('**/api/demo');
    await button(page,'Request a demo');
    const response=await (await pending).json();
    await expect(page.getByText('Test request accepted')).toBeVisible();
    expect((await events(page)).at(-1)).toMatchObject({event:'generate_lead',event_id:response.id});
  }
  const data=await events(page) as {event:string,event_id:string,simulated:boolean}[];
  expect(data.map(x=>x.event)).toEqual(['page_view','form_start','generate_lead','form_start','generate_lead']);
  expect(new Set(data.map(x=>x.event_id)).size).toBe(5);
  expect(data.every(x=>x.simulated)).toBeTruthy();
  expect(JSON.stringify(data)).not.toMatch(/Morgan|alex|Fictional|test123|utm_source/);
});
test('mobile denial allows form but emits nothing',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await button(page,'Decline');
  await fill(page);
  await button(page,'Request a demo');
  await expect(page.getByText('Test request accepted')).toBeVisible();
  expect(await events(page)).toEqual([]);
  expect((await stored(page)).first_touch).toBeUndefined();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
test('preserve first touch, then clear on withdrawal',async({page})=>{
  await button(page,'Accept');
  const original=(await stored(page)).first_touch;
  expect(original).toMatchObject({utm_source:'search',gclid:'test123',consent:'granted',
    landing_page:new URL(page.url()).origin+'/',referrer:''});
  expect(Date.parse(original.captured_at)).toBeGreaterThan(0);
  await page.goto('/?utm_source=social');
  await expect.poll(()=>events(page)).toHaveLength(1);
  expect((await stored(page)).first_touch).toEqual(original);
  await button(page,'Privacy preferences');
  await button(page,'Decline');
  await fill(page);
  expect((await stored(page)).first_touch).toBeUndefined();
  expect(await events(page)).toHaveLength(1);
});

test('production hostname gates GTM and keeps ad consent denied',async({page})=>{
  const origin='https://paid-ad-ops-ashy.vercel.app';
  const scripts:string[]=[];
  await page.route(origin+'/**',async route=>{
    const u=new URL(route.request().url());
    const response=await page.request.get('http://127.0.0.1:3246'+u.pathname+u.search);
    await route.fulfill({response});
  });
  await page.route('https://www.googletagmanager.com/**',route=>{
    scripts.push(route.request().url());
    return route.fulfill({contentType:'application/javascript',body:'/* stub */'});
  });
  await page.goto(origin+'/?secret=private');
  await button(page,'Decline');
  expect(scripts).toEqual([]);
  await button(page,'Privacy preferences');
  await button(page,'Accept');
  await expect.poll(()=>scripts.length).toBe(1);
  const data=await events(page);
  expect(data[0]).toMatchObject({0:'consent',1:'default',2:{analytics_storage:'denied'}});
  expect(data[2]).toMatchObject({0:'consent',1:'update',2:{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'}});
  expect(JSON.stringify(data)).not.toContain('secret');
  await button(page,'Privacy preferences');
  await button(page,'Decline');
  expect((await events(page)).at(-1)).toMatchObject({1:'update',2:{analytics_storage:'denied'}});
});
