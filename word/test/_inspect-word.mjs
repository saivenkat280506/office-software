import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true, defaultViewport:{width:1440,height:1000}});
const page = await browser.newPage();
await page.goto('http://localhost:5173/', {waitUntil:'networkidle0'});
await page.screenshot({path:'/tmp/word-home.png'});
console.log(await page.title());
console.log(await page.evaluate(()=>document.body.innerText.slice(0,2000)));
await browser.close();
