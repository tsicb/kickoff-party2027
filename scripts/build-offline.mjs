// Generate standalone offline HTML from the online source files.
import {readFileSync,writeFileSync} from "node:fs";
function build(s){
 const pages={};
 for(const name of ["index","example","categories","choice"]){
 let h=s[name+".html"];
 const link='<link rel="stylesheet" href="navigation.css">';
 if(!h.includes(link))throw Error("missing CSS "+name);
 h=h.replace(link,()=>"<style>"+s["navigation.css"]+"</style>");
 if(name==="choice"){
 const old='const topic = query.get("topic");';
 if(!h.includes(old))throw Error("missing topic");
 h=h.replace(old,'const topic = "__OFFLINE_TOPIC__";');
 }
 const bridge=`<script>
 document.addEventListener("click",function(e){
 const a=e.target.closest("a[href]"); if(!a)return;
 const href=a.getAttribute("href");
 if(!/^(?:\\.\\/|(?:index|example|categories|choice)\\.html(?:\\?topic=.*)?)$/.test(href))return;
 e.preventDefault();
 parent.postMessage({type:"kickoff-navigate",href:href},"*");
 });
 <\/script>`;
 h=h.replace("</body>",bridge+"</body>");
 pages[name]=h;
 }
 const topics=JSON.parse(s["choice.html"].match(/const topics = (\{[\s\S]*?\});\s*const query =/)[1]);
 const data=JSON.stringify(pages).replace(/</g,"\\u003c");
 return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>お世話様ですって言うゲーム｜オフライン版</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#080d1b}iframe{display:block;border:0;width:100%;height:100%}</style></head>
<body><iframe id="stage" title="お世話様ですって言うゲーム" sandbox="allow-scripts"></iframe>
<script>
"use strict";
const pages=${data};
const topics=${JSON.stringify(Object.keys(topics))};
let frame=document.getElementById("stage");
function show(name,topic){
 if(!Object.prototype.hasOwnProperty.call(pages,name))return;
 if(name==="choice"&&!topics.includes(topic))return;
 const next=frame.cloneNode(false);
 next.srcdoc=pages[name].replace("__OFFLINE_TOPIC__",topic||"");
 frame.replaceWith(next);frame=next;
}
window.addEventListener("message",function(e){
 if(e.source!==frame.contentWindow||e.data?.type!=="kickoff-navigate"||typeof e.data.href!=="string")return;
 const href=e.data.href;
 if(href==="./"||href==="index.html")show("index");
 else if(href==="example.html")show("example");
 else if(href==="categories.html")show("categories");
 else if(href.startsWith("choice.html?"))show("choice",new URLSearchParams(href.split("?")[1]).get("topic"));
});
show("index");
<\/script></body></html>\n`;
}
const paths=["index.html","example.html","categories.html","choice.html","navigation.css"];
const sources=Object.fromEntries(paths.map(p=>[p,readFileSync(new URL("../"+p,import.meta.url),"utf8")]));
writeFileSync(new URL("../offline.html",import.meta.url),build(sources));

const performerTopics=JSON.parse(sources["choice.html"].match(/const topics = (\{[\s\S]*?\});\s*const query =/)[1]);
const template=readFileSync(new URL("./performer.template.html",import.meta.url),"utf8");
if(template.split("__TOPICS_JSON__").length!==2)throw Error("Invalid performer template");
writeFileSync(new URL("../performer.html",import.meta.url),template.replace("__TOPICS_JSON__",()=>JSON.stringify(performerTopics,null,2).replace(/</g,"\\u003c")));
