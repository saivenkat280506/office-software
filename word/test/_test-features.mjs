import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, defaultViewport:{width:1440,height:1000}});
const page = await browser.newPage();
await page.goto('http://localhost:5173/', {waitUntil:'networkidle0'});
await page.evaluate(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.textContent?.trim()==='Blank Document' && e.children.length===0);(el?.closest('div[role],button,div')||el)?.click();});
await new Promise(r=>setTimeout(r,1000));
const sel=await page.$('.word-editor-body'); await sel.click();
const para='The old print shop on Alder Street fills every Thursday evening with makers, letterpress printers, ceramicists and photographers who share benches, tools and time. A studio is a place where unfinished things are welcome, and the cross-talk between crafts is the point of the whole arrangement. ';
for(let s=1;s<=4;s++){await page.keyboard.type('Section '+s);await page.keyboard.press('Enter');await page.keyboard.press('Enter');await page.keyboard.type(para.repeat(4));await page.keyboard.press('Enter');await page.keyboard.press('Enter');await new Promise(r=>setTimeout(r,300));}
await new Promise(r=>setTimeout(r,700));
const state=()=>page.evaluate(()=>({pages:document.querySelectorAll('.office-word-page').length,status:document.body.innerText.match(/Page \d+ of \d+/)?.[0],editor:[...document.querySelectorAll('.word-editor-body')].map(e=>e.textContent.length)}));
console.log('initial', await state());
const clickText=async(text, role='button')=>{const ok=await page.evaluate((t,r)=>{const els=[...document.querySelectorAll(r+',button,[role=button],div,span')].filter(e=>e.textContent?.trim()===t);const el=els[els.length-1];if(!el)return false;el.click();return true;},text,role);await new Promise(r=>setTimeout(r,500));return ok;};
// Layout tab
await clickText('Layout'); console.log('layout tab');
await clickText('Margins: Normal'); // may not match exactly
// click dropdown item
console.log('margins dropdown opened?', await page.evaluate(()=>document.body.innerText.includes('Normal (Top 1')));
await page.evaluate(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.textContent?.includes('Narrow (Top 0.5'));el?.click();});
await new Promise(r=>setTimeout(r,800));
console.log('after narrow', await state());
await page.screenshot({path:'/tmp/word-narrow.png'});
// Design tab page border
await clickText('Design');
await page.evaluate(()=>{const btn=document.querySelector('button[title="Page Borders"]');btn?.click();});
await new Promise(r=>setTimeout(r,400));
console.log('border menu', await page.evaluate(()=>document.body.innerText.includes('Box Border')));
await page.evaluate(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.textContent?.trim()==='Box Border');el?.click();});
await new Promise(r=>setTimeout(r,700));
console.log('after border', await state());
await page.screenshot({path:'/tmp/word-border.png'});
// Home line spacing 2.0
await clickText('Home');
await page.evaluate(()=>{const btn=document.querySelector('button[title="Line and Paragraph Spacing"]');btn?.click();});
await new Promise(r=>setTimeout(r,400));
console.log('spacing menu', await page.evaluate(()=>document.body.innerText.includes('Line Spacing')));
await page.evaluate(()=>{const els=[...document.querySelectorAll('*')].filter(e=>e.textContent?.trim()==='2.0');els[els.length-1]?.click();});
await new Promise(r=>setTimeout(r,800));
console.log('after 2.0 spacing', await state());
await page.screenshot({path:'/tmp/word-spacing.png'});
await browser.close();
