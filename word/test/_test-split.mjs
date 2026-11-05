import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, defaultViewport:{width:1440,height:1000}});
const page = await browser.newPage();
await page.goto('http://localhost:5173/', {waitUntil:'networkidle0'});
const para='The old print shop on Alder Street fills every Thursday evening with makers, letterpress printers, ceramicists and photographers who share benches, tools and time. A studio is a place where unfinished things are welcome, and the cross-talk between crafts is the point of the whole arrangement. ';
const html=Array.from({length:4},(_,i)=>`<p>Section ${i+1}</p><p><br></p><p>${para.repeat(4)}</p><p><br></p><p><br></p>`).join('');
const result=await page.evaluate(async(h)=>{
  const m=await import('/src/components/WordCanvas.tsx');
  const pages=m.splitHtmlIntoPages(h, 852);
  return pages.map(p=>{const d=document.createElement('div');d.innerHTML=p;return {html:p.slice(0,80), text:d.textContent.length, tail:d.textContent.slice(-40), blocks:[...d.children].map(c=>({tag:c.tagName,len:(c.textContent||'').length}))};});
},html);
console.log(JSON.stringify(result,null,2));
await browser.close();
