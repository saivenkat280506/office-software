import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, defaultViewport:{width:1440,height:1000}});
const page = await browser.newPage();
await page.goto('http://localhost:5173/', {waitUntil:'networkidle0'});
await page.evaluate(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.textContent?.trim()==='Blank Document' && e.children.length===0);(el?.closest('div[role],button,div')||el)?.click();});
await new Promise(r=>setTimeout(r,1000));
const sel=await page.$('.word-editor-body'); await sel.click();
const para='The old print shop on Alder Street fills every Thursday evening with makers, letterpress printers, ceramicists and photographers who share benches, tools and time. A studio is a place where unfinished things are welcome, and the cross-talk between crafts is the point of the whole arrangement. ';
for(let s=1;s<=10;s++){await page.keyboard.type('Section '+s);await page.keyboard.press('Enter');await page.keyboard.press('Enter');await page.keyboard.type(para.repeat(4));await page.keyboard.press('Enter');await page.keyboard.press('Enter');await new Promise(r=>setTimeout(r,350));}
await new Promise(r=>setTimeout(r,1000));
console.log(JSON.stringify(await page.evaluate(()=>{
  const pages=[...document.querySelectorAll('.office-word-page')];
  return {pages:pages.length, activeTag:document.activeElement?.className, activeTextLen:document.activeElement?.textContent?.length, activePage:[...document.querySelectorAll('.word-editor-body')].indexOf(document.activeElement), pageTexts:pages.map((p,i)=>({i:i+1, len:p.querySelector('.word-editor-body')?.textContent?.length, head:(p.querySelector('.word-editor-body')?.textContent||'').slice(0,40), tail:(p.querySelector('.word-editor-body')?.textContent||'').slice(-40), blocks:p.querySelector('.word-editor-body')?.children.length}))};
}),null,2));
await browser.close();
