import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, defaultViewport:{width:1440,height:1000}});
const page = await browser.newPage();
await page.goto('http://localhost:5173/', {waitUntil:'networkidle0'});
await page.evaluate(()=>{
  const el=[...document.querySelectorAll('*')].find(e=>e.textContent?.trim()==='Blank Document' && e.children.length===0);
  (el?.closest('div[role],button,div')||el)?.click();
});
await new Promise(r=>setTimeout(r,1200));
await page.screenshot({path:'/tmp/word-editor-blank.png'});
console.log('pages after open', await page.evaluate(()=>document.querySelectorAll('.office-word-page').length));
const sel = await page.$('.word-editor-body');
await sel.click();
const para='The old print shop on Alder Street fills every Thursday evening with makers, letterpress printers, ceramicists and photographers who share benches, tools and time. A studio is a place where unfinished things are welcome, and the cross-talk between crafts is the point of the whole arrangement. ';
for (let s=1;s<=10;s++){
  await page.keyboard.type('Section '+s, {delay:0});
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.type(para.repeat(4), {delay:0});
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await new Promise(r=>setTimeout(r,350));
  const st=await page.evaluate(()=>({pages:document.querySelectorAll('.office-word-page').length, focusText:(document.activeElement?.textContent||'').length, scroll:document.querySelector('.word-canvas-scroller')?.scrollTop}));
  console.log('after section',s,st);
}
await new Promise(r=>setTimeout(r,1000));
await page.screenshot({path:'/tmp/word-editor-typed.png', fullPage:false});
console.log('final', await page.evaluate(()=>({pages:document.querySelectorAll('.office-word-page').length, status:document.body.innerText.match(/Page \d+ of \d+/)?.[0]})));
await browser.close();
