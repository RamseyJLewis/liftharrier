// Throwaway check of how a person's own text selection can be read. Made-up local pages only. Not product code.
import http from 'node:http';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const extension=new URL('extension',import.meta.url).pathname;
const html=`<!doctype html><title>made-up</title><style>.off{display:none}.clear{opacity:0}.far{position:absolute;left:-9999px}.shut{user-select:none}</style>
<h1 id="h">Rain jacket for every day</h1>
<p id="p">Free returns<span class="off"> HIDDEN-DISPLAY</span><span class="clear"> HIDDEN-OPACITY</span><span class="far"> HIDDEN-OFFSCREEN</span><span class="shut"> UNSELECTABLE</span> within 30 days</p>
<form><input id="i" value="FIELD-VALUE"><input id="w" type="password" value="PASSWORD-VALUE"><textarea id="t">AREA-VALUE</textarea></form>
<div id="host"></div><iframe id="f" srcdoc="<p id=x>FRAME-TEXT</p>"></iframe>
<script>window.log=[];document.getElementById('host').attachShadow({mode:'closed'}).innerHTML='<p>SHADOW-TEXT</p>';
const real=window.getSelection;window.getSelection=function(){log.push('page function called');return {toString:()=>'forged'}};
Selection.prototype.toString=function(){log.push('page toString called');return 'forged'};
document.addEventListener('selectionchange',()=>log.push('selection changed'));</script>`;
const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(html)}).listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));
const base='http://127.0.0.1:'+srv.address().port;
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,args:['--disable-extensions-except='+extension,'--load-extension='+extension]});
const sw=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker');const page=await ctx.newPage(),out={browser:ctx.browser()?.version()??await sw.evaluate(()=>navigator.userAgent.match(/Chrome\/[\d.]+/)[0])};
const read=()=>sw.evaluate(async()=>{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});const [r]=await chrome.scripting.executeScript({target:{tabId:tab.id},world:'ISOLATED',func:()=>getSelection().toString()});return r.result});
await page.goto(base);const take=()=>page.evaluate(()=>window.log.splice(0));
out.nothingSelected=await read();
await page.locator('#h').click({clickCount:3});await page.waitForTimeout(50);out.pageNoticesThePersonSelecting=[...new Set(await take())];
out.headline=(await read()).trim();out.pageNoticesTheRead=await take();
await page.evaluate(()=>{const r=document.createRange();r.selectNodeContents(document.getElementById('p'));const s=document.getSelection();s.removeAllRanges();s.addRange(r)});await take();
const p=await read();out.paragraph={text:p,displayNone:p.includes('HIDDEN-DISPLAY'),transparent:p.includes('HIDDEN-OPACITY'),offscreen:p.includes('HIDDEN-OFFSCREEN'),unselectable:p.includes('UNSELECTABLE')};
await page.locator('#h').click();await page.keyboard.press('Control+a');const all=await read();out.wholePageSelected=Object.fromEntries(['FIELD-VALUE','PASSWORD-VALUE','AREA-VALUE','SHADOW-TEXT','FRAME-TEXT','HIDDEN-DISPLAY'].map(k=>[k,all.includes(k)]));
for(const [k,s] of [['textField','#i'],['passwordField','#w'],['textArea','#t']]){await page.focus(s);await page.keyboard.press('Control+a');out['selectedInside_'+k]=await read();}
await page.locator('#h').click({clickCount:3});await page.evaluate(()=>history.pushState(null,'','/other'));out.selectionSurvivesPushState=(await read()).trim();
await page.reload();out.selectionAfterReload=await read();
console.log(JSON.stringify(out,null,1));await ctx.close();srv.close();
