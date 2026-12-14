const crypto = require('node:crypto');
const BUILT_IN = require('./data/quotes.seed.json');
const cleanText = value => String(value ?? '').replace(/\s+/g,' ').trim();
const textKey = text => cleanText(text).toLowerCase().replace(/[^\p{L}\p{N} ]/gu,'').replace(/ +/g,' ').trim();
const indiaDate = (now = new Date()) => now.toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
function builtInQuote(date) {
  const i = date ? ((Math.floor(Date.parse(date)/86400000)%BUILT_IN.length)+BUILT_IN.length)%BUILT_IN.length : crypto.randomInt(BUILT_IN.length);
  return {text:BUILT_IN[i].text,author:BUILT_IN[i].author,source:'built-in'};
}
function createApi(store, {fetcher=globalThis.fetch, url=process.env.QUOTES_API_URL || 'https://dummyjson.com/quotes/random', timeout=3000, now=()=>new Date()}={}) {
  async function fetchQuote() {
    try {
      const res=await fetcher(url,{signal:AbortSignal.timeout(timeout)});
      if (!res.ok) throw Error(`quote service returned ${res.status}`);
      const data=await res.json();
      if(typeof data?.quote !== 'string') throw Error('invalid quote');
      const text=cleanText(data.quote), author=typeof data.author==='string'?cleanText(data.author)||'Unknown':'Unknown';
      if (!text || text.length>500 || author.length>100) throw Error('invalid quote fields');
      return {text,author,source:'api'};
    } catch(err) {console.warn('Quote service fallback:',err.message);return builtInQuote();}
  }
  const pending=new Map();
  async function today() {
    const date=indiaDate(now());
    const saved=store.getDaily(date); if(saved) return saved;
    if (!pending.has(date)) {
      const task=(async()=>{let quote=await fetchQuote(); if(quote.source==='built-in') quote=builtInQuote(date);return store.saveDaily({date,...quote});})();
      pending.set(date,task);task.then(()=>pending.delete(date),()=>pending.delete(date));
    }
    return pending.get(date);
  }
  function list(q) {const key=cleanText(q).toLowerCase();return store.list().filter(f=>!key||`${f.text} ${f.author}`.toLowerCase().includes(key));}
  function save(body) {
    if (typeof body?.text !== 'string' || (body.author != null && typeof body.author !== 'string')) return {status:400,body:{error:'Text and author must be strings.'}};
    const text=cleanText(body.text),author=cleanText(body.author)||'Unknown';
    if (!text||text.length>500||author.length>100) return {status:400,body:{error:'Quote text must contain 1–500 characters and author at most 100.'}};
    const f={id:crypto.randomUUID(),text,author,savedAt:now().toISOString()};
    const result=store.add(f,textKey(text));
    return result.created?{status:201,body:f}:{status:409,body:{error:'You have already saved this quote.',favorite:result.favorite}};
  }
  function remove(id) {return store.remove(id)?{status:204}:{status:404,body:{error:'Favorite not found.'}};}
  return {fetchQuote,today,list,save,remove};
}
module.exports={createApi,indiaDate,textKey,builtInQuote};
