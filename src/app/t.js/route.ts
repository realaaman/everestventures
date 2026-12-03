// The tracking snippet for a business's own website:
// <script async src="https://<app>/t.js" data-id="<location id>"></script>
// Counts page views and where they came from. No cookies, nothing personal.

const JS = `(function(){var s=document.currentScript;var id=s&&s.getAttribute("data-id");if(!id||navigator.webdriver)return;var o=new URL(s.src).origin,last=null;function send(){try{var u=new URLSearchParams(location.search).get("utm_source");var b=JSON.stringify({k:"l:"+id,p:location.pathname,r:last||document.referrer,u:last?null:u});last=location.href;if(!(navigator.sendBeacon&&navigator.sendBeacon(o+"/api/t",new Blob([b],{type:"text/plain"}))))fetch(o+"/api/t",{method:"POST",body:b,keepalive:true,mode:"no-cors"})}catch(e){}}send();var ps=history.pushState;history.pushState=function(){ps.apply(this,arguments);setTimeout(send,0)};addEventListener("popstate",function(){setTimeout(send,0)})})();`;

export function GET() {
  return new Response(JS, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "public, max-age=3600", "access-control-allow-origin": "*" } });
}
