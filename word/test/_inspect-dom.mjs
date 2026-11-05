import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, defaultViewport:{width:1440,height:1000}});
const page = await browser.newPage();
await page.goto('http://localhost:5173/', {waitUntil:'networkidle0'});
await page.evaluate(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.textContent?.trim()==='Blank Document' && e.children.length===0);(el?.closest('div[role],button,div')||el)?.click();});
await new Promise(r=>setTimeout(r,1000));
const sel=await page.$('.word-editor-body'); await sel.click();
const para='The old print shop on Alder Street fills every Thursday evening with makers, letterpress printers, ceramicists and photographers who share benches, tools and time. A studio is a place where unfinished things are welcome, and the cross-talk between crafts is the point of the whole arrangement. ';
for(let s=1;s<=4;s++){await page.keyboard.type('Section '+s);await page.keyboard.press('Enter');await page.keyboard.press('Enter');await page.keyboard.type(para.repeat(4));await page.keyboard.press('Enter');await page.keyboard.press('Enter');await new Promise(r=>setTimeout(r,300));}
await new Promise(r=>setTimeout(r,800));
console.log(await page.evaluate(()=>({
  sheets:document.querySelectorAll('.office-word-page').length,
  editors:document.querySelectorAll('.word-editor-body').length,
  editorParents:[...document.querySelectorAll('.word-editor-body')].map(e=>({parent:e.parentElement?.className, page:e.parentElement?.getAttribute('data-page-number'), display:getComputedStyle(e.parentElement).display, rect:e.parentElement?.getBoundingClientRect().toJSON()})),
  sheetRects:[...document.querySelectorAll('.office-word-page')].map(e=>e.getBoundingClientRect().toJSON())
})));
// list buttons in margins dropdown
const info=await page.evaluate(()=>{
  const tab=[...document.querySelectorAll('.ribbon-tab-btn')].find(e=>e.textContent?.trim()==='Layout');tab?.click();return true;
});
await new Promise(r=>setTimeout(r,300));
await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.title==='Margins');b?.click();});
await new Promise(r=>setTimeout(r,300));
console.log(await page.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.textContent?.includes('Narrow')).map(b=>({cls:b.className,txt:b.textContent?.trim().slice(0,60),outer:b.outerHTML.slice(0,200)}))));
await browser.close();
