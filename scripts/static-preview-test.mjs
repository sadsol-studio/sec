// TEST ONLY: emulate the static nginx routing on loopback, not a production server.
import http from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const port=Number(process.env.SADSOL_STATIC_TEST_PORT || 4180);
const apiPort=process.env.SADSOL_STATIC_TEST_API_PORT ? Number(process.env.SADSOL_STATIC_TEST_API_PORT) : null;
const root=resolve(process.env.SADSOL_STATIC_TEST_ROOT || "build/client");
const type = { ".html":"text/html; charset=utf-8", ".data":"text/x-script", ".js":"text/javascript", ".mjs":"text/javascript",
  ".css":"text/css", ".xml":"application/xml", ".txt":"text/plain; charset=utf-8", ".wasm":"application/wasm", ".json":"application/json", ".zip":"application/zip",
  ".svg":"image/svg+xml", ".woff":"font/woff", ".woff2":"font/woff2", ".ttf":"font/ttf", ".csv":"text/csv",
  ".webmanifest":"application/manifest+json", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg" };
const runtime=/^\/runtime\/pyodide\/0\.29\.3\/(pyodide\.js|pyodide\.asm\.js|pyodide\.asm\.wasm|pyodide-lock\.json|python_stdlib\.zip)$/;
const securityHeaders={
  "Content-Security-Policy":"object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
  "X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"no-referrer",
  "Permissions-Policy":"camera=(), microphone=(), geolocation=()"
};
function simple(res,status,body,headers={}){res.writeHead(status,{...securityHeaders,...headers});res.end(body);}
async function file(path){try{const details=await stat(path);return details.isFile()?details:null;}catch{return null;}}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url??"/",`http://127.0.0.1:${port}`);
  let path;
  try{path=decodeURIComponent(url.pathname);}catch{return simple(res,400,"Bad URL");}
  if(path.startsWith("/api/")){
    if(apiPort){
      const upstream=http.request({hostname:"127.0.0.1",port:apiPort,path:url.pathname+url.search,method:req.method,headers:req.headers},response=>{
        res.writeHead(response.statusCode??502,{...securityHeaders,...response.headers});response.pipe(res);
      });
      upstream.on("error",()=>simple(res,502,"API unavailable",{"Cache-Control":"no-store"}));req.pipe(upstream);return;
    }
    const headers={"Cache-Control":"private, no-store","Content-Type":"application/json","X-Robots-Tag":"noindex"};
    return simple(res,path==="/api/auth/status"?200:503,
      path==="/api/auth/status"?'{"config":{"available":false,"recovery":false},"session":null}':'{"error":"Accounts unavailable"}',headers);
  }
  if(!["GET","HEAD"].includes(req.method))return simple(res,405,"Method not allowed");
  if(path==="/")return simple(res,302,"",{Location:"/en/home"});
  if(path.endsWith("/")&&!path.startsWith("/assets/")&&!path.startsWith("/runtime/"))return simple(res,308,"",{Location:path.replace(/\/+$/,"")+url.search});
  if(path.startsWith("/runtime/")&&!runtime.test(path))return simple(res,404,"Not found");
  if(path.includes("\\")||path.split("/").some(part=>part===".."||part.startsWith(".")))return simple(res,404,"Not found");
  let candidate=resolve(root,"."+path);
  if(!candidate.startsWith(root+sep))return simple(res,404,"Not found");
  let details=await file(candidate);
  if(!details&&!path.endsWith(".data")&&!path.startsWith("/runtime/")&&!path.startsWith("/assets/")){
    candidate=resolve(candidate,"index.html");details=await file(candidate);
  }
  if(!details)return simple(res,404,"Not found",{"Cache-Control":"no-cache"});
  const immutable=runtime.test(path)||path.startsWith("/assets/");
  const headers={"Content-Type":type[extname(candidate)]||"application/octet-stream","Content-Length":String(details.size),
    "Cache-Control":immutable?"public, max-age=31536000, immutable":"no-cache",...securityHeaders};
  if(runtime.test(path)){
    if(process.env.SADSOL_STATIC_TEST_PRIVATE_ASSETS==="1"){
      if(req.headers.origin==="null")return simple(res,403,"Private runtime asset; same-origin page only");
      headers["Cross-Origin-Resource-Policy"]="same-origin";
    }else{headers["Access-Control-Allow-Origin"]="*";headers["Cross-Origin-Resource-Policy"]="cross-origin";}
  }
  res.writeHead(200,headers);if(req.method==="HEAD")res.end();else createReadStream(candidate).pipe(res);
});
server.listen(port,"127.0.0.1",()=>console.log(`Static test server http://127.0.0.1:${port} ${apiPort?"API proxy":"guest-only"}`));
