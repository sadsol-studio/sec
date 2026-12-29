// Generate a sitemap only for actual public prerendered pages. No network or publication.
import {resolve,join,relative,sep} from 'node:path';
import {stat,readdir,writeFile} from 'node:fs/promises';
const args=process.argv.slice(2);
if(args.some(x=>!x.startsWith('--origin=')&&!x.startsWith('--client-dir=')))throw new Error('Usage: node scripts/prepare-seo.mjs --origin=https://approved-host [--client-dir=build/client]');
const originValue=args.find(x=>x.startsWith('--origin='))?.slice(9);
if(!originValue)throw new Error('Explicit approved HTTPS origin required');
const url=new URL(originValue);
if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw new Error('Use an HTTPS origin without path, credentials, query, or hash');
const origin=url.origin,root=resolve(args.find(x=>x.startsWith('--client-dir='))?.slice(13)||'build/client');
if(!(await stat(root)).isDirectory())throw new Error('Client build missing');
const paths=new Set();
async function exists(p){try{return (await stat(p)).isFile()}catch{return false}}
async function visit(path){
 if(await exists(join(path,'index.html'))){
  const route='/'+relative(root,path).split(sep).join('/');
  if(/^\/(en|ru)\/(home|courses|projects)(?:\/[a-z0-9-]+)*$/.test(route))paths.add(route);
 }
 for(const e of await readdir(path,{withFileTypes:true}).catch(()=>[]))if(e.isDirectory())await visit(join(path,e.name));
}
for(const locale of ['en','ru'])for(const section of ['home','courses','projects'])await visit(join(root,locale,section));
if(!paths.size)throw new Error('No public pages found');
const items=[...paths].sort().map(path=>{
 const alternates=['en','ru'].map(locale=>'/'+locale+path.slice(3)).filter(p=>paths.has(p)).map(p=>`    <xhtml:link rel="alternate" hreflang="${p.slice(1,3)}" href="${origin+p}"/>`).join('\n');
 return `  <url>\n    <loc>${origin+path}</loc>\n${alternates}\n  </url>`;
});
await writeFile(join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${items.join('\n')}\n</urlset>\n`);
await writeFile(join(root,'robots.txt'),`User-agent: *\nAllow: /\nDisallow: /api/\n${['en','ru'].flatMap(lang=>['account','profile','settings','onboarding','review','practice','notebook','laboratory','data-lab','challenges'].map(section=>`Disallow: /${lang}/${section}`)).join('\n')}\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`Prepared SEO for ${paths.size} actual public pages: ${origin} (local files only)`);
