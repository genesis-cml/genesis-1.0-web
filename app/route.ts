import html from "../homepage.html?raw";
export function GET(){return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","referrer-policy":"no-referrer"}})}
