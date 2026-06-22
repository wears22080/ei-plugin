"use strict";
export default {
  name: "ElementInspector",
  onLoad() {
    const STORAGE_KEY = "ei_savedChanges";
    const save = m => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(m))); } catch(e){} };
    const load = () => { try { const r = localStorage.getItem(STORAGE_KEY); if(r) return new Map(Object.entries(JSON.parse(r))); } catch(e){} return new Map(); };
    const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
    const getSel = el => { if(!el||el===document.body) return "body"; const p=[]; let n=el,d=0; while(n&&n!==document.body&&n.nodeType===1&&d<6){let pt=n.tagName.toLowerCase(); if(n.id){pt+="#"+CSS.escape(n.id);p.unshift(pt);break;} if(n.className&&typeof n.className==="string"){const c=n.className.trim().split(/\s+/)[0];if(c){const m=c.match(/^([a-zA-Z0-9-]+?)_+[a-zA-Z0-9]{5,6}$/);pt+=m?`[class*="${m[1]}_"]`:"."+CSS.escape(c);}} p.unshift(pt);n=n.parentElement;d++;} return p.join(" > "); };
    const parseEl = html => { const t=document.createElement("div");t.innerHTML=html;return t.firstElementChild; };
    const morphAttr = (o,n) => { for(const a of Array.from(o.attributes)) if(!n.hasAttribute(a.name)) o.removeAttribute(a.name); for(const a of Array.from(n.attributes)) if(o.getAttribute(a.name)!==a.value) o.setAttribute(a.name,a.value); };
    const morphEl = (o,n) => { if(!o||!n) return; if(o.tagName!==n.tagName){o.replaceWith(n.cloneNode(true));return;} morphAttr(o,n); const oc=Array.from(o.childNodes),nc=Array.from(n.childNodes); for(let i=0;i<Math.max(oc.length,nc.length);i++){const a=oc[i],b=nc[i];if(a&&!b)o.removeChild(a);else if(!a&&b)o.appendChild(b.cloneNode(true));else if(a.nodeType!==b.nodeType)o.replaceChild(b.cloneNode(true),a);else if(a.nodeType===3){if(a.textContent!==b.textContent)a.textContent=b.textContent;}else if(a.nodeType===1)morphEl(a,b);} };
    const morphApply = (el,html) => { const n=parseEl(html);if(n)morphEl(el,n); };

    let isActive=false, isModalOpen=false, applying=false, tapHandler=null;
    const savedChanges = load();

    const applyAll = () => { for(const [sel,html] of savedChanges){ const t=()=>{try{const el=document.querySelector(sel);if(!el)return false;morphApply(el,html);return true;}catch{return false;}}; if(!t()){let n=0;const iv=setInterval(()=>{if(t()||++n>=20)clearInterval(iv);},300);} } };

    const observer = new MutationObserver(()=>{ if(applying||savedChanges.size===0)return;applying=true;for(const [sel,html]of savedChanges){try{const el=document.querySelector(sel);if(el&&el.outerHTML!==html)morphApply(el,html);}catch{}}applying=false; });
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,characterData:true});

    const toast = msg => { const o=document.getElementById("ei-toast");if(o)o.remove();const t=document.createElement("div");t.id="ei-toast";Object.assign(t.style,{position:"fixed",bottom:"148px",right:"12px",background:"rgba(30,31,34,.95)",color:"#e0e1e5",padding:"8px 14px",borderRadius:"8px",fontSize:"13px",zIndex:"999998",boxShadow:"0 2px 10px rgba(0,0,0,.5)",pointerEvents:"none",maxWidth:"220px",transition:"opacity .3s"});t.textContent=msg;document.body.appendChild(t);setTimeout(()=>{t.style.opacity="0";setTimeout(()=>t.remove(),300);},2500); };

    const openModal = el => {
      if(isModalOpen)return; isModalOpen=true;
      const selector=getSel(el), origHTML=el.outerHTML;
      const overlay=document.createElement("div");
      Object.assign(overlay.style,{position:"fixed",inset:"0",zIndex:"999999",background:"rgba(0,0,0,0.7)"});
      const modal=document.createElement("div");
      Object.assign(modal.style,{position:"fixed",bottom:"0",left:"0",right:"0",background:"#1e1f22",borderRadius:"16px 16px 0 0",display:"flex",flexDirection:"column",maxHeight:"90vh",zIndex:"1000000"});
      const hdr=document.createElement("div");
      Object.assign(hdr.style,{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 16px 8px",background:"#2b2d31",borderRadius:"16px 16px 0 0",borderBottom:"1px solid #3f4147",flexShrink:"0"});
      hdr.innerHTML=`<span style="color:#e0e1e5;font-size:14px;font-weight:700;">Element Inspector <span style="background:#5865F2;color:#fff;font-size:10px;padding:2px 8px;border-radius:4px;">&lt;${esc(el.tagName.toLowerCase())}&gt;</span></span><button id="ei-close" style="background:#3f4147;border:none;color:#b5bac1;font-size:16px;width:32px;height:32px;border-radius:50%;cursor:pointer;">✕</button>`;
      const selRow=document.createElement("div");
      selRow.style.padding="8px 16px";
      selRow.innerHTML=`<div style="color:#72767d;font-size:10px;font-weight:700;text-transform:uppercase;margin-bottom:4px;">CSS Selector</div><input id="ei-sel" type="text" value="${esc(selector)}" style="width:100%;box-sizing:border-box;background:#111214;border:1px solid #3f4147;color:#c9d1d9;padding:8px 10px;border-radius:6px;font-family:monospace;font-size:11px;outline:none;">`;
      const lbl=document.createElement("div");
      Object.assign(lbl.style,{padding:"8px 16px 4px",color:"#72767d",fontSize:"10px",fontWeight:"700",textTransform:"uppercase",flexShrink:"0"});
      lbl.textContent="outerHTML:";
      const ta=document.createElement("textarea");
      ta.value=el.outerHTML; ta.spellcheck=false;
      Object.assign(ta.style,{flex:"1",margin:"0 16px",minHeight:"160px",maxHeight:"40vh",background:"#111214",color:"#c9d1d9",border:"1px solid #3f4147",borderRadius:"8px",padding:"10px 12px",fontFamily:"monospace",fontSize:"12px",lineHeight:"1.6",resize:"none",outline:"none",boxSizing:"border-box",width:"calc(100% - 32px)"});
      const ftr=document.createElement("div");
      Object.assign(ftr.style,{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"8px",padding:"12px 16px",borderTop:"1px solid #3f4147",background:"#2b2d31",flexShrink:"0",paddingBottom:"calc(12px + env(safe-area-inset-bottom))"});
      const mkBtn=(txt,p)=>{const b=document.createElement("button");b.textContent=txt;Object.assign(b.style,{background:p?"#5865F2":"#3f4147",border:"none",color:p?"#fff":"#b5bac1",padding:"12px",borderRadius:"8px",cursor:"pointer",fontSize:"13px"});return b;};
      const btnReset=mkBtn("↩ Скинути",false), btnCancel=mkBtn("✕ Скасувати",false), btnSave=mkBtn("💾 Зберегти",true);
      ftr.append(btnReset,btnCancel,btnSave);
      modal.append(hdr,selRow,lbl,ta,ftr);
      document.body.append(overlay,modal);
      const close = doSave => {
        if(doSave){ try{ const tmp=document.createElement("div");tmp.innerHTML=ta.value.trim();const nn=tmp.firstElementChild;if(!nn)throw 0;const cs=document.getElementById("ei-sel").value.trim()||selector;const tgt=document.querySelector(cs);applying=true;try{if(tgt)morphApply(tgt,nn.outerHTML);if(cs!==selector)savedChanges.delete(selector);savedChanges.set(cs,nn.outerHTML);save(savedChanges);}finally{applying=false;}toast("✅ Збережено!"); }catch(e){toast("❌ Помилка");} }
        overlay.remove();modal.remove();isModalOpen=false;
      };
      btnSave.onclick=()=>close(true); btnCancel.onclick=()=>close(false);
      overlay.onclick=e=>{if(e.target===overlay)close(false);};
      document.getElementById("ei-close").onclick=()=>close(false);
      btnReset.onclick=()=>{ta.value=origHTML;};
    };

    const deactivate = () => { if(!isActive)return;isActive=false;fab.classList.remove("active");if(tapHandler){document.removeEventListener("click",tapHandler,true);document.removeEventListener("touchend",tapHandler,true);tapHandler=null;} };
    const activate = () => { if(isActive)return;isActive=true;fab.classList.add("active");toast("🔍 Торкнись елемента");tapHandler=e=>{if(e.target===fab)return;e.preventDefault();e.stopPropagation();deactivate();openModal(e.target);};document.addEventListener("click",tapHandler,true);document.addEventListener("touchend",tapHandler,{capture:true,passive:false}); };

    const style=document.createElement("style");
    style.textContent=`#ei-fab.active{background:#ed4245!important;animation:ei-pulse 1.5s infinite}@keyframes ei-pulse{0%,100%{box-shadow:0 4px 16px rgba(0,0,0,.5),0 0 0 0 rgba(237,66,69,.4)}50%{box-shadow:0 4px 16px rgba(0,0,0,.5),0 0 0 10px rgba(237,66,69,0)}}#ei-fab:active{transform:scale(.92)}`;
    document.head.appendChild(style);

    const fab=document.createElement("div");
    fab.id="ei-fab";
    Object.assign(fab.style,{position:"fixed",bottom:"80px",right:"16px",width:"52px",height:"52px",borderRadius:"50%",background:"#5865F2",boxShadow:"0 4px 16px rgba(0,0,0,0.5)",zIndex:"999997",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",userSelect:"none",transition:"transform .15s,background .15s"});
    fab.innerHTML=`<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="white" stroke-width="2"/><line x1="12" y1="2" x2="12" y2="7" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="17" x2="12" y2="22" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="2" y1="12" x2="7" y2="12" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="17" y1="12" x2="22" y2="12" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`;
    fab.addEventListener("click",e=>{e.stopPropagation();isActive?deactivate():activate();});
    document.body.appendChild(fab);
    applyAll();
    this._cleanup=()=>{observer.disconnect();fab.remove();style.remove();deactivate();};
  },
  onUnload(){ if(this._cleanup)this._cleanup(); }
};
