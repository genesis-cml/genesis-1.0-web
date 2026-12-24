import html from "../../desk.html?raw";
export function GET(){
 return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"private, no-store","referrer-policy":"no-referrer","x-content-type-options":"nosniff"}})
}
