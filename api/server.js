import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here=path.dirname(fileURLToPath(import.meta.url));
const port=Number(process.env.PORT||8080);
const apiKey=process.env.OPENAI_API_KEY||'';
const model=process.env.OPENAI_MODEL||'gpt-6.2-sol';
const limit=Number(process.env.RATE_LIMIT_PER_MINUTE||20);
const windowMs=60_000;
const buckets=new Map();
const privacy=await readFile(path.join(here,'public','privacy.html'));

function send(res,status,payload,headers={}){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});
  res.end(JSON.stringify(payload));
}
function rateAllowed(ip){
  const now=Date.now();let entry=buckets.get(ip);
  if(!entry||now-entry.start>=windowMs){entry={start:now,count:0};buckets.set(ip,entry)}
  entry.count++;return entry.count<=limit;
}
function readBody(req){return new Promise((resolve,reject)=>{
  let body='';req.on('data',chunk=>{body+=chunk;if(body.length>32_000){reject(new Error('Request too large'));req.destroy()}});
  req.on('end',()=>{try{resolve(JSON.parse(body||'{}'))}catch{reject(new Error('Invalid JSON'))}});req.on('error',reject);
})}
function makePrompt(d){
  return `You are an expert English-to-Arabic app localizer. Produce one polished Arabic translation for the exact market and audience below. Use the requested Arabic voice naturally; do not force slang. Preserve placeholders, key meaning, names, numbers, URLs and product terms. Do not add claims. If an ambiguity makes accurate localization unsafe, return a concise question instead of guessing. Output only the localized Arabic string, without quotes or commentary.\n\nString key: ${d.key}\nTarget country: ${d.market}\nLanguage profile: ${d.languageProfile}\nRequested voice: ${d.voice}\nAudience: ${d.audience}\nTone: ${d.tone}\nContext and intent: ${d.context||'Not supplied'}\nApproved glossary: ${d.terms||'None supplied'}\n\nEnglish source:\n${d.source}`;
}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='GET'&&url.pathname==='/health')return send(res,200,{ok:true,service:'LUGHATANA translation API'});
  if(req.method==='GET'&&url.pathname==='/privacy'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'});return res.end(privacy);
  }
  if(req.method==='OPTIONS'){
    res.writeHead(204,{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'});return res.end();
  }
  if(req.method!=='POST'||url.pathname!=='/api/translate')return send(res,404,{error:'Not found'});
  const forwarded=(req.headers['x-forwarded-for']||'').toString().split(',').map(v=>v.trim()).filter(Boolean);const ip=forwarded.at(-1)||req.socket.remoteAddress||'unknown';if(buckets.size>10_000){for(const [key,value] of buckets){if(Date.now()-value.start>windowMs*5)buckets.delete(key)}}
  if(!rateAllowed(ip))return send(res,429,{error:'Please wait a moment before trying again.'},{'Retry-After':'60','Access-Control-Allow-Origin':'*'});
  if(!apiKey)return send(res,503,{error:'Translation service is not configured yet.'},{'Access-Control-Allow-Origin':'*'});
  let data;try{data=await readBody(req)}catch(e){return send(res,400,{error:e.message},{'Access-Control-Allow-Origin':'*'})}
  const fields=['key','source','market','languageProfile','voice','audience','tone'];
  if(fields.some(k=>typeof data[k]!=='string'||!data[k].trim()))return send(res,400,{error:'Missing required localization fields.'},{'Access-Control-Allow-Origin':'*'});
  if(data.source.length>5000||String(data.context||'').length>5000||String(data.terms||'').length>2000)return send(res,413,{error:'Text is too long. Shorten the source, context or glossary and try again.'},{'Access-Control-Allow-Origin':'*'});
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),45_000);
  try{
    const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',signal:controller.signal,headers:{'Authorization':`Bearer ${apiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model,store:false,input:[{role:'user',content:makePrompt(data)}],max_output_tokens:1200})});
    const result=await response.json();
    if(!response.ok){const message=response.status===429?'Translation service is busy. Try again shortly.':'Translation provider request failed.';return send(res,response.status===429?429:502,{error:message},{'Access-Control-Allow-Origin':'*'})}
    const translation=(result.output||[]).flatMap(item=>item.content||[]).filter(part=>part.type==='output_text').map(part=>part.text).join('').trim();
    if(!translation)return send(res,502,{error:'The translation provider returned an empty draft.'},{'Access-Control-Allow-Origin':'*'});
    return send(res,200,{translation,model},{'Access-Control-Allow-Origin':'*'});
  }catch(e){return send(res,e.name==='AbortError'?504:502,{error:e.name==='AbortError'?'Translation timed out. Try again.':'Could not reach the translation provider.'},{'Access-Control-Allow-Origin':'*'})}
  finally{clearTimeout(timeout)}
});
server.listen(port,'0.0.0.0',()=>console.log(`LUGHATANA API listening on ${port}`));
