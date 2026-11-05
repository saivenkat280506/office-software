import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, defaultViewport:{width:1440,height:1000}});
const page = await browser.newPage();
await page.goto('http://localhost:5173/', {waitUntil:'networkidle0'});
await page.evaluate(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.textContent?.trim()==='Blank Document' && e.children.length===0);(el?.closest('div[role],button,div')||el)?.click();});
await new Promise(r=>setTimeout(r,1000));
const sel=await page.$('.office-word-page .word-editor-body'); await sel.click();
const para='The old print shop on Alder Street fills every Thursday evening with makers, letterpress printers, ceramicists and photographers who share benches, tools and time. A studio is a place where unfinished things are welcome, and the cross-talk between crafts is the point of the whole arrangement. ';
for(let s=1;s<=4;s++){await page.keyboard.type('Section '+s);await page.keyboard.press('Enter');await page.keyboard.press('Enter');await page.keyboard.type(para.repeat(4));await page.keyboard.press('Enter');await page.keyboard.press('Enter');await new Promise(r=>setTimeout(r,300));}
await new Promise(r=>setTimeout(r,800));
console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('.office-word-page')].map((p,i)=>({page:i+1, rect:p.querySelector('.word-editor-body')?.getBoundingClientRect().toJSON(), scrollH:p.querySelector('.word-editor-body')?.scrollHeight, clientH:p.querySelector('.word-editor-body')?.clientHeight, blocks:[...p.querySelector('.word-editor-body').children].map(c=>({tag:c.tagName, txt:(c.textContent||'').slice(0,30), len:(c.textContent||'').length, h:c.getBoundingClientRect().height}))}))),null,2));
await browser.close();
