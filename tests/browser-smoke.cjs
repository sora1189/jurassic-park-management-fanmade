// npx playwright installed separately; run node tests/browser-smoke.cjs
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  const url=process.env.JP_TEST_URL||pathToFileURL(path.resolve('index.html')).href;
  const key='ingen.jp.fixed-park.campaign.v044';
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const tab=async id=>{await page.locator('[data-tab="'+id+'"]:visible').first().click();assert(await page.locator('#other').isVisible());};
  await page.goto(url);await page.locator('#cash').waitFor({state:'visible'});
  assert.match(await page.locator('#cash').innerText(),/750,000/);
  assert.equal(await page.locator('body').evaluate(el=>[...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim().length>100).length),0,'No leaked source');
  for(const id of ['overview','build','dinosaurs','genetics','staff','logistics','tourism','economy','infrastructure','safety','campaign'])await tab(id);
  await tab('logistics');
  await page.locator('input[aria-label="発電燃料 発注基準"]').fill('7');
  await page.getByRole('button',{name:'発電燃料 自動発注',exact:true}).click();
  await page.getByRole('button',{name:'自動発注設定を保存',exact:true}).click();
  let s=await saved();assert.equal(s.operations.autoSupply.rules.fuel.min,7);assert(s.operations.autoSupply.rules.fuel.enabled);
  await page.locator('#next').click();s=await saved();assert.equal(s.day,2);
  await page.reload();await page.locator('#cash').waitFor({state:'visible'});await tab('logistics');
  assert.equal(await page.locator('input[aria-label="発電燃料 発注基準"]').inputValue(),'7');
  assert.equal(await page.getByRole('button',{name:'発電燃料 自動発注',exact:true}).getAttribute('aria-pressed'),'true');
  await tab('overview');await page.getByRole('button',{name:'デモ用パークを準備',exact:true}).click();
  s=await saved();assert.equal(s.day,25);assert(s.operations.park.open);
  await tab('tourism');assert.equal((await saved()).operations.park.open,true);
  await tab('overview');await page.getByRole('button',{name:'デモ開始前のセーブを復元',exact:true}).click();
  s=await saved();assert.equal(s.day,2);assert.equal(s.operations.autoSupply.rules.fuel.min,7);
  assert.deepEqual(errors,[],'No uncaught browser errors');
  console.log('Browser smoke passed: tabs, settings, day advance, reload, demo and restore');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
