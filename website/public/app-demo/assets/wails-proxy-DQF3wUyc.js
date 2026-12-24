import{n as e}from"./rolldown-runtime-COiEfhsA.js";var t=typeof window<`u`&&typeof document<`u`,n=`useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict`;function r(e=21){let t=typeof crypto<`u`&&typeof crypto.getRandomValues==`function`?crypto:null;if(t){let r=new Uint8Array(e);t.getRandomValues(r);let i=``;for(let t=0;t<e;t++)i+=n[r[t]&63];return i}let r=``,i=e|0;for(;i--;)r+=n[Math.random()*64|0];return r}function i(){return window.location.origin+`/wails/runtime`}var a=524288,o=class extends Error{constructor(e,t){super(e,t),this.name=`RuntimeError`}},s=Object.freeze({Call:0,Clipboard:1,Application:2,Events:3,ContextMenu:4,Dialog:5,Window:6,Screens:7,System:8,Browser:9,CancelCall:10,IOS:11,Android:12}),c=r(),l=null;function u(e,t=``){return function(n,r=null){return d(e,n,t,r)}}async function d(e,t,n,r){if(l)return l.call(e,t,n,r);let s=new URL(i()),u={object:e,method:t};r!=null&&(u.args=r);let d={"x-wails-client-id":c,"Content-Type":`application/json`};n&&(d[`x-wails-window-name`]=n);let f=JSON.stringify(u),p;if(p=f.length>a?await ee(s,d,f):await fetch(s,{method:`POST`,headers:d,body:f}),!p.ok){if(p.headers.get(`Content-Type`)?.includes(`application/json`)){let e=await p.json(),t;switch(e.kind){case`ReferenceError`:t=ReferenceError(e.message);break;case`TypeError`:t=TypeError(e.message);break;case`RuntimeError`:t=new o(e.message);break;default:t=Error(e.message)}throw t.cause=e.cause,t}throw Error(await p.text())}return(p.headers.get(`Content-Type`)?.indexOf(`application/json`)??-1)===-1?p.text():p.json()}async function ee(e,t,n){let i=r(),o=new TextEncoder().encode(n),s=Math.ceil(o.length/a);for(let n=0;n<s-1;n++){let r=o.subarray(n*a,(n+1)*a),c=await fetch(e,{method:`POST`,headers:Object.assign(Object.assign({},t),{"x-wails-chunk-id":i,"x-wails-chunk-index":String(n),"x-wails-chunk-total":String(s)}),body:r});if(!c.ok)throw Error(await c.text())}return fetch(e,{method:`POST`,headers:Object.assign(Object.assign({},t),{"x-wails-chunk-id":i,"x-wails-chunk-index":String(s-1),"x-wails-chunk-total":String(s)}),body:o.subarray((s-1)*a)})}var f=t&&typeof window.wails?.invokeAsync==`function`?window.wails:null;if(f){let e=new Map;window._wailsAndroidCallback=(t,n,r)=>{let i=e.get(t);if(i){if(e.delete(t),r)i.reject(Error(r));else try{let e=JSON.parse(n??`{}`);if(!e.ok){i.reject(Error(e.error??`unknown runtime call error`));return}i.resolve(`text`in e?e.text:e.data)}catch(e){i.reject(e)}}},l={call(t,n,i,a){return new Promise((o,s)=>{let l=r();e.set(l,{resolve:o,reject:s});try{f.invokeAsync(l,JSON.stringify({object:t,method:n,windowName:i,args:a??null,clientId:c}))}catch(t){e.delete(l),s(t)}})}}}var p=e({Capabilities:()=>oe,Environment:()=>se,IsAMD64:()=>pe,IsARM:()=>me,IsARM64:()=>he,IsAndroid:()=>ue,IsDarkMode:()=>ae,IsDebug:()=>ge,IsDesktop:()=>fe,IsIOS:()=>le,IsLinux:()=>_,IsMac:()=>ce,IsMobile:()=>de,IsWindows:()=>g,invoke:()=>h}),m=u(s.System),te=0,ne=1,re=2,ie=(function(){try{if(window.chrome?.webview?.postMessage)return window.chrome.webview.postMessage.bind(window.chrome.webview);if(window.webkit?.messageHandlers?.external?.postMessage)return window.webkit.messageHandlers.external.postMessage.bind(window.webkit.messageHandlers.external);if(window.wails?.invoke)return e=>window.wails.invoke(typeof e==`string`?e:JSON.stringify(e))}catch{}return console.warn(`
%c⚠️ Browser Environment Detected %c

%cOnly UI previews are available in the browser. For full functionality, please run the application in desktop mode.
More information at: https://v3.wails.io/learn/build/#using-a-browser-for-development
`,`background: #ffffff; color: #000000; font-weight: bold; padding: 4px 8px; border-radius: 4px; border: 2px solid #000000;`,`background: transparent;`,`color: #ffffff; font-style: italic; font-weight: bold;`),null})();function h(e){ie?.(e)}function ae(){return m(te)}async function oe(){return m(re)}function se(){return m(ne)}function g(){return window._wails?.environment?.OS===`windows`}function _(){return window._wails?.environment?.OS===`linux`}function ce(){return window._wails?.environment?.OS===`darwin`}function le(){return window._wails?.environment?.OS===`ios`}function ue(){return window._wails?.environment?.OS===`android`}function de(){return le()||ue()}function fe(){return ce()||g()||_()}function pe(){return window._wails?.environment?.Arch===`amd64`}function me(){return window._wails?.environment?.Arch===`arm`}function he(){return window._wails?.environment?.Arch===`arm64`}function ge(){return!!window._wails?.environment?.Debug}function _e(){return new MouseEvent(`mousedown`).buttons===0}function ve(e){return e.target instanceof HTMLElement?e.target:!(e.target instanceof HTMLElement)&&e.target instanceof Node?e.target.parentElement??document.body:document.body}var ye=!1;t&&document.addEventListener(`DOMContentLoaded`,()=>{ye=!0});function be(e){ye||document.readyState===`complete`?e():document.addEventListener(`DOMContentLoaded`,e)}t&&window.addEventListener(`contextmenu`,we);var xe=u(s.ContextMenu),Se=0;function Ce(e,t,n,r){xe(Se,{id:e,x:t,y:n,data:r})}function we(e){let t=ve(e),n=window.getComputedStyle(t).getPropertyValue(`--custom-contextmenu`).trim();if(n){e.preventDefault();let r=window.getComputedStyle(t).getPropertyValue(`--custom-contextmenu-data`);Ce(n,e.clientX,e.clientY,r)}else Te(e,t)}function Te(e,t){if(ge())return;switch(window.getComputedStyle(t).getPropertyValue(`--default-contextmenu`).trim()){case`show`:return;case`hide`:e.preventDefault();return}if(t.isContentEditable)return;let n=window.getSelection(),r=n&&n.toString().length>0;if(r)for(let e=0;e<n.rangeCount;e++){let r=n.getRangeAt(e).getClientRects();for(let e=0;e<r.length;e++){let n=r[e];if(document.elementFromPoint(n.left,n.top)===t)return}}(t instanceof HTMLInputElement||t instanceof HTMLTextAreaElement)&&(r||!t.readOnly&&!t.disabled)||e.preventDefault()}function Ee(e){try{return window._wails.flags[e]}catch(t){throw Error(`Unable to retrieve flag '`+e+`': `+t,{cause:t})}}var v=!1,y=!1,De=!1,b=!1,x=!1,S=``,Oe=`auto`,C=0,ke=!1;t&&(ke=_e(),window._wails=window._wails||{},window._wails.setResizable=e=>{De=e,De||(b=x=!1,w())});var Ae=!1;function je(){let e=window._wails?.environment?.OS;if(e===`ios`||e===`android`)return!0;let t=navigator.userAgent||navigator.vendor||window.opera||``;return/android|iphone|ipad|ipod|iemobile|wpdesktop/i.test(t)}function Me(){if(!Ae&&!je()){window.addEventListener(`mousedown`,Re,{capture:!0}),window.addEventListener(`mousemove`,Re,{capture:!0}),window.addEventListener(`mouseup`,Re,{capture:!0});for(let e of[`click`,`contextmenu`,`dblclick`])window.addEventListener(e,Ne,{capture:!0});Ae=!0}}if(t){Me(),document.addEventListener(`DOMContentLoaded`,Me,{once:!0});let e=0,t=window.setInterval(()=>{Ae?window.clearInterval(t):(Me(),++e>100&&window.clearInterval(t))},50)}function Ne(e){e.type===`dblclick`&&ce()&&window===window.top&&Pe(e)?(e.stopImmediatePropagation(),e.stopPropagation(),e.preventDefault(),h(`wails:drag:doubleclick`)):(y||x)&&(e.stopImmediatePropagation(),e.stopPropagation(),e.preventDefault())}function Pe(e){let t=ve(e);return window.getComputedStyle(t).getPropertyValue(`--wails-draggable`).trim()===`drag`&&e.offsetX>=0&&e.offsetX<t.clientWidth&&e.offsetY>=0&&e.offsetY<t.clientHeight}var Fe=0,Ie=1,Le=2;function Re(e){let t,n=e.buttons;switch(e.type){case`mousedown`:t=Fe,ke||(n=C|1<<e.button);break;case`mouseup`:t=Ie,ke||(n=C&~(1<<e.button));break;default:t=Le,ke||(n=C)}let r=C&~n,i=n&~C;C=n,t===Fe&&!(i&e.button)&&(r|=1<<e.button,i|=1<<e.button),(t!==Le&&x||y&&(t===Fe||e.button!==0))&&(e.stopImmediatePropagation(),e.stopPropagation(),e.preventDefault()),r&1&&Be(e),i&1&&ze(e),t===Le&&He(e)}function ze(e){if(v=!1,b=!1,g()||e.type!==`mousedown`||e.button!==0||e.detail===1){if(S){if(e.type!==`mousedown`)return;b=!0}else v=Pe(e)}}function Be(e){v=!1,y=!1,b=!1,x=!1}var Ve=Object.freeze({"se-resize":`nwse-resize`,"sw-resize":`nesw-resize`,"nw-resize":`nwse-resize`,"ne-resize":`nesw-resize`,"w-resize":`ew-resize`,"n-resize":`ns-resize`,"s-resize":`ns-resize`,"e-resize":`ew-resize`});function w(e){e?(S||(Oe=document.body.style.cursor),document.body.style.cursor=Ve[e]):!e&&S&&(document.body.style.cursor=Oe),S=e||``}function He(e){if(b&&S?(x=!0,h(`wails:resize:`+S)):v&&(y=!0,h(`wails:drag`)),y||x){v=b=!1;return}if(!De||!g()&&!(_()&&Ee(`frameless`))){S&&w();return}let t=Ee(`system.resizeHandleHeight`)||5,n=Ee(`system.resizeHandleWidth`)||5,r=Ee(`resizeCornerExtra`)||10,i=Math.max(0,window.innerWidth-document.documentElement.clientWidth),a=Math.max(0,window.innerHeight-document.documentElement.clientHeight),o=window.innerWidth-i,s=window.innerHeight-a,c=e.clientX<o&&o-e.clientX<n,l=e.clientX<n,u=e.clientY<t,d=e.clientY<s&&s-e.clientY<t,ee=e.clientX<o&&o-e.clientX<n+r,f=e.clientX<n+r,p=e.clientY<t+r,m=e.clientY<s&&s-e.clientY<t+r;!f&&!p&&!m&&!ee?w():ee&&m?w(`se-resize`):f&&m?w(`sw-resize`):f&&p?w(`nw-resize`):p&&ee?w(`ne-resize`):l?w(`w-resize`):u?w(`n-resize`):d?w(`s-resize`):c?w(`e-resize`):w()}var Ue=`--wails-non-client-region`,We=`wails:runtime-config-ready`,Ge=new Set([`caption`,`minimize`,`maximize`,`close`]);t&&(window._wails=window._wails||{});var Ke=!1,qe=``,Je=new Set,Ye,Xe=!1;function Ze(e){let t=e.trim().toLowerCase();if(Ge.has(t))return t}function Qe(e){if(!(e instanceof HTMLElement))return;let t=Ze(window.getComputedStyle(e).getPropertyValue(Ue));if(!t)return;let n=e.parentElement;if(!(n&&Ze(window.getComputedStyle(n).getPropertyValue(Ue))===t))return t}function $e(e){let t=window.getComputedStyle(e);return t.display!==`none`&&t.visibility!==`hidden`&&t.contentVisibility!==`hidden`}function et(e){if(!(e instanceof HTMLElement))return;let t=Qe(e);if(!t||!$e(e))return;let n=e.getBoundingClientRect();if(n.width<=0||n.height<=0)return;let r=window.devicePixelRatio||1,i=Math.floor(n.left*r),a=Math.floor(n.top*r),o=Math.ceil(n.right*r),s=Math.ceil(n.bottom*r);if(!(o<=i||s<=a))return{kind:t,left:i,top:a,right:o,bottom:s}}function tt(){let e=[];if(document.documentElement&&e.push(document.documentElement),document.body){e.push(document.body);for(let t of document.body.querySelectorAll(`*`))e.push(t)}return e}function nt(e){if(typeof ResizeObserver>`u`)return;Ye??=new ResizeObserver(T);let t=new Set(e);for(let e of Je)t.has(e)||Ye.unobserve(e);for(let e of t)Je.has(e)||Ye.observe(e);Je=t}function rt(){Ke=!1;let e=tt(),t=[],n=[];for(let r of e){let e=et(r);e&&(t.push(e),n.push(r))}nt(n);let r=JSON.stringify({version:1,regions:t});r!==qe&&(qe=r,h(`wails:non-client-region:`+r))}function T(){Ke||(Ke=!0,window.requestAnimationFrame(rt))}function it(){var e,t;Xe||(Xe=!0,T(),new MutationObserver(T).observe(document.documentElement,{attributes:!0,childList:!0,subtree:!0}),window.addEventListener(`resize`,T),window.addEventListener(`scroll`,T,!0),(e=window.visualViewport)==null||e.addEventListener(`resize`,T),(t=window.visualViewport)==null||t.addEventListener(`scroll`,T))}function at(){let e=window._wails.environment?.OS;if(e===void 0)return!1;let t=window._wails.flags?.nonClientRegionTracking;return e===`windows`&&t===!0&&be(it),!0}t&&!at()&&window.addEventListener(We,at,{once:!0});var ot=e({OpenURL:()=>lt}),st=u(s.Browser),ct=0;function lt(e){return st(ct,{url:e.toString()})}var ut=Function.prototype.toString,E=typeof Reflect==`object`&&Reflect!==null&&Reflect.apply,dt,ft;if(typeof E==`function`&&typeof Object.defineProperty==`function`)try{dt=Object.defineProperty({},"length",{get:function(){throw ft}}),ft={},E(function(){throw 42},null,dt)}catch(e){e!==ft&&(E=null)}else E=null;var pt=/^\s*class\b/,mt=function(e){try{var t=ut.call(e);return pt.test(t)}catch{return!1}},ht=function(e){try{return!mt(e)&&(ut.call(e),!0)}catch{return!1}},D=Object.prototype.toString,gt=`[object Object]`,_t=`[object Function]`,vt=`[object GeneratorFunction]`,yt=`[object HTMLAllCollection]`,bt=`[object HTML document.all class]`,xt=`[object HTMLCollection]`,St=typeof Symbol==`function`&&!!Symbol.toStringTag,Ct=!(0 in[,]),wt=function(){return!1};if(typeof document==`object`){var Tt=document.all;D.call(Tt)===D.call(document.all)&&(wt=function(e){if((Ct||!e)&&(e===void 0||typeof e==`object`))try{var t=D.call(e);return(t===yt||t===bt||t===xt||t===gt)&&e(``)==null}catch{}return!1})}function Et(e){if(wt(e))return!0;if(!e||typeof e!=`function`&&typeof e!=`object`)return!1;try{E(e,null,dt)}catch(e){if(e!==ft)return!1}return!mt(e)&&ht(e)}function Dt(e){if(wt(e))return!0;if(!e||typeof e!=`function`&&typeof e!=`object`)return!1;if(St)return ht(e);if(mt(e))return!1;var t=D.call(e);return t!==_t&&t!==vt&&!/^\[object HTML/.test(t)?!1:ht(e)}var O=E?Et:Dt,Ot=class extends Error{constructor(e,t){super(e,t),this.name=`CancelError`}},k=class extends Error{constructor(e,t,n){super((n??`Unhandled rejection in cancelled promise.`)+` Reason: `+Rt(t),{cause:t}),this.promise=e,this.name=`CancelledRejectionError`}},A=Symbol(`barrier`),kt=Symbol(`cancelImpl`),At=Symbol.species??Symbol(`speciesPolyfill`),jt=class e extends Promise{constructor(e,t){let n,r;if(super((e,t)=>{n=e,r=t}),this.constructor[At]!==Promise)throw TypeError(`CancellablePromise does not support transparent subclassing. Please refrain from overriding the [Symbol.species] static property.`);let i={promise:this,resolve:n,reject:r,get oncancelled(){return t??null},set oncancelled(e){t=e??void 0}},a={get root(){return a},resolving:!1,settled:!1};Object.defineProperties(this,{[A]:{configurable:!1,enumerable:!1,writable:!0,value:null},[kt]:{configurable:!1,enumerable:!1,writable:!1,value:Mt(i,a)}});let o=Pt(i,a);try{e(Nt(i,a),o)}catch(e){a.resolving?console.log(`Unhandled exception in CancellablePromise executor.`,e):o(e)}}cancel(t){return new e(e=>{Promise.all([this[kt](new Ot(`Promise cancelled.`,{cause:t})),zt(this)]).then(()=>e(),()=>e())})}cancelOn(e){return e.aborted?this.cancel(e.reason):e.addEventListener(`abort`,()=>void this.cancel(e.reason),{capture:!0}),this}then(t,n,r){if(!(this instanceof e))throw TypeError(`CancellablePromise.prototype.then called on an invalid object.`);if(O(t)||(t=It),O(n)||(n=Lt),t===It&&n==Lt)return new e(e=>e(this));let i={};return this[A]=i,new e((e,r)=>{super.then(n=>{var a;this[A]===i&&(this[A]=null),(a=i.resolve)==null||a.call(i);try{e(t(n))}catch(e){r(e)}},t=>{var a;this[A]===i&&(this[A]=null),(a=i.resolve)==null||a.call(i);try{e(n(t))}catch(e){r(e)}})},async e=>{try{return r?.(e)}finally{await this.cancel(e)}})}catch(e,t){return this.then(void 0,e,t)}finally(t,n){if(!(this instanceof e))throw TypeError(`CancellablePromise.prototype.finally called on an invalid object.`);return O(t)?this.then(n=>e.resolve(t()).then(()=>n),n=>e.resolve(t()).then(()=>{throw n}),n):this.then(t,t,n)}static get[At](){return Promise}static all(t){let n=Array.from(t),r=n.length===0?e.resolve(n):new e((e,t)=>{Promise.all(n).then(e,t)},e=>Ft(r,n,e));return r}static allSettled(t){let n=Array.from(t),r=n.length===0?e.resolve(n):new e((e,t)=>{Promise.allSettled(n).then(e,t)},e=>Ft(r,n,e));return r}static any(t){let n=Array.from(t),r=n.length===0?e.resolve(n):new e((e,t)=>{Promise.any(n).then(e,t)},e=>Ft(r,n,e));return r}static race(t){let n=Array.from(t),r=new e((e,t)=>{Promise.race(n).then(e,t)},e=>Ft(r,n,e));return r}static cancel(t){let n=new e(()=>{});return n.cancel(t),n}static timeout(t,n){let r=new e(()=>{});return AbortSignal&&typeof AbortSignal==`function`&&AbortSignal.timeout&&typeof AbortSignal.timeout==`function`?AbortSignal.timeout(t).addEventListener(`abort`,()=>void r.cancel(n)):setTimeout(()=>void r.cancel(n),t),r}static sleep(t,n){return new e(e=>{setTimeout(()=>e(n),t)})}static reject(t){return new e((e,n)=>n(t))}static resolve(t){return t instanceof e?t:new e(e=>e(t))}static withResolvers(){let t={oncancelled:null};return t.promise=new e((e,n)=>{t.resolve=e,t.reject=n},e=>{var n;(n=t.oncancelled)==null||n.call(t,e)}),t}};function Mt(e,t){let n;return r=>{if(t.settled||(t.settled=!0,t.reason=r,e.reject(r),Promise.prototype.then.call(e.promise,void 0,e=>{if(e!==r)throw e})),t.reason&&e.oncancelled)return n=new Promise(n=>{try{n(e.oncancelled(t.reason.cause))}catch(t){Promise.reject(new k(e.promise,t,`Unhandled exception in oncancelled callback.`))}}).catch(t=>{Promise.reject(new k(e.promise,t,`Unhandled rejection in oncancelled callback.`))}),e.oncancelled=null,n}}function Nt(e,t){return n=>{if(!t.resolving){if(t.resolving=!0,n===e.promise){if(t.settled)return;t.settled=!0,e.reject(TypeError(`A promise cannot be resolved with itself.`))}else{if(n!=null&&(typeof n==`object`||typeof n==`function`)){let r;try{r=n.then}catch(n){t.settled=!0,e.reject(n);return}if(O(r)){try{let r=n.cancel;if(O(r)){let i=e=>{Reflect.apply(r,n,[e])};t.reason?Mt(Object.assign(Object.assign({},e),{oncancelled:i}),t)(t.reason):e.oncancelled=i}}catch{}let i={root:t.root,resolving:!1,get settled(){return this.root.settled},set settled(e){this.root.settled=e},get reason(){return this.root.reason}},a=Pt(e,i);try{Reflect.apply(r,n,[Nt(e,i),a])}catch(e){a(e)}return}}t.settled||(t.settled=!0,e.resolve(n))}}}}function Pt(e,t){return n=>{if(!t.resolving){if(t.resolving=!0,t.settled){try{if(n instanceof Ot&&t.reason instanceof Ot&&Object.is(n.cause,t.reason.cause))return}catch{}Promise.reject(new k(e.promise,n))}else t.settled=!0,e.reject(n)}}}function Ft(e,t,n){let r=[];for(let i of t){let t;try{if(!O(i.then)||(t=i.cancel,!O(t)))continue}catch{continue}let a;try{a=Reflect.apply(t,i,[n])}catch(t){Promise.reject(new k(e,t,`Unhandled exception in cancel method.`));continue}a&&r.push((a instanceof Promise?a:Promise.resolve(a)).catch(t=>{Promise.reject(new k(e,t,`Unhandled rejection in cancel method.`))}))}return Promise.all(r)}function It(e){return e}function Lt(e){throw e}function Rt(e){try{if(e instanceof Error||typeof e!=`object`||e.toString!==Object.prototype.toString)return``+e}catch{}try{return JSON.stringify(e)}catch{}try{return Object.prototype.toString.call(e)}catch{}return`<could not convert error to string>`}function zt(e){let t=e[A]??{};return`promise`in t||Object.assign(t,j()),e[A]??(t.resolve(),e[A]=t),t.promise}var j=Promise.withResolvers;j=j&&typeof j==`function`?j.bind(Promise):function(){let e,t;return{promise:new Promise((n,r)=>{e=n,t=r}),resolve:e,reject:t}};var Bt=e({ByID:()=>Jt,ByName:()=>qt,Call:()=>Kt,RuntimeError:()=>o});t&&(window._wails=window._wails||{});var Vt=u(s.Call),Ht=u(s.CancelCall),M=new Map,Ut=0,Wt=0;function Gt(){let e;do e=r();while(M.has(e));return e}function Kt(e){let t=Gt(),n=jt.withResolvers();M.set(t,{resolve:n.resolve,reject:n.reject});let r=Vt(Ut,Object.assign({"call-id":t},e)),i=!0;r.then(e=>{i=!1,M.delete(t),n.resolve(e)},e=>{i=!1,M.delete(t),n.reject(e)});let a=()=>(M.delete(t),Ht(Wt,{"call-id":t}).catch(e=>{console.error(`Error while requesting binding call cancellation:`,e)}));return n.oncancelled=()=>i?a():r.then(a),n.promise}function qt(e,...t){return Kt({methodName:e,args:t})}function Jt(e,...t){return Kt({methodID:e,args:t})}var Yt=e({SetText:()=>$t,Text:()=>en}),Xt=u(s.Clipboard),Zt=0,Qt=1;function $t(e){return Xt(Zt,{text:e})}function en(){return Xt(Qt)}var tn={},N=new Map,nn=class{constructor(e,t,n){this.eventName=e,this.callback=t,this.maxCallbacks=n||-1}dispatch(e){try{this.callback(e)}catch(e){console.error(e)}return this.maxCallbacks!==-1&&(--this.maxCallbacks,this.maxCallbacks===0)}};function rn(e){let t=N.get(e.eventName);t&&(t=t.filter(t=>t!==e),t.length===0?N.delete(e.eventName):N.set(e.eventName,t))}var an=Object.freeze({Windows:Object.freeze({APMPowerSettingChange:`windows:APMPowerSettingChange`,APMPowerStatusChange:`windows:APMPowerStatusChange`,APMResumeAutomatic:`windows:APMResumeAutomatic`,APMResumeSuspend:`windows:APMResumeSuspend`,APMSuspend:`windows:APMSuspend`,ApplicationStarted:`windows:ApplicationStarted`,SystemThemeChanged:`windows:SystemThemeChanged`,WebViewNavigationCompleted:`windows:WebViewNavigationCompleted`,WindowActive:`windows:WindowActive`,WindowBackgroundErase:`windows:WindowBackgroundErase`,WindowClickActive:`windows:WindowClickActive`,WindowClosing:`windows:WindowClosing`,WindowDidMove:`windows:WindowDidMove`,WindowDidResize:`windows:WindowDidResize`,WindowDPIChanged:`windows:WindowDPIChanged`,WindowDragDrop:`windows:WindowDragDrop`,WindowDragEnter:`windows:WindowDragEnter`,WindowDragLeave:`windows:WindowDragLeave`,WindowDragOver:`windows:WindowDragOver`,WindowEndMove:`windows:WindowEndMove`,WindowEndResize:`windows:WindowEndResize`,WindowFullscreen:`windows:WindowFullscreen`,WindowHide:`windows:WindowHide`,WindowInactive:`windows:WindowInactive`,WindowKeyDown:`windows:WindowKeyDown`,WindowKeyUp:`windows:WindowKeyUp`,WindowKillFocus:`windows:WindowKillFocus`,WindowNonClientHit:`windows:WindowNonClientHit`,WindowNonClientMouseDown:`windows:WindowNonClientMouseDown`,WindowNonClientMouseLeave:`windows:WindowNonClientMouseLeave`,WindowNonClientMouseMove:`windows:WindowNonClientMouseMove`,WindowNonClientMouseUp:`windows:WindowNonClientMouseUp`,WindowPaint:`windows:WindowPaint`,WindowRestore:`windows:WindowRestore`,WindowSetFocus:`windows:WindowSetFocus`,WindowShow:`windows:WindowShow`,WindowStartMove:`windows:WindowStartMove`,WindowStartResize:`windows:WindowStartResize`,WindowUnFullscreen:`windows:WindowUnFullscreen`,WindowZOrderChanged:`windows:WindowZOrderChanged`,WindowMinimise:`windows:WindowMinimise`,WindowUnMinimise:`windows:WindowUnMinimise`,WindowMaximise:`windows:WindowMaximise`,WindowUnMaximise:`windows:WindowUnMaximise`}),Mac:Object.freeze({ApplicationDidBecomeActive:`mac:ApplicationDidBecomeActive`,ApplicationDidChangeBackingProperties:`mac:ApplicationDidChangeBackingProperties`,ApplicationDidChangeEffectiveAppearance:`mac:ApplicationDidChangeEffectiveAppearance`,ApplicationDidChangeIcon:`mac:ApplicationDidChangeIcon`,ApplicationDidChangeOcclusionState:`mac:ApplicationDidChangeOcclusionState`,ApplicationDidChangeScreenParameters:`mac:ApplicationDidChangeScreenParameters`,ApplicationDidChangeStatusBarFrame:`mac:ApplicationDidChangeStatusBarFrame`,ApplicationDidChangeStatusBarOrientation:`mac:ApplicationDidChangeStatusBarOrientation`,ApplicationDidChangeTheme:`mac:ApplicationDidChangeTheme`,ApplicationDidFinishLaunching:`mac:ApplicationDidFinishLaunching`,ApplicationDidHide:`mac:ApplicationDidHide`,ApplicationDidResignActive:`mac:ApplicationDidResignActive`,ApplicationDidUnhide:`mac:ApplicationDidUnhide`,ApplicationDidUpdate:`mac:ApplicationDidUpdate`,ApplicationDidWake:`mac:ApplicationDidWake`,ApplicationScreensDidSleep:`mac:ApplicationScreensDidSleep`,ApplicationScreensDidWake:`mac:ApplicationScreensDidWake`,ApplicationShouldHandleReopen:`mac:ApplicationShouldHandleReopen`,ApplicationWillBecomeActive:`mac:ApplicationWillBecomeActive`,ApplicationWillFinishLaunching:`mac:ApplicationWillFinishLaunching`,ApplicationWillHide:`mac:ApplicationWillHide`,ApplicationWillResignActive:`mac:ApplicationWillResignActive`,ApplicationWillSleep:`mac:ApplicationWillSleep`,ApplicationWillTerminate:`mac:ApplicationWillTerminate`,ApplicationWillUnhide:`mac:ApplicationWillUnhide`,ApplicationWillUpdate:`mac:ApplicationWillUpdate`,MenuDidAddItem:`mac:MenuDidAddItem`,MenuDidBeginTracking:`mac:MenuDidBeginTracking`,MenuDidClose:`mac:MenuDidClose`,MenuDidDisplayItem:`mac:MenuDidDisplayItem`,MenuDidEndTracking:`mac:MenuDidEndTracking`,MenuDidHighlightItem:`mac:MenuDidHighlightItem`,MenuDidOpen:`mac:MenuDidOpen`,MenuDidPopUp:`mac:MenuDidPopUp`,MenuDidRemoveItem:`mac:MenuDidRemoveItem`,MenuDidSendAction:`mac:MenuDidSendAction`,MenuDidSendActionToItem:`mac:MenuDidSendActionToItem`,MenuDidUpdate:`mac:MenuDidUpdate`,MenuWillAddItem:`mac:MenuWillAddItem`,MenuWillBeginTracking:`mac:MenuWillBeginTracking`,MenuWillDisplayItem:`mac:MenuWillDisplayItem`,MenuWillEndTracking:`mac:MenuWillEndTracking`,MenuWillHighlightItem:`mac:MenuWillHighlightItem`,MenuWillOpen:`mac:MenuWillOpen`,MenuWillPopUp:`mac:MenuWillPopUp`,MenuWillRemoveItem:`mac:MenuWillRemoveItem`,MenuWillSendAction:`mac:MenuWillSendAction`,MenuWillSendActionToItem:`mac:MenuWillSendActionToItem`,MenuWillUpdate:`mac:MenuWillUpdate`,WebViewDidCommitNavigation:`mac:WebViewDidCommitNavigation`,WebViewDidFinishNavigation:`mac:WebViewDidFinishNavigation`,WebViewDidReceiveServerRedirectForProvisionalNavigation:`mac:WebViewDidReceiveServerRedirectForProvisionalNavigation`,WebViewDidStartProvisionalNavigation:`mac:WebViewDidStartProvisionalNavigation`,WindowDidBecomeKey:`mac:WindowDidBecomeKey`,WindowDidBecomeMain:`mac:WindowDidBecomeMain`,WindowDidBeginSheet:`mac:WindowDidBeginSheet`,WindowDidChangeAlpha:`mac:WindowDidChangeAlpha`,WindowDidChangeBackingLocation:`mac:WindowDidChangeBackingLocation`,WindowDidChangeBackingProperties:`mac:WindowDidChangeBackingProperties`,WindowDidChangeCollectionBehavior:`mac:WindowDidChangeCollectionBehavior`,WindowDidChangeEffectiveAppearance:`mac:WindowDidChangeEffectiveAppearance`,WindowDidChangeOcclusionState:`mac:WindowDidChangeOcclusionState`,WindowDidChangeOrderingMode:`mac:WindowDidChangeOrderingMode`,WindowDidChangeScreen:`mac:WindowDidChangeScreen`,WindowDidChangeScreenParameters:`mac:WindowDidChangeScreenParameters`,WindowDidChangeScreenProfile:`mac:WindowDidChangeScreenProfile`,WindowDidChangeScreenSpace:`mac:WindowDidChangeScreenSpace`,WindowDidChangeScreenSpaceProperties:`mac:WindowDidChangeScreenSpaceProperties`,WindowDidChangeSharingType:`mac:WindowDidChangeSharingType`,WindowDidChangeSpace:`mac:WindowDidChangeSpace`,WindowDidChangeSpaceOrderingMode:`mac:WindowDidChangeSpaceOrderingMode`,WindowDidChangeTitle:`mac:WindowDidChangeTitle`,WindowDidChangeToolbar:`mac:WindowDidChangeToolbar`,WindowDidDeminiaturize:`mac:WindowDidDeminiaturize`,WindowDidEndSheet:`mac:WindowDidEndSheet`,WindowDidEnterFullScreen:`mac:WindowDidEnterFullScreen`,WindowDidEnterVersionBrowser:`mac:WindowDidEnterVersionBrowser`,WindowDidExitFullScreen:`mac:WindowDidExitFullScreen`,WindowDidExitVersionBrowser:`mac:WindowDidExitVersionBrowser`,WindowDidExpose:`mac:WindowDidExpose`,WindowDidFocus:`mac:WindowDidFocus`,WindowDidMiniaturize:`mac:WindowDidMiniaturize`,WindowDidMove:`mac:WindowDidMove`,WindowDidOrderOffScreen:`mac:WindowDidOrderOffScreen`,WindowDidOrderOnScreen:`mac:WindowDidOrderOnScreen`,WindowDidResignKey:`mac:WindowDidResignKey`,WindowDidResignMain:`mac:WindowDidResignMain`,WindowDidResize:`mac:WindowDidResize`,WindowDidUpdate:`mac:WindowDidUpdate`,WindowDidUpdateAlpha:`mac:WindowDidUpdateAlpha`,WindowDidUpdateCollectionBehavior:`mac:WindowDidUpdateCollectionBehavior`,WindowDidUpdateCollectionProperties:`mac:WindowDidUpdateCollectionProperties`,WindowDidUpdateShadow:`mac:WindowDidUpdateShadow`,WindowDidUpdateTitle:`mac:WindowDidUpdateTitle`,WindowDidUpdateToolbar:`mac:WindowDidUpdateToolbar`,WindowDidZoom:`mac:WindowDidZoom`,WindowFileDraggingEntered:`mac:WindowFileDraggingEntered`,WindowFileDraggingExited:`mac:WindowFileDraggingExited`,WindowFileDraggingPerformed:`mac:WindowFileDraggingPerformed`,WindowHide:`mac:WindowHide`,WindowMaximise:`mac:WindowMaximise`,WindowUnMaximise:`mac:WindowUnMaximise`,WindowMinimise:`mac:WindowMinimise`,WindowUnMinimise:`mac:WindowUnMinimise`,WindowShouldClose:`mac:WindowShouldClose`,WindowShow:`mac:WindowShow`,WindowWillBecomeKey:`mac:WindowWillBecomeKey`,WindowWillBecomeMain:`mac:WindowWillBecomeMain`,WindowWillBeginSheet:`mac:WindowWillBeginSheet`,WindowWillChangeOrderingMode:`mac:WindowWillChangeOrderingMode`,WindowWillClose:`mac:WindowWillClose`,WindowWillDeminiaturize:`mac:WindowWillDeminiaturize`,WindowWillEnterFullScreen:`mac:WindowWillEnterFullScreen`,WindowWillEnterVersionBrowser:`mac:WindowWillEnterVersionBrowser`,WindowWillExitFullScreen:`mac:WindowWillExitFullScreen`,WindowWillExitVersionBrowser:`mac:WindowWillExitVersionBrowser`,WindowWillFocus:`mac:WindowWillFocus`,WindowWillMiniaturize:`mac:WindowWillMiniaturize`,WindowWillMove:`mac:WindowWillMove`,WindowWillOrderOffScreen:`mac:WindowWillOrderOffScreen`,WindowWillOrderOnScreen:`mac:WindowWillOrderOnScreen`,WindowWillResignMain:`mac:WindowWillResignMain`,WindowWillResize:`mac:WindowWillResize`,WindowWillUnfocus:`mac:WindowWillUnfocus`,WindowWillUpdate:`mac:WindowWillUpdate`,WindowWillUpdateAlpha:`mac:WindowWillUpdateAlpha`,WindowWillUpdateCollectionBehavior:`mac:WindowWillUpdateCollectionBehavior`,WindowWillUpdateCollectionProperties:`mac:WindowWillUpdateCollectionProperties`,WindowWillUpdateShadow:`mac:WindowWillUpdateShadow`,WindowWillUpdateTitle:`mac:WindowWillUpdateTitle`,WindowWillUpdateToolbar:`mac:WindowWillUpdateToolbar`,WindowWillUpdateVisibility:`mac:WindowWillUpdateVisibility`,WindowWillUseStandardFrame:`mac:WindowWillUseStandardFrame`,WindowZoomIn:`mac:WindowZoomIn`,WindowZoomOut:`mac:WindowZoomOut`,WindowZoomReset:`mac:WindowZoomReset`,WebViewWebContentProcessDidTerminate:`mac:WebViewWebContentProcessDidTerminate`}),Linux:Object.freeze({ApplicationStartup:`linux:ApplicationStartup`,SystemDidWake:`linux:SystemDidWake`,SystemThemeChanged:`linux:SystemThemeChanged`,SystemWillSleep:`linux:SystemWillSleep`,WindowDeleteEvent:`linux:WindowDeleteEvent`,WindowDidMove:`linux:WindowDidMove`,WindowDidResize:`linux:WindowDidResize`,WindowFocusIn:`linux:WindowFocusIn`,WindowFocusOut:`linux:WindowFocusOut`,WindowLoadStarted:`linux:WindowLoadStarted`,WindowLoadRedirected:`linux:WindowLoadRedirected`,WindowLoadCommitted:`linux:WindowLoadCommitted`,WindowLoadFinished:`linux:WindowLoadFinished`}),iOS:Object.freeze({ApplicationDidBecomeActive:`ios:ApplicationDidBecomeActive`,ApplicationDidEnterBackground:`ios:ApplicationDidEnterBackground`,ApplicationDidFinishLaunching:`ios:ApplicationDidFinishLaunching`,ApplicationDidReceiveMemoryWarning:`ios:ApplicationDidReceiveMemoryWarning`,ApplicationWillEnterForeground:`ios:ApplicationWillEnterForeground`,ApplicationWillResignActive:`ios:ApplicationWillResignActive`,ApplicationWillTerminate:`ios:ApplicationWillTerminate`,WindowDidLoad:`ios:WindowDidLoad`,WindowWillAppear:`ios:WindowWillAppear`,WindowDidAppear:`ios:WindowDidAppear`,WindowWillDisappear:`ios:WindowWillDisappear`,WindowDidDisappear:`ios:WindowDidDisappear`,WindowSafeAreaInsetsChanged:`ios:WindowSafeAreaInsetsChanged`,WindowOrientationChanged:`ios:WindowOrientationChanged`,WindowTouchBegan:`ios:WindowTouchBegan`,WindowTouchMoved:`ios:WindowTouchMoved`,WindowTouchEnded:`ios:WindowTouchEnded`,WindowTouchCancelled:`ios:WindowTouchCancelled`,WebViewDidStartNavigation:`ios:WebViewDidStartNavigation`,WebViewDidFinishNavigation:`ios:WebViewDidFinishNavigation`,WebViewDidFailNavigation:`ios:WebViewDidFailNavigation`,WebViewDecidePolicyForNavigationAction:`ios:WebViewDecidePolicyForNavigationAction`,BatteryChanged:`ios:BatteryChanged`,NetworkChanged:`ios:NetworkChanged`,ThemeChanged:`ios:ThemeChanged`,ScreenLocked:`ios:ScreenLocked`,ScreenUnlocked:`ios:ScreenUnlocked`}),Android:Object.freeze({ActivityCreated:`android:ActivityCreated`,ActivityStarted:`android:ActivityStarted`,ActivityResumed:`android:ActivityResumed`,ActivityPaused:`android:ActivityPaused`,ActivityStopped:`android:ActivityStopped`,ActivityDestroyed:`android:ActivityDestroyed`,ApplicationLowMemory:`android:ApplicationLowMemory`,WebViewPageStarted:`android:WebViewPageStarted`,WebViewPageFinished:`android:WebViewPageFinished`,BatteryChanged:`android:BatteryChanged`,NetworkChanged:`android:NetworkChanged`,ThemeChanged:`android:ThemeChanged`,ScreenLocked:`android:ScreenLocked`,ScreenUnlocked:`android:ScreenUnlocked`}),Common:Object.freeze({ApplicationOpenedWithFile:`common:ApplicationOpenedWithFile`,ApplicationStarted:`common:ApplicationStarted`,ApplicationLaunchedWithUrl:`common:ApplicationLaunchedWithUrl`,ThemeChanged:`common:ThemeChanged`,SystemDidWake:`common:SystemDidWake`,SystemWillSleep:`common:SystemWillSleep`,WindowClosing:`common:WindowClosing`,WindowDidMove:`common:WindowDidMove`,WindowDidResize:`common:WindowDidResize`,WindowDPIChanged:`common:WindowDPIChanged`,WindowFilesDropped:`common:WindowFilesDropped`,WindowFocus:`common:WindowFocus`,WindowFullscreen:`common:WindowFullscreen`,WindowHide:`common:WindowHide`,WindowLostFocus:`common:WindowLostFocus`,WindowMaximise:`common:WindowMaximise`,WindowMinimise:`common:WindowMinimise`,WindowToggleFrameless:`common:WindowToggleFrameless`,WindowRestore:`common:WindowRestore`,WindowRuntimeReady:`common:WindowRuntimeReady`,WindowShow:`common:WindowShow`,WindowUnFullscreen:`common:WindowUnFullscreen`,WindowUnMaximise:`common:WindowUnMaximise`,WindowUnMinimise:`common:WindowUnMinimise`,WindowZoom:`common:WindowZoom`,WindowZoomIn:`common:WindowZoomIn`,WindowZoomOut:`common:WindowZoomOut`,WindowZoomReset:`common:WindowZoomReset`,BatteryChanged:`common:BatteryChanged`,NetworkChanged:`common:NetworkChanged`,ScreenLocked:`common:ScreenLocked`,ScreenUnlocked:`common:ScreenUnlocked`,LowMemory:`common:LowMemory`})}),on=e({Emit:()=>gn,Off:()=>mn,OffAll:()=>hn,On:()=>fn,OnMultiple:()=>dn,Once:()=>pn,Types:()=>an,WailsEvent:()=>ln});t&&(window._wails=window._wails||{},window._wails.dispatchWailsEvent=un);var sn=u(s.Events),cn=0,ln=class{constructor(e,t){this.name=e,this.data=t??null}};function un(e){let t=N.get(e.name);if(!t)return;let n=new ln(e.name,e.name in tn?tn[e.name](e.data):e.data);`sender`in e&&(n.sender=e.sender);let r=new Set;for(let e of t.slice())e.dispatch(n)&&r.add(e);if(r.size>0){let t=N.get(e.name);if(t){let n=t.filter(e=>!r.has(e));n.length===0?N.delete(e.name):N.set(e.name,n)}}}function dn(e,t,n){let r=N.get(e)||[],i=new nn(e,t,n);return r.push(i),N.set(e,r),()=>rn(i)}function fn(e,t){return dn(e,t,-1)}function pn(e,t){return dn(e,t,1)}function mn(...e){e.forEach(e=>N.delete(e))}function hn(){N.clear()}function gn(e,t){return sn(cn,new ln(e,t))}var _n=`data-file-drop-target`,P=`file-drop-target-active`,F=null,vn=0,yn=1,bn=2,xn=3,Sn=4,Cn=5,wn=6,Tn=7,En=8,Dn=9,On=10,kn=11,An=12,jn=13,Mn=14,Nn=15,Pn=16,Fn=17,In=18,Ln=19,Rn=20,zn=21,Bn=22,Vn=23,Hn=24,Un=25,Wn=26,Gn=27,Kn=28,qn=29,Jn=30,Yn=31,Xn=32,Zn=33,Qn=34,$n=35,er=36,tr=37,nr=38,rr=39,ir=40,ar=41,or=42,sr=43,cr=44,lr=45,ur=46,dr=47,fr=48,pr=49,mr=50,hr=51,gr=52;function _r(e){return e?e.closest(`[${_n}]`):null}function vr(){return window.chrome?.webview?.postMessageWithAdditionalObjects!=null&&window._wails?.flags?.enableFileDrop===!0}function yr(e,t,n){window.chrome?.webview?.postMessageWithAdditionalObjects&&window.chrome.webview.postMessageWithAdditionalObjects(`file:drop:${e}:${t}`,n)}var br=!1;function xr(){br=!1,F&&=(F.classList.remove(P),null)}function Sr(){window._wails?.flags?.enableFileDrop!==!1&&(br=!0)}function Cr(){xr()}function wr(e,t){if(!br||window._wails?.flags?.enableFileDrop===!1)return;let n=_r(document.elementFromPoint(e,t));F&&F!==n&&F.classList.remove(P),n?(n.classList.add(P),F=n):F=null}var I=Symbol(`caller`),Tr=new class e{constructor(t=``){this[I]=u(s.Window,t);for(let t of Object.getOwnPropertyNames(e.prototype))t!==`constructor`&&typeof this[t]==`function`&&(this[t]=this[t].bind(this))}Get(t){return new e(t)}Position(){return this[I](vn)}Center(){return this[I](yn)}Close(){return this[I](bn)}DisableSizeConstraints(){return this[I](xn)}EnableSizeConstraints(){return this[I](Sn)}Focus(){return this[I](Cn)}ForceReload(){return this[I](wn)}Fullscreen(){return this[I](Tn)}GetScreen(){return this[I](En)}GetZoom(){return this[I](Dn)}Height(){return this[I](On)}Hide(){return this[I](kn)}IsFocused(){return this[I](An)}IsFullscreen(){return this[I](jn)}IsMaximised(){return this[I](Mn)}IsMinimised(){return this[I](Nn)}Maximise(){return this[I](Pn)}Minimise(){return this[I](Fn)}Name(){return this[I](In)}OpenDevTools(){return this[I](Ln)}RelativePosition(){return this[I](Rn)}Reload(){return this[I](zn)}Resizable(){return this[I](Bn)}Restore(){return this[I](Vn)}SetPosition(e,t){return this[I](Hn,{x:e,y:t})}SetAlwaysOnTop(e){return this[I](Un,{alwaysOnTop:e})}SetBackgroundColour(e,t,n,r){return this[I](Wn,{r:e,g:t,b:n,a:r})}SetFrameless(e){return this[I](Gn,{frameless:e})}SetFullscreenButtonEnabled(e){return this[I](Kn,{enabled:e})}SetMaxSize(e,t){return this[I](qn,{width:e,height:t})}SetMinSize(e,t){return this[I](Jn,{width:e,height:t})}SetRelativePosition(e,t){return this[I](Yn,{x:e,y:t})}SetResizable(e){return this[I](Xn,{resizable:e})}SetSize(e,t){return this[I](Zn,{width:e,height:t})}SetTitle(e){return this[I](Qn,{title:e})}SetZoom(e){return this[I]($n,{zoom:e})}Show(){return this[I](er)}Size(){return this[I](tr)}ToggleFullscreen(){return this[I](nr)}ToggleMaximise(){return this[I](rr)}ToggleFrameless(){return this[I](ir)}UnFullscreen(){return this[I](ar)}UnMaximise(){return this[I](or)}UnMinimise(){return this[I](sr)}Width(){return this[I](cr)}Zoom(){return this[I](lr)}ZoomIn(){return this[I](ur)}ZoomOut(){return this[I](dr)}ZoomReset(){return this[I](fr)}HandlePlatformFileDrop(e,t,n){if(window._wails?.flags?.enableFileDrop===!1)return;let r=_r(document.elementFromPoint(t,n));if(!r)return;let i={id:r.id,classList:Array.from(r.classList),attributes:{}};for(let e=0;e<r.attributes.length;e++){let t=r.attributes[e];i.attributes[t.name]=t.value}let a={filenames:e,x:t,y:n,elementDetails:i};this[I](mr,a),xr()}SetScreen(e){return this[I](gr,{screenID:e})}SnapAssist(){return this[I](pr)}Print(){return this[I](hr)}}(``);function Er(){let e=document.documentElement,t=0;e.addEventListener(`dragenter`,e=>{if(!e.dataTransfer?.types.includes(`Files`))return;if(e.preventDefault(),window._wails?.flags?.enableFileDrop===!1){e.dataTransfer.dropEffect=`none`;return}t++;let n=_r(document.elementFromPoint(e.clientX,e.clientY));F&&F!==n&&F.classList.remove(P),n?(n.classList.add(P),e.dataTransfer.dropEffect=`copy`,F=n):(e.dataTransfer.dropEffect=`none`,F=null)},!1),e.addEventListener(`dragover`,e=>{if(!e.dataTransfer?.types.includes(`Files`))return;if(e.preventDefault(),window._wails?.flags?.enableFileDrop===!1){e.dataTransfer.dropEffect=`none`;return}let t=_r(document.elementFromPoint(e.clientX,e.clientY));F&&F!==t&&F.classList.remove(P),t?(t.classList.contains(P)||t.classList.add(P),e.dataTransfer.dropEffect=`copy`,F=t):(e.dataTransfer.dropEffect=`none`,F=null)},!1),e.addEventListener(`dragleave`,e=>{e.dataTransfer?.types.includes(`Files`)&&(e.preventDefault(),window._wails?.flags?.enableFileDrop!==!1&&e.relatedTarget!==null&&(t--,(t===0||F&&!F.contains(e.relatedTarget))&&(F&&=(F.classList.remove(P),null),t=0)))},!1),e.addEventListener(`drop`,e=>{if(e.dataTransfer?.types.includes(`Files`)&&(e.preventDefault(),window._wails?.flags?.enableFileDrop!==!1&&(t=0,F&&=(F.classList.remove(P),null),vr()))){let t=[];if(e.dataTransfer.items){for(let n of e.dataTransfer.items)if(n.kind===`file`){let e=n.getAsFile();e&&t.push(e)}}else if(e.dataTransfer.files)for(let n of e.dataTransfer.files)t.push(n);t.length>0&&yr(e.clientX,e.clientY,t)}},!1)}typeof window<`u`&&typeof document<`u`&&Er(),t&&(window._wails=window._wails||{}),t&&(window._wails.invoke=h,window._wails.clientId=c),t&&(window._wails.handlePlatformFileDrop=Tr.HandlePlatformFileDrop.bind(Tr)),t&&(window._wails.handleDragEnter=Sr,window._wails.handleDragLeave=Cr,window._wails.handleDragOver=wr),t&&h(`wails:runtime:ready`);function Dr(e){return fetch(e,{method:`HEAD`}).then(t=>{if(t.ok&&(t.headers.get(`content-type`)||``).toLowerCase().includes(`javascript`)){let t=document.createElement(`script`);t.src=e,document.head.appendChild(t)}}).catch(()=>{})}t&&Dr(`/wails/custom.js`);var Or={9327511:`theme/api.Delete`,22554797:`backup/service.RestoreLocalBackup`,60968280:`translation/api.Providers`,61478506:`today/service.ExportMarkdown`,80144213:`feed/service.PreviewIcon`,88282241:`chat/api.Archived`,93524192:`library/service.GetArticleMetadata`,95363626:`backup/service.Close`,153830787:`library/service.BatchSetRead`,160209044:`applog/api.PickDir`,191553542:`library/service.MarkQueryRead`,220793528:`library/service.FetchImageDataURI`,221240602:`backup/service.ClearRestoreBackups`,222087680:`chat/api.OpenDefaultWorkspaceDir`,228020519:`notification/api.CreateInboxItem`,252287965:`notification/api.PreviewTask`,265525235:`theme/api.Dir`,271622861:`notification/api.CancelWeChatBinding`,287074396:`library/service.DeleteHighlight`,287315539:`appagent/api.SaveCustomShell`,307089911:`backup/service.ListRestoreBackups`,317641650:`notification/api.CompleteWeChatBinding`,338867464:`applog/api.AvailableDates`,385331160:`appagent/api.ResolvePlan`,408844190:`appagent/api.Grants`,421779093:`chat/api.PinContextArticle`,467150444:`translation/api.Translate`,510698565:`articleai/api.QueueAssessments`,530367747:`articleai/api.SaveWeights`,556480001:`articleai/api.SaveFeedback`,564494613:`library/service.SetFavorite`,592077039:`navigation/service.Save`,599940351:`updater/service.CancelDownload`,609856251:`notification/api.AcknowledgeLocalNotice`,621958475:`notification/api.StartWeChatBinding`,640030590:`netproxy/service.Save`,650477596:`backup/service.RestoreRemoteBackup`,663355559:`applog/api.Recent`,664051011:`reader/service.Get`,681662390:`refresh/api.Get`,686283370:`appagent/api.SaveGrant`,686777260:`chat/api.Model`,699438315:`updater/service.Apply`,700997893:`chat/api.SaveContext`,709141663:`chat/api.Groups`,716453335:`appagent/api.AnswerQuestion`,722739678:`articleai/api.SaveAssessmentRule`,725179920:`backup/service.PickRestorePath`,726952673:`library/service.Get`,813467463:`app/bootstrapservice.Cancel`,840558405:`updater/service.GetConfig`,842035030:`library/service.SaveExportFile`,862206746:`articleai/api.Save`,867259103:`library/service.BatchSetFavorite`,874329507:`appagent/api.SaveMCPServer`,902147804:`articleai/api.DraftPolicy`,909175009:`reader/service.OpenLink`,909671086:`notification/api.ResumeWeChatBinding`,911832973:`library/service.SetRead`,931340592:`applog/api.DefaultDir`,933065944:`appagent/api.PendingPlans`,947991846:`library/service.FetchWebPage`,974845944:`notification/api.SendArticle`,997071179:`backup/service.StartScheduler`,1001183056:`notification/api.SaveChannel`,1004751526:`chat/api.CreateWithContext`,1018051221:`theme/api.OpenThemesDir`,1030264039:`aiconfig/api.DeleteProvider`,1061356917:`aiconfig/api.SaveModel`,1066366439:`backup/service.ListRemoteBackups`,1071874744:`transfer/api.ExportOPML`,1097240442:`media/api.CacheSize`,1103378143:`notification/api.SaveRule`,1104536090:`transfer/api.Discard`,1114200357:`aiconfig/api.SaveProvider`,1149328226:`refresh/api.Start`,1158139173:`chat/api.GenerateContextSummary`,1175871042:`transfer/api.PreviewOPML`,1179225737:`updater/service.Download`,1180585292:`chat/api.ActiveConversationIDs`,1193609540:`translation/api.SaveProviderConfig`,1200503791:`translation/api.Clear`,1215161111:`chat/api.List`,1232772946:`library/service.ListArchivedArticles`,1249263163:`notification/api.GetInboxStats`,1299345816:`app/bootstrapservice.GetOperation`,1303965377:`notification/api.ListTaskSessionTurns`,1310663217:`today/service.Snapshot`,1329407551:`notification/api.MarkInboxRead`,1331062313:`articlesummary/service.Overview`,1346472543:`articleai/api.FeaturedAssessment`,1348707146:`reader/service.Extract`,1397630863:`chat/api.CreateInGroup`,1405195532:`chat/api.Delete`,1412016447:`feed/service.Discover`,1421854345:`chat/api.Cancel`,1431451500:`library/service.ArchiveArticles`,1445926098:`chat/api.ResolveWorkspaceLink`,1472258134:`notification/api.DeleteInboxItem`,1479310597:`translation/api.GetProviderConfig`,1498186477:`theme/api.ActiveCSS`,1514945300:`appagent/api.MCPServer`,1532627401:`chat/api.Send`,1536665357:`library/service.SaveWebURL`,1588041096:`library/service.DeleteArticlesPermanently`,1588075802:`library/service.UpdateHighlight`,1610506654:`translation/api.DeleteProviderConfig`,1613519569:`backup/service.RunS3BackupNow`,1631423698:`chat/api.SetGroupArchived`,1632614291:`library/service.PreviewArticleCleanup`,1650854645:`appagent/api.DisconnectMCP`,1670670481:`chat/api.ArchivedGroups`,1701016744:`theme/api.Get`,1707495478:`navigation/service.SetMembership`,1711953144:`feed/service.List`,1717403751:`chat/api.Messages`,1731014851:`chat/api.ListWorkspaceDir`,1731722671:`chat/api.OpenWorkspacePath`,1742397579:`feed/service.Reorder`,1745716967:`notification/api.CancelRecipientPairing`,1752349171:`transfer/api.ImportOPML`,1767286696:`theme/api.ImportZip`,1781592381:`translation/api.Languages`,1797199464:`chat/api.WorkspaceInfo`,1799248940:`notification/api.ListInbox`,1818819389:`library/service.Query`,1819977119:`chat/api.SetPinned`,1829003324:`notification/api.ListLocalNotices`,1830545519:`app/bootstrapservice.StartProbe`,1834298726:`articlesummary/service.Get`,1839737725:`articlesummary/service.Generate`,1845684583:`appagent/api.DecideAction`,1855849666:`notification/api.SendRecipientVerification`,1867135174:`navigation/service.Remove`,1870139469:`chat/api.SaveWorkspaceFileAs`,1877780694:`library/service.RecordReadingHeartbeat`,1911365695:`chat/api.Branch`,1927512529:`appagent/api.SaveToolPermission`,1934549122:`library/service.CleanStorageCaches`,1946494661:`appagent/api.SaveDefaultShell`,1959733327:`transfer/api.ChooseExport`,1970098953:`appagent/api.SaveSkill`,1990894110:`settings/service.Update`,2038296473:`aiconfig/api.TestConnection`,2067845005:`chat/api.SaveGroup`,2108684748:`feed/service.Get`,2116358662:`appagent/api.SaveToolPermissions`,2118887412:`translation/api.Cancel`,2123999288:`appagent/api.SkillDetails`,2125387270:`theme/api.PickCSSFile`,2138574303:`articleai/api.FeaturedStatus`,"2155886422":`library/service.RebuildSearch`,"2165589606":`notification/api.PreviewRule`,"2179801200":`notification/api.ListTaskSessions`,"2190947957":`articleai/api.SetTranslationMethod`,"2204804794":`chat/api.PickGroupFolders`,"2218215256":`notification/api.SaveTask`,"2219671421":`today/service.SetSaveHook`,"2231617172":`chat/api.Steer`,"2240750336":`backup/service.RestartApp`,"2255223543":`notification/api.TestRecipient`,"2259656370":`media/api.ClearCache`,"2260579370":`chat/api.GroupConversations`,"2363847089":`feed/service.Update`,"2367635639":`appagent/api.RotateMCPToken`,"2370131800":`chat/api.ContextStatus`,"2371150820":`backup/service.TestS3Connection`,"2394538500":`theme/api.ImportCSS`,"2441377345":`navigation/service.Reorder`,"2448999333":`notification/api.ResolveInboxByDedupeKey`,"2493303021":`netproxy/service.Get`,"2513458563":`netproxy/service.Load`,"2522817796":`chat/api.PickAttachments`,"2537982059":`chat/api.PickDefaultWorkspaceDir`,"2540396938":`updater/service.RunBackgroundCheck`,"2558557673":`settings/service.Get`,"2562085129":`notification/api.DeleteRule`,"2582421120":`articleai/api.AssessmentRules`,"2629741349":`chat/api.Rename`,"2632847481":`settings/service.SaveOverviewPreferences`,"2649804259":`appagent/api.ConnectMCP`,"2685091385":`appagent/api.MCPClients`,"2692555815":`appagent/api.SaveSkillPackage`,"2694478898":`feed/service.Restore`,"2697591330":`articleai/api.ControlAssessment`,"2708159785":`desktop/notifier.Send`,"2715266292":`notification/api.PollWeChatBinding`,"2735609490":`library/service.GetReadingStats`,"2737986078":`chat/api.CreateGroup`,"2746818170":`library/service.ApplyAutoRead`,"2751688823":`chat/api.Create`,"2788861225":`aiconfig/api.FetchModels`,"2794015476":`appagent/api.ForgetMCP`,"2794249151":`chat/api.DeleteGroup`,"2827012914":`theme/api.PickZipFile`,"2834329553":`updater/service.GetStatus`,"2852703163":`articleai/api.ApplyPolicy`,"2865056481":`appagent/api.RotateGrantToken`,"2870472278":`appagent/api.UpdateGrant`,"2883087034":`articleai/api.AssessmentOverview`,"2899489627":`notification/api.ListExternalChannels`,"2905756011":`notification/api.ListRules`,"2907909422":`chat/api.ReadWorkspaceFile`,"2913310837":`theme/api.OpenURL`,"2940560977":`theme/api.ExportZip`,"2944733563":`backup/service.PreviewLocalBackup`,"2967826316":`aiconfig/api.Assign`,"2972561924":`theme/api.List`,"2984739842":`articleai/api.Settings`,"3016313620":`library/service.RestoreArticles`,"3052723976":`refresh/api.Cancel`,"3057256847":`backup/service.ExportLocal`,"3057982860":`settings/service.ListSystemFonts`,"3098122271":`aiconfig/api.Brands`,"3099533909":`appagent/api.ImportSkill`,"3140995925":`appagent/api.RecentAudit`,"3151911364":`notification/api.ConfirmRecipientVerification`,"3160761545":`navigation/service.PreviewDelete`,"3168913844":`articleai/api.QueueAssessment`,"3177523396":`backup/service.GetConfig`,"3198391091":`appagent/api.MCPClientLogs`,"3215142786":`today/service.GenerateBriefing`,"3260859294":`notification/api.DeleteTask`,"3261782262":`chat/api.SetRunApprovalMode`,"3274664230":`notification/api.DeleteChannel`,"3276359124":`settings/service.GetOverviewPreferences`,"3291600195":`aiconfig/api.BrandIcon`,"3294707955":`notification/api.TestChannel`,"3296263233":`aiconfig/api.List`,"3310666406":`chat/api.WatchWorkspaceDir`,"3311263919":`applog/api.StorageStatus`,"3315213868":`chat/api.GroupDetails`,"3318049091":`translation/api.TestProvider`,"3374628367":`notification/api.ClearReadInbox`,"3384543168":`appagent/api.ShellSettings`,"3387116685":`updater/service.IgnoreVersion`,"3426582233":`notification/api.StartRecipientPairing`,"3466576188":`today/service.EarlierArticles`,"3495271926":`notification/api.ListTasks`,"3500121592":`feed/service.Remove`,"3500215197":`library/service.CreateHighlight`,"3505386438":`backup/service.PreviewRemoteBackup`,"3521160645":`appagent/api.PendingQuestions`,"3546688112":`theme/api.Apply`,"3584623655":`aiconfig/api.DeleteModel`,"3591189039":`app/bootstrapservice.GetInfo`,"3594110732":`library/service.ExecuteArticleCleanup`,"3617098527":`appagent/api.DeleteSkill`,"3620143584":`transfer/api.ChooseImport`,"3643194636":`library/service.GetArticleStats`,"3646000150":`notification/api.ListRuns`,"3649395851":`theme/api.ResetToDefault`,"3649831188":`chat/api.DefaultWorkspaceDir`,"3660306407":`backup/service.DeleteRestoreBackup`,"3670206247":`applog/api.ExportRange`,"3685363498":`library/service.GetReadingDayDetail`,"3694956254":`navigation/service.List`,"3696983530":`chat/api.ListScheduledConversations`,"3726014616":`media/api.CopyInlineImage`,"3733276133":`appagent/api.ToolPermissions`,"3735443839":`library/service.List`,"3736220962":`translation/api.ListProviderConfigs`,"3747636393":`chat/api.SetAutomaticCompaction`,"3761599245":`appagent/api.SetSkillEnabled`,"3773109019":`library/service.ScanStorage`,"3787425299":`feed/service.Add`,"3788464445":`library/service.CompactDatabase`,"3802819707":`appagent/api.ToolList`,"3827367767":`updater/service.Check`,"3847763346":`chat/api.OpenGroupFolder`,"3860188038":`notification/api.RetryDelivery`,"3860578068":`chat/api.RevealWorkspacePath`,"3889897550":`backup/service.PickExportPath`,"3894345449":`backup/service.SaveConfig`,"3895898203":`refresh/api.Current`,"3941522080":`notification/api.ResolveInboxByID`,"3951057968":`chat/api.InspectClipboardFiles`,"3952469207":`articleai/api.TrialAssessment`,"3965141328":`notification/api.MarkAllInboxRead`,"3984289147":`notification/api.ListTaskSessionsPage`,"4014755756":`notification/api.ListChannels`,"4023748505":`theme/api.Save`,"4029147643":`appagent/api.Skills`,"4032231351":`chat/api.UnwatchWorkspaceDir`,"4056392106":`translation/api.Get`,"4056633248":`articleai/api.Evaluate`,"4058781618":`chat/api.ListContextConversations`,"4076113139":`appagent/api.PendingActions`,"4079209426":`chat/api.SaveMermaidImage`,"4084116483":`applog/api.OpenDir`,"4118302992":`notification/api.ListDeliveries`,"4124464342":`updater/service.SaveConfig`,"4144039620":`chat/api.ClearWorkspaceWatches`,"4165897866":`library/service.ListHighlights`,"4189170501":`library/service.ExportHighlightsMarkdown`,"4208952735":`notification/api.RecipientPairingStatus`,"4222612690":`desktop/notifier.Authorize`,"4263475837":`applog/api.QueryRange`,"4267904945":`library/service.ResetReadingStats`,"4272467695":`navigation/service.Memberships`,"4280134697":`appagent/api.CancelSkillImport`,"4292385059":`chat/api.SetArchived`},kr=[{id:`default`,name:`默认`,description:`折栈原生极简界面与三端系统材质，克制通透。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`default`,modes:[`light`,`dark`],preview:{light:{background:`#ffffff`,sidebar:`#ededef`,foreground:`#202020`,primary:`#292929`,titlebar:`#f5f5f7`,card:`#ffffff`,border:`#e5e5e7`,radius:`8px`,borderWidth:`1px`,style:`default`},dark:{background:`#202022`,sidebar:`#232327`,foreground:`#f1f1f2`,primary:`#ededf0`,titlebar:`#232327`,card:`#2a2a2d`,border:`#39393d`,radius:`8px`,borderWidth:`1px`,style:`default`}},lightCss:``,darkCss:``,readme:`# 默认主题

折栈原生界面风格，保留 macOS 毛玻璃、Windows 亚克力与 Linux 原生实色窗口材质，中性柔和、耐看克制。`,revision:`default`},{id:`builtin:sujian`,name:`素笺`,description:`东方宣纸花笺手记：淡雅宣纸落叶水印、居中白纸浮页、朱砂微线与首字下沉。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f6f3ed`,sidebar:`#f3efe7`,foreground:`#2b2824`,primary:`#a94434`,titlebar:`#f1ece3`,card:`#ffffff`,border:`#e5ded2`,radius:`6px`,borderWidth:`1px`,shadow:`0 2px 12px rgba(43, 40, 36, 0.06)`,style:`editorial`},dark:{background:`#181614`,sidebar:`#1d1a17`,foreground:`#eae3d8`,primary:`#df7a68`,titlebar:`#151311`,card:`#221f1c`,border:`#36302a`,radius:`6px`,borderWidth:`1px`,shadow:`0 4px 16px rgba(0, 0, 0, 0.35)`,style:`editorial`}},codeTheme:{light:`base16/atelier-plateau-light`,dark:`base16/atelier-plateau`},lightCss:`/* 素笺 Sujian · 浅色模式（宣纸花笺手记） */
:root {
  --font-display: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, serif;
  --font-serif: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, serif;
  --theme-radius-sm: 4px;
  --theme-radius-md: 6px;
  --theme-radius-lg: 8px;
  --theme-radius-xl: 10px;
  --radius: 6px;
  --card-radius: 6px;
  --nav-radius: 4px;
  --segmented-radius: 6px;
  --segmented-item-radius: 4px;
  --card-shadow: 0 2px 14px -4px rgba(45, 38, 30, 0.07);

  --background: #f6f3ed;
  --foreground: #2b2824;
  --card: #ffffff;
  --card-foreground: #2b2824;
  --popover: #fcfaf6;
  --popover-foreground: #2b2824;
  --muted: #eee9df;
  --muted-foreground: #71695f;
  --border: #e5ded2;
  --input: #d7cec0;
  --accent: #f0ebe2;
  --accent-foreground: #26221e;
  --primary: #a94434;
  --primary-foreground: #fffdf9;
  --secondary: #efeae0;
  --secondary-foreground: #2b2824;
  --unread-indicator: #b84a39;
  --destructive: #b53a2d;
  --ring: #c26556;

  --titlebar-bg: #f1ece3;
  --titlebar-foreground: #3a352f;
  --titlebar-border: 1px solid rgba(180, 168, 150, 0.35);
  --sidebar: #f4f0e8;
  --sidebar-foreground: #38332d;
  --sidebar-muted-foreground: #70675b;
  --sidebar-accent: rgba(169, 68, 52, 0.08);
  --sidebar-accent-foreground: #26221e;
  --sidebar-border: rgba(180, 168, 150, 0.35);
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(43, 40, 36, 0.045);
  --theme-sidebar-selection: rgba(169, 68, 52, 0.08);
  --theme-sidebar-press: rgba(43, 40, 36, 0.09);

  --reader-background: #f6f3ed;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: rgba(122, 114, 103, 0.32);
}

/* 宣纸花叶水印底面 */
.reading-workspace,
.article-pane,
.reader-pane,
.glass-sidebar {
  background-image: url("./images/xuan-leaves-light.svg");
  background-repeat: repeat;
  background-size: 360px 360px;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
}
.glass-sidebar .nav-item.sidebar-search {
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid var(--border);
}
.nav-selected-surface {
  background: rgba(169, 68, 52, 0.07);
  border-inline-start: 2px solid var(--primary);
}
.nav-item.is-current,
.nav-item[aria-current=page] {
  color: var(--primary);
  font-weight: 600;
}
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: rgba(169, 68, 52, 0.07);
  box-shadow: inset 2px 0 0 var(--primary);
}

.workspace-toolbar {
  background: rgba(246, 243, 237, 0.84);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(180, 168, 150, 0.3);
}
.articles-heading h1,
.chat-header h1 {
  font-family: var(--font-display);
  font-weight: 600;
}

.article-card {
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(215, 206, 192, 0.7);
  box-shadow: var(--card-shadow);
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}
.article-card:hover {
  transform: translateY(-1px);
  border-color: rgba(169, 68, 52, 0.45);
  box-shadow: 0 8px 22px -6px rgba(45, 38, 30, 0.11);
}
.article-row {
  border-bottom: 1px solid rgba(215, 206, 192, 0.5);
}
.article-row.is-selected {
  background: rgba(255, 255, 255, 0.85);
}
.article-row.is-selected::before {
  width: 2px;
  background: var(--primary);
}

/* 居中浮起的纯净白宣纸信页 + 首字下沉 */
.reader-content article {
  background: #ffffff;
  padding: clamp(24px, 4vw, 44px) clamp(22px, 4.5vw, 52px);
  border: 1px solid rgba(229, 222, 210, 0.85);
  box-shadow: 0 4px 28px -8px rgba(43, 40, 36, 0.08);
  border-radius: 4px;
}
.reader-content article > h1 {
  font-family: var(--font-display);
  font-weight: 700;
  letter-spacing: 0.01em;
}
.reader-prose {
  --article-link: #a94434;
  --article-code-bg: #f4f0e8;
}
.reader-prose > p:first-of-type::first-letter {
  float: left;
  font-family: var(--font-serif);
  font-size: 2.55em;
  line-height: 0.92;
  padding: 4px 10px 0 0;
  color: var(--foreground);
}
.reader-prose blockquote {
  border-inline-start: 2px solid var(--primary);
  background: #faf7f2;
  color: #5a5248;
  font-family: var(--font-serif);
}
.reader-prose a {
  text-decoration-color: rgba(169, 68, 52, 0.45);
  text-underline-offset: 4px;
}

[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: #ffffff;
  color: var(--primary);
  box-shadow: inset 0 -2px 0 var(--primary);
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content] {
  background: #fcfaf6;
  border-color: var(--border);
  box-shadow: 0 12px 32px -8px rgba(43, 40, 36, 0.14);
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 素笺 Sujian · 深色模式（夜砚墨笺） */
:root {
  --font-display: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, serif;
  --font-serif: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, serif;
  --theme-radius-sm: 4px;
  --theme-radius-md: 6px;
  --theme-radius-lg: 8px;
  --theme-radius-xl: 10px;
  --radius: 6px;
  --card-radius: 6px;
  --nav-radius: 4px;
  --segmented-radius: 6px;
  --segmented-item-radius: 4px;
  --card-shadow: 0 4px 18px -4px rgba(0, 0, 0, 0.42);

  --background: #171513;
  --foreground: #eae3d8;
  --card: #211e1b;
  --card-foreground: #eae3d8;
  --popover: #26221e;
  --popover-foreground: #eae3d8;
  --muted: #26221e;
  --muted-foreground: #a59b8d;
  --border: #36302a;
  --input: #494139;
  --accent: #2d2823;
  --accent-foreground: #f4eee4;
  --primary: #df7a68;
  --primary-foreground: #1b1311;
  --secondary: #2c2722;
  --secondary-foreground: #eae3d8;
  --unread-indicator: #df7a68;
  --destructive: #f0897b;
  --ring: #df7a68;

  --titlebar-bg: #141210;
  --titlebar-foreground: #e3dcd0;
  --titlebar-border: 1px solid rgba(110, 98, 84, 0.28);
  --sidebar: #1b1815;
  --sidebar-foreground: #e3dcd0;
  --sidebar-muted-foreground: #9d9284;
  --sidebar-accent: rgba(223, 122, 104, 0.13);
  --sidebar-accent-foreground: #f7f1e7;
  --sidebar-border: rgba(110, 98, 84, 0.28);
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(234, 227, 216, 0.055);
  --theme-sidebar-selection: rgba(223, 122, 104, 0.13);
  --theme-sidebar-press: rgba(234, 227, 216, 0.11);

  --reader-background: #171513;
  --glass-highlight: #574e44;
  --scrollbar-thumb: rgba(165, 155, 141, 0.34);
}

.reading-workspace,
.article-pane,
.reader-pane,
.glass-sidebar {
  background-image: url("./images/xuan-leaves-dark.svg");
  background-repeat: repeat;
  background-size: 360px 360px;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
}
.glass-sidebar .nav-item.sidebar-search {
  background: rgba(33, 30, 27, 0.78);
  border: 1px solid var(--border);
}
.nav-selected-surface {
  background: rgba(223, 122, 104, 0.13);
  border-inline-start: 2px solid var(--primary);
}
.nav-item.is-current,
.nav-item[aria-current=page] {
  color: var(--primary);
  font-weight: 600;
}
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: rgba(223, 122, 104, 0.13);
  box-shadow: inset 2px 0 0 var(--primary);
}

.workspace-toolbar {
  background: rgba(23, 21, 19, 0.86);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(110, 98, 84, 0.28);
}
.articles-heading h1,
.chat-header h1 {
  font-family: var(--font-display);
}
.article-card {
  background: rgba(33, 30, 27, 0.94);
  border: 1px solid var(--border);
  box-shadow: var(--card-shadow);
}
.article-card:hover {
  border-color: rgba(223, 122, 104, 0.55);
}

.reader-content article {
  background: #1f1c19;
  padding: clamp(24px, 4vw, 44px) clamp(22px, 4.5vw, 52px);
  border: 1px solid var(--border);
  box-shadow: 0 6px 32px -8px rgba(0, 0, 0, 0.5);
  border-radius: 4px;
}
.reader-content article > h1 {
  font-family: var(--font-display);
}
.reader-prose {
  --article-link: #e58e7e;
  --article-code-bg: #292521;
}
.reader-prose > p:first-of-type::first-letter {
  float: left;
  font-family: var(--font-serif);
  font-size: 2.55em;
  line-height: 0.92;
  padding: 4px 10px 0 0;
  color: var(--foreground);
}
.reader-prose blockquote {
  border-inline-start: 2px solid var(--primary);
  background: #25211d;
  font-family: var(--font-serif);
}

[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: #282420;
  color: var(--primary);
  box-shadow: inset 0 -2px 0 var(--primary);
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 素笺（Sujian）

东方宣纸花笺手记风格：以离线宣纸纤维与极淡落叶花瓣水印铺底，阅读区居中浮起纯净信纸页，辅以朱砂细线与首段汉字首字下沉，温润留白。`,revision:`demo-sujian`},{id:`builtin:neumorphism`,name:`新拟态`,description:`柔和同色浮雕美学：控件从表面自然凸起，配备细腻双侧高光阴影与内凹按压反馈。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#e4e9f0`,sidebar:`#e4e9f0`,foreground:`#344054`,primary:`#2f66e6`,titlebar:`#e4e9f0`,card:`#e4e9f0`,border:`#d5dde8`,radius:`14px`,borderWidth:`0px`,shadow:`4px 4px 8px #c7d0dc, -4px -4px 8px #ffffff`,style:`glass`},dark:{background:`#262a33`,sidebar:`#262a33`,foreground:`#e3e8f2`,primary:`#6ea0ff`,titlebar:`#262a33`,card:`#262a33`,border:`#323845`,radius:`14px`,borderWidth:`0px`,shadow:`4px 4px 9px #1a1d24, -4px -4px 9px #323743`,style:`glass`}},codeTheme:{light:`stackoverflow-light`,dark:`nord`},lightCss:`/* 新拟态 Neumorphism · 浅色模式（全界面统一软浮雕凹凸语言） */
:root {
  --theme-radius-sm: 10px;
  --theme-radius-md: 12px;
  --theme-radius-lg: 16px;
  --theme-radius-xl: 20px;
  --radius: 16px;
  --card-radius: 18px;
  --nav-radius: 12px;
  --segmented-radius: 14px;
  --segmented-item-radius: 10px;

  --neu-surface: #e4e9f0;
  --neu-raised: 6px 6px 14px #c5cedb, -6px -6px 14px #ffffff;
  --neu-raised-sm: 3px 3px 6px #c5cedb, -3px -3px 6px #ffffff;
  --neu-raised-hover: 4px 4px 9px #bcc6d5, -4px -4px 9px #ffffff;
  --neu-pressed: inset 4px 4px 8px #c5cedb, inset -4px -4px 8px #ffffff;
  --neu-pressed-sm: inset 2px 2px 5px #c5cedb, inset -2px -2px 5px #ffffff;
  --neu-floating: 10px 10px 24px #bcc6d5, -8px -8px 20px #ffffff, inset 1px 1px 2px rgba(255, 255, 255, 0.85), inset -1px -1px 2px rgba(190, 200, 214, 0.45);
  --card-shadow: var(--neu-raised);

  --background: #e4e9f0;
  --foreground: #2e3a4d;
  --card: #e4e9f0;
  --card-foreground: #2e3a4d;
  --popover: #e4e9f0;
  --popover-foreground: #2e3a4d;
  --muted: #dce2eb;
  --muted-foreground: #4c5a70;
  --border: rgba(180, 192, 210, 0.42);
  --input: transparent;
  --accent: #e4e9f0;
  --accent-foreground: #2254cc;
  --primary: #2254cc;
  --primary-foreground: #ffffff;
  --secondary: #e4e9f0;
  --secondary-foreground: #2e3a4d;
  --unread-indicator: #2f66e6;
  --destructive: #c43642;
  --ring: #2f66e6;

  --titlebar-bg: #e4e9f0;
  --titlebar-foreground: #2e3a4d;
  --titlebar-border: 0;
  --sidebar: #e4e9f0;
  --sidebar-foreground: #2e3a4d;
  --sidebar-muted-foreground: #4c5a70;
  --sidebar-accent: #e4e9f0;
  --sidebar-accent-foreground: #2254cc;
  --sidebar-border: transparent;
  --sidebar-border-width: 0px;
  --theme-sidebar-hover: transparent;
  --theme-sidebar-selection: #e4e9f0;
  --theme-sidebar-press: #e4e9f0;

  --reader-background: #e4e9f0;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #b7c2d2;
}

/* 顶栏与窗口控制 */
.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  box-shadow: 0 4px 10px -6px #c5cedb;
}
.application-menu [data-slot=menubar-trigger]:hover,
.application-menu [data-slot=menubar-trigger][data-state=open] {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-pressed-sm);
  color: var(--primary);
}
.window-controls button:hover {
  background: var(--neu-surface);
  box-shadow: var(--neu-raised-sm);
}
.window-controls button:active {
  box-shadow: var(--neu-pressed-sm);
}

/* 侧栏：三页（文章 / AI / 设置）统一的软浮雕交互——静止平贴、悬停微凸、选中与按压内凹 */
.glass-sidebar {
  background: var(--sidebar);
  box-shadow: 4px 0 12px -4px #c5cedb;
}
.glass-sidebar .nav-item.sidebar-search {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-pressed-sm) !important;
}
.sidebar-search kbd,
kbd {
  background: var(--neu-surface);
  color: #4c5a70;
  border: 0;
  box-shadow: var(--neu-raised-sm);
}

/* 清除侧栏按钮继承的 secondary 凸起与默认扁平 hover 底色 */
.glass-sidebar .nav-item,
.settings-workspace-nav button,
.settings-nav button,
.chat-sidebar-row > button {
  background: transparent;
  border: 0;
  box-shadow: none;
  transition: box-shadow 160ms ease, color 160ms ease;
}

/* 悬停态：同色微凸起，彻底告别扁平色块 */
.glass-sidebar .nav-item:not(.sidebar-search):not(.is-current):not([aria-current=page]):not(.nav-tree-row .nav-item):not(.chat-sidebar-row .nav-item):hover,
.nav-tree-row:not(:has(.nav-item[aria-current=page])):hover,
.chat-sidebar-row:not(:has(> button[aria-current=page])):hover:where(:has(> button:not(:disabled))),
.settings-workspace-nav button:not([aria-current=page]):hover,
.settings-nav button:not([aria-pressed=true]):hover {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-raised-sm) !important;
  border-radius: var(--nav-radius);
}
.nav-tree-row:hover > button,
.chat-sidebar-row:hover > button {
  background: transparent !important;
  box-shadow: none !important;
}

/* 统一选中态：文章作用域、分类、具体订阅源、设置分区、AI 会话全部柔和内凹 */
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.feed-nav .nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-pressed) !important;
  border-radius: var(--nav-radius);
}
.nav-item.is-current,
.nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) > button,
.nav-tree-row:has(.nav-item[aria-current=page]) > button {
  color: var(--primary) !important;
  font-weight: 500;
}
.nav-item.is-current :is(svg, .animated-glyph, .nav-count),
.nav-item[aria-current=page] :is(svg, .animated-glyph, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph),
.settings-nav button[aria-pressed=true] :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button[aria-current=page]) :is(svg, .animated-glyph),
.nav-tree-row:has(.nav-item[aria-current=page]) :is(svg, .animated-glyph, .nav-count) {
  color: var(--primary) !important;
}
.nav-item:active:not(.sidebar-search),
.settings-workspace-nav button:active,
.settings-nav button:active,
.nav-tree-row:has(> button:active),
.chat-sidebar-row:has(> button:active) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-pressed-sm) !important;
  border-radius: var(--nav-radius);
}

/* 侧栏底部设置按钮、折叠按钮与分组新增按钮：自然凸起 */
.workspace-footer > button,
.sidebar-toggle button,
.nav-section-heading button {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-raised-sm) !important;
  transition: box-shadow 150ms ease, color 150ms ease;
}
.workspace-footer > button:hover:not(:disabled),
.sidebar-toggle button:hover:not(:disabled),
.nav-section-heading button:hover:not(:disabled) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-raised-hover) !important;
  color: var(--primary) !important;
}
.workspace-footer > button:active:not(:disabled),
.sidebar-toggle button:active:not(:disabled),
.nav-section-heading button:active:not(:disabled) {
  box-shadow: var(--neu-pressed-sm) !important;
}

/* 工作区顶栏、工具按钮与视图切换槽：预留阴影缓冲区避免 overflow 裁切矩形边 */
.workspace-toolbar,
.reader-toolbar,
.chat-header,
.inline-chat-header {
  background: var(--neu-surface);
  overflow: visible;
}
.workspace-toolbar .toolbar-actions,
.reader-toolbar .reader-pinned-actions {
  gap: 8px;
  padding: 8px;
  margin: -8px;
}
.reader-toolbar .reader-toolbar-actions {
  gap: 8px;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]),
.toolbar-actions button:not([data-slot=tabs-trigger]),
.reader-toolbar button:not([data-slot=tabs-trigger]),
.chat-header button:not([data-slot=tabs-trigger]),
.view-toolbar button:not([data-slot=tabs-trigger]) {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-raised-sm) !important;
  transition: box-shadow 150ms ease, color 150ms ease;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.view-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-raised-hover) !important;
  color: var(--primary) !important;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):active:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):active:not(:disabled),
.workspace-toolbar button[data-active=true],
.workspace-toolbar button[aria-pressed=true],
.workspace-toolbar button[aria-expanded=true] {
  box-shadow: var(--neu-pressed-sm) !important;
  color: var(--primary) !important;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: var(--neu-surface);
  border: 0 !important;
  box-shadow: var(--neu-pressed-sm);
  border-radius: var(--segmented-radius);
  padding: 3px;
  gap: 3px;
}
[data-slot=tabs-trigger] {
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  border-radius: var(--segmented-item-radius);
}
[data-slot=tabs-trigger]:hover:not([data-state=on]) {
  background: transparent !important;
  color: var(--primary) !important;
}
[data-slot=tabs-trigger][data-state=active] {
  background: var(--neu-surface) !important;
  color: var(--primary) !important;
  box-shadow: var(--neu-raised-sm) !important;
}

/* 文章瀑布流卡片、列表行、快捷条与空态 */
.article-card {
  background: var(--neu-surface);
  border: 1px solid rgba(255, 255, 255, 0.45);
  box-shadow: var(--neu-raised);
  transition: transform 180ms ease, box-shadow 180ms ease;
}
.article-card:hover {
  transform: translateY(-2px);
  border-color: rgba(255, 255, 255, 0.72);
  box-shadow: 9px 9px 18px #c1cbd8, -9px -9px 18px #ffffff;
}
.article-row {
  margin: 6px 12px;
  border-radius: 14px;
  border-bottom: 0;
  background: var(--neu-surface);
  box-shadow: var(--neu-raised-sm);
  transition: box-shadow 160ms ease;
}
.article-row:hover:not(.is-selected) {
  background: var(--neu-surface);
  box-shadow: var(--neu-raised);
}
.article-row.is-selected {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed);
}
.article-row.is-selected::before {
  display: none;
}
.article-quick-actions {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-raised-sm);
}
.library-empty [data-slot=empty-icon],
.library-empty [data-slot=empty-media],
.reader-empty [data-slot=empty-icon] {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-raised);
}

/* 阅读器：内凹引用块与代码块 */
.reader-prose {
  --article-link: #2254cc;
  --article-code-bg: #dce2ec;
}
.reader-prose blockquote {
  border-inline-start: 3px solid #2f66e6;
  border-radius: 14px;
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed);
}
.reader-prose pre,
.reader-code-block {
  border: 0;
  border-radius: 14px;
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed);
}
.reader-prose :not(pre) > code,
.chat-message :not(pre) > code {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed-sm);
  border: 0;
}

/* AI 聊天工作区：柔和凸起底座 + 内凹输入槽 + 凸起工具按钮与气泡 */
.chat-workspace {
  background: var(--neu-surface);
}
.chat-composer-form {
  background: var(--neu-surface) !important;
  border: 1px solid rgba(255, 255, 255, 0.45) !important;
  border-radius: 20px !important;
  box-shadow: var(--neu-raised) !important;
  padding: 10px !important;
}
.chat-input[data-slot=textarea] {
  background: var(--neu-surface) !important;
  border: 0 !important;
  border-radius: 14px !important;
  box-shadow: var(--neu-pressed) !important;
  padding: 10px 12px !important;
  margin-bottom: 8px;
}
.chat-composer-toolbar button,
.chat-composer-actions button {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-raised-sm) !important;
  transition: box-shadow 150ms ease, color 150ms ease;
}
.chat-composer-toolbar button:hover:not(:disabled),
.chat-composer-actions button:hover:not(:disabled):not([type=submit]):not([data-variant=default]) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-raised-hover) !important;
  color: var(--primary) !important;
}
.chat-composer-toolbar button:active:not(:disabled),
.chat-composer-actions button:active:not(:disabled) {
  box-shadow: var(--neu-pressed-sm) !important;
}
.chat-composer-actions button[type=submit],
.chat-composer-actions button[data-variant=default] {
  background: var(--primary) !important;
  color: var(--primary-foreground) !important;
  box-shadow: 4px 4px 10px rgba(34, 84, 204, 0.35), -3px -3px 8px #ffffff !important;
}
.chat-chip {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-raised-sm);
}
.chat-slash-menu {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-floating);
}
.chat-user-stack > p {
  background: var(--neu-surface);
  color: var(--foreground);
  border: 1px solid rgba(255, 255, 255, 0.45);
  box-shadow: var(--neu-raised-sm);
}
.chat-workspace-panel {
  background: var(--neu-surface);
  border-inline-start: 0;
  box-shadow: -4px 0 12px -4px #c5cedb;
}
.chat-workspace-panel-header {
  border-bottom: 0;
}
.chat-workspace-panel-body {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed);
  border-radius: 14px;
  margin: 0 10px 10px;
  padding: 6px;
}

/* 设置页卡片面板：自然凸起 */
[data-slot=setting-card] {
  background: var(--neu-surface) !important;
  border: 1px solid rgba(255, 255, 255, 0.48) !important;
  box-shadow: var(--neu-raised) !important;
  border-radius: 16px;
}

/* 全套 shadcn/ui 控件 */
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not(.settings-nav button):not(.chat-sidebar-row > button):not([data-slot=tabs-trigger]) {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-raised-sm);
  transition: box-shadow 150ms ease, color 150ms ease;
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not(.settings-nav button):not(.chat-sidebar-row > button):not([data-slot=tabs-trigger]):hover:not(:disabled) {
  background: var(--neu-surface);
  box-shadow: var(--neu-raised-hover);
  color: var(--primary);
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not(.settings-nav button):not(.chat-sidebar-row > button):not([data-slot=tabs-trigger]):active:not(:disabled) {
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=button][data-variant=default]:not(.nav-item) {
  box-shadow: 4px 4px 10px rgba(34, 84, 204, 0.34), -3px -3px 8px #ffffff;
}
[data-slot=button][data-variant=destructive]:not(.nav-item) {
  box-shadow: 4px 4px 10px rgba(196, 54, 66, 0.32), -3px -3px 8px #ffffff;
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-pressed);
}
[data-slot=checkbox] {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=checkbox][data-state=checked],
[data-slot=checkbox][data-state=indeterminate] {
  background: var(--primary) !important;
  color: var(--primary-foreground) !important;
  box-shadow: 2px 2px 5px rgba(34, 84, 204, 0.35), -2px -2px 5px #ffffff;
}
[data-slot=switch] {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=switch][data-state=checked] {
  background: #3b74f6;
}
[data-slot=switch-thumb] {
  background: #f0f4fa;
  box-shadow: 2px 2px 5px rgba(154, 168, 190, 0.7), -2px -2px 5px #ffffff;
}
[data-slot=slider-track] {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=slider-thumb] {
  background: #eef2f8;
  border: 0;
  box-shadow: var(--neu-raised-sm);
}
[data-slot=progress] {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed-sm);
  padding: 4px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: var(--neu-surface) !important;
  color: var(--primary) !important;
  box-shadow: var(--neu-raised-sm) !important;
}

/* 弹窗、下拉菜单、二级菜单与搜索选择框：立体浮雕面板 + 内凹悬停项 */
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=dropdown-menu-sub-content],
[data-slot=context-menu-content],
[data-slot=context-menu-sub-content],
[data-slot=menubar-content],
[data-slot=menubar-sub-content],
[data-slot=select-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-floating) !important;
}
[data-slot=dropdown-menu-content],
[data-slot=dropdown-menu-sub-content],
[data-slot=context-menu-content],
[data-slot=context-menu-sub-content],
[data-slot=menubar-content],
[data-slot=menubar-sub-content] {
  padding: 6px !important;
}
[data-slot=popover-content] [data-slot=command] {
  background: transparent !important;
  box-shadow: none !important;
}
[data-slot=command-input-wrapper] {
  border-bottom: 0 !important;
  margin-bottom: 4px;
}
[data-slot=command-input-wrapper] > div {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-pressed-sm) !important;
  border-radius: var(--theme-radius-sm);
}
[data-slot=dropdown-menu-item],
[data-slot=dropdown-menu-sub-trigger],
[data-slot=dropdown-menu-checkbox-item],
[data-slot=dropdown-menu-radio-item],
[data-slot=context-menu-item],
[data-slot=context-menu-sub-trigger],
[data-slot=context-menu-checkbox-item],
[data-slot=context-menu-radio-item],
[data-slot=menubar-item],
[data-slot=menubar-sub-trigger],
[data-slot=menubar-checkbox-item],
[data-slot=menubar-radio-item],
[data-slot=command-item] {
  border-radius: var(--theme-radius-sm);
  transition: box-shadow 140ms ease, color 140ms ease;
}
[data-slot=dropdown-menu-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=dropdown-menu-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-radio-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=context-menu-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-radio-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=menubar-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-radio-item]:is(:hover, [data-highlighted]),
[data-slot=command-item]:is(:hover, [data-selected=true], [aria-selected=true]) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-pressed-sm) !important;
  color: var(--primary) !important;
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 新拟态 Neumorphism · 深色模式（全界面统一深色软浮雕凹凸语言） */
:root {
  --theme-radius-sm: 10px;
  --theme-radius-md: 12px;
  --theme-radius-lg: 16px;
  --theme-radius-xl: 20px;
  --radius: 16px;
  --card-radius: 18px;
  --nav-radius: 12px;
  --segmented-radius: 14px;
  --segmented-item-radius: 10px;

  --neu-surface: #262a33;
  --neu-raised: 6px 6px 14px #181b22, -6px -6px 14px #343a47;
  --neu-raised-sm: 3px 3px 6px #181b22, -3px -3px 6px #343a47;
  --neu-raised-hover: 4px 4px 9px #14171d, -4px -4px 9px #383f4d;
  --neu-pressed: inset 4px 4px 8px #181b22, inset -4px -4px 8px #343a47;
  --neu-pressed-sm: inset 2px 2px 5px #181b22, inset -2px -2px 5px #343a47;
  --neu-floating: 10px 10px 24px #14171d, -8px -8px 20px #363c4a, inset 1px 1px 2px rgba(255, 255, 255, 0.08), inset -1px -1px 2px rgba(0, 0, 0, 0.35);
  --card-shadow: var(--neu-raised);

  --background: #262a33;
  --foreground: #e3e8f2;
  --card: #262a33;
  --card-foreground: #e3e8f2;
  --popover: #262a33;
  --popover-foreground: #e3e8f2;
  --muted: #21252d;
  --muted-foreground: #96a1b5;
  --border: rgba(255, 255, 255, 0.06);
  --input: transparent;
  --accent: #262a33;
  --accent-foreground: #6ea0ff;
  --primary: #6ea0ff;
  --primary-foreground: #111b2e;
  --secondary: #262a33;
  --secondary-foreground: #e3e8f2;
  --unread-indicator: #6ea0ff;
  --destructive: #f27c84;
  --ring: #6ea0ff;

  --titlebar-bg: #262a33;
  --titlebar-foreground: #dde3ee;
  --titlebar-border: 0;
  --sidebar: #262a33;
  --sidebar-foreground: #dde3ee;
  --sidebar-muted-foreground: #909cb0;
  --sidebar-accent: #262a33;
  --sidebar-accent-foreground: #6ea0ff;
  --sidebar-border: transparent;
  --sidebar-border-width: 0px;
  --theme-sidebar-hover: transparent;
  --theme-sidebar-selection: #262a33;
  --theme-sidebar-press: #262a33;

  --reader-background: #262a33;
  --glass-highlight: #3a404f;
  --scrollbar-thumb: #454d5e;
}

/* 顶栏与窗口控制 */
.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  box-shadow: 0 4px 12px -4px #181b22;
}
.application-menu [data-slot=menubar-trigger]:hover,
.application-menu [data-slot=menubar-trigger][data-state=open] {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-pressed-sm);
  color: var(--primary);
}
.window-controls button:hover {
  background: var(--neu-surface);
  box-shadow: var(--neu-raised-sm);
}
.window-controls button:active {
  box-shadow: var(--neu-pressed-sm);
}

/* 侧栏：静止平贴、悬停微凸、选中与按压内凹 */
.glass-sidebar {
  background: var(--sidebar);
  box-shadow: 4px 0 14px -4px #181b22;
}
.glass-sidebar .nav-item.sidebar-search {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-pressed-sm) !important;
}
.sidebar-search kbd,
kbd {
  background: var(--neu-surface);
  color: #96a1b5;
  border: 0;
  box-shadow: var(--neu-raised-sm);
}

.glass-sidebar .nav-item,
.settings-workspace-nav button,
.settings-nav button,
.chat-sidebar-row > button {
  background: transparent;
  border: 0;
  box-shadow: none;
  transition: box-shadow 160ms ease, color 160ms ease;
}

.glass-sidebar .nav-item:not(.sidebar-search):not(.is-current):not([aria-current=page]):not(.nav-tree-row .nav-item):not(.chat-sidebar-row .nav-item):hover,
.nav-tree-row:not(:has(.nav-item[aria-current=page])):hover,
.chat-sidebar-row:not(:has(> button[aria-current=page])):hover:where(:has(> button:not(:disabled))),
.settings-workspace-nav button:not([aria-current=page]):hover,
.settings-nav button:not([aria-pressed=true]):hover {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-raised-sm) !important;
  border-radius: var(--nav-radius);
}
.nav-tree-row:hover > button,
.chat-sidebar-row:hover > button {
  background: transparent !important;
  box-shadow: none !important;
}

.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.feed-nav .nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-pressed) !important;
  border-radius: var(--nav-radius);
}
.nav-item.is-current,
.nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) > button,
.nav-tree-row:has(.nav-item[aria-current=page]) > button {
  color: var(--primary) !important;
  font-weight: 500;
}
.nav-item.is-current :is(svg, .animated-glyph, .nav-count),
.nav-item[aria-current=page] :is(svg, .animated-glyph, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph),
.settings-nav button[aria-pressed=true] :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button[aria-current=page]) :is(svg, .animated-glyph),
.nav-tree-row:has(.nav-item[aria-current=page]) :is(svg, .animated-glyph, .nav-count) {
  color: var(--primary) !important;
}
.nav-item:active:not(.sidebar-search),
.settings-workspace-nav button:active,
.settings-nav button:active,
.nav-tree-row:has(> button:active),
.chat-sidebar-row:has(> button:active) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-pressed-sm) !important;
  border-radius: var(--nav-radius);
}

/* 侧栏底部设置按钮、折叠按钮与分组新增按钮 */
.workspace-footer > button,
.sidebar-toggle button,
.nav-section-heading button {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-raised-sm) !important;
  transition: box-shadow 150ms ease, color 150ms ease;
}
.workspace-footer > button:hover:not(:disabled),
.sidebar-toggle button:hover:not(:disabled),
.nav-section-heading button:hover:not(:disabled) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-raised-hover) !important;
  color: var(--primary) !important;
}
.workspace-footer > button:active:not(:disabled),
.sidebar-toggle button:active:not(:disabled),
.nav-section-heading button:active:not(:disabled) {
  box-shadow: var(--neu-pressed-sm) !important;
}

/* 工作区顶栏、工具按钮与视图切换槽 */
.workspace-toolbar,
.reader-toolbar,
.chat-header,
.inline-chat-header {
  background: var(--neu-surface);
  overflow: visible;
}
.workspace-toolbar .toolbar-actions,
.reader-toolbar .reader-pinned-actions {
  gap: 8px;
  padding: 8px;
  margin: -8px;
}
.reader-toolbar .reader-toolbar-actions {
  gap: 8px;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]),
.toolbar-actions button:not([data-slot=tabs-trigger]),
.reader-toolbar button:not([data-slot=tabs-trigger]),
.chat-header button:not([data-slot=tabs-trigger]),
.view-toolbar button:not([data-slot=tabs-trigger]) {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-raised-sm) !important;
  transition: box-shadow 150ms ease, color 150ms ease;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.view-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-raised-hover) !important;
  color: var(--primary) !important;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):active:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):active:not(:disabled),
.workspace-toolbar button[data-active=true],
.workspace-toolbar button[aria-pressed=true],
.workspace-toolbar button[aria-expanded=true] {
  box-shadow: var(--neu-pressed-sm) !important;
  color: var(--primary) !important;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: var(--neu-surface);
  border: 0 !important;
  box-shadow: var(--neu-pressed-sm);
  border-radius: var(--segmented-radius);
  padding: 3px;
  gap: 3px;
}
[data-slot=tabs-trigger] {
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  border-radius: var(--segmented-item-radius);
}
[data-slot=tabs-trigger]:hover:not([data-state=on]) {
  background: transparent !important;
  color: var(--primary) !important;
}
[data-slot=tabs-trigger][data-state=active] {
  background: var(--neu-surface) !important;
  color: var(--primary) !important;
  box-shadow: var(--neu-raised-sm) !important;
}

/* 文章卡片、列表行、快捷条与空态 */
.article-card {
  background: var(--neu-surface);
  border: 1px solid rgba(255, 255, 255, 0.04);
  box-shadow: var(--neu-raised);
  transition: transform 180ms ease, box-shadow 180ms ease;
}
.article-card:hover {
  transform: translateY(-2px);
  border-color: rgba(110, 160, 255, 0.35);
}
.article-row {
  margin: 6px 12px;
  border-radius: 14px;
  border-bottom: 0;
  background: var(--neu-surface);
  box-shadow: var(--neu-raised-sm);
  transition: box-shadow 160ms ease;
}
.article-row:hover:not(.is-selected) {
  background: var(--neu-surface);
  box-shadow: var(--neu-raised);
}
.article-row.is-selected {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed);
}
.article-row.is-selected::before {
  display: none;
}
.article-quick-actions {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-raised-sm);
}
.library-empty [data-slot=empty-icon],
.library-empty [data-slot=empty-media],
.reader-empty [data-slot=empty-icon] {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-raised);
}

/* 阅读器 */
.reader-prose {
  --article-link: #7cb0ff;
  --article-code-bg: #20242c;
}
.reader-prose blockquote,
.reader-prose pre,
.reader-code-block {
  border: 0;
  border-radius: 14px;
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed);
}
.reader-prose :not(pre) > code,
.chat-message :not(pre) > code {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed-sm);
  border: 0;
}

/* AI 聊天工作区 */
.chat-workspace {
  background: var(--neu-surface);
}
.chat-composer-form {
  background: var(--neu-surface) !important;
  border: 1px solid rgba(255, 255, 255, 0.05) !important;
  border-radius: 20px !important;
  box-shadow: var(--neu-raised) !important;
  padding: 10px !important;
}
.chat-input[data-slot=textarea] {
  background: var(--neu-surface) !important;
  border: 0 !important;
  border-radius: 14px !important;
  box-shadow: var(--neu-pressed) !important;
  padding: 10px 12px !important;
  margin-bottom: 8px;
}
.chat-composer-toolbar button,
.chat-composer-actions button {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-raised-sm) !important;
  transition: box-shadow 150ms ease, color 150ms ease;
}
.chat-composer-toolbar button:hover:not(:disabled),
.chat-composer-actions button:hover:not(:disabled):not([type=submit]):not([data-variant=default]) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-raised-hover) !important;
  color: var(--primary) !important;
}
.chat-composer-toolbar button:active:not(:disabled),
.chat-composer-actions button:active:not(:disabled) {
  box-shadow: var(--neu-pressed-sm) !important;
}
.chat-composer-actions button[type=submit],
.chat-composer-actions button[data-variant=default] {
  background: var(--primary) !important;
  color: var(--primary-foreground) !important;
  box-shadow: 4px 4px 10px rgba(0, 0, 0, 0.4), -3px -3px 8px #343a47 !important;
}
.chat-chip {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-raised-sm);
}
.chat-slash-menu {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-floating);
}
.chat-user-stack > p {
  background: var(--neu-surface);
  color: var(--foreground);
  border: 1px solid rgba(255, 255, 255, 0.05);
  box-shadow: var(--neu-raised-sm);
}
.chat-workspace-panel {
  background: var(--neu-surface);
  border-inline-start: 0;
  box-shadow: -4px 0 14px -4px #181b22;
}
.chat-workspace-panel-header {
  border-bottom: 0;
}
.chat-workspace-panel-body {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed);
  border-radius: 14px;
  margin: 0 10px 10px;
  padding: 6px;
}

/* 设置页卡片面板 */
[data-slot=setting-card] {
  background: var(--neu-surface) !important;
  border: 1px solid rgba(255, 255, 255, 0.05) !important;
  box-shadow: var(--neu-raised) !important;
  border-radius: 16px;
}

/* 全套 shadcn/ui 控件 */
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not(.settings-nav button):not(.chat-sidebar-row > button):not([data-slot=tabs-trigger]) {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-raised-sm);
  transition: box-shadow 150ms ease, color 150ms ease;
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not(.settings-nav button):not(.chat-sidebar-row > button):not([data-slot=tabs-trigger]):hover:not(:disabled) {
  background: var(--neu-surface);
  box-shadow: var(--neu-raised-hover);
  color: var(--primary);
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not(.settings-nav button):not(.chat-sidebar-row > button):not([data-slot=tabs-trigger]):active:not(:disabled) {
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=button][data-variant=default]:not(.nav-item) {
  box-shadow: 4px 4px 10px rgba(0, 0, 0, 0.38), -3px -3px 8px #343a47;
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-pressed);
}
[data-slot=checkbox] {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=checkbox][data-state=checked],
[data-slot=checkbox][data-state=indeterminate] {
  background: var(--primary) !important;
  color: var(--primary-foreground) !important;
  box-shadow: 2px 2px 5px rgba(0, 0, 0, 0.4), -2px -2px 5px #343a47;
}
[data-slot=switch] {
  background: var(--neu-surface);
  border: 0;
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=switch][data-state=checked] {
  background: #6ea0ff;
}
[data-slot=switch-thumb] {
  background: #353b48;
  box-shadow: var(--neu-raised-sm);
}
[data-slot=slider-track] {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=slider-thumb] {
  background: #353b48;
  border: 0;
  box-shadow: var(--neu-raised-sm);
}
[data-slot=progress] {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed-sm);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: var(--neu-surface);
  box-shadow: var(--neu-pressed-sm);
  padding: 4px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: var(--neu-surface) !important;
  color: var(--primary) !important;
  box-shadow: var(--neu-raised-sm) !important;
}

/* 弹窗、下拉菜单、二级菜单与搜索选择框：深色立体浮雕面板 + 内凹悬停项 */
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=dropdown-menu-sub-content],
[data-slot=context-menu-content],
[data-slot=context-menu-sub-content],
[data-slot=menubar-content],
[data-slot=menubar-sub-content],
[data-slot=select-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-floating) !important;
}
[data-slot=dropdown-menu-content],
[data-slot=dropdown-menu-sub-content],
[data-slot=context-menu-content],
[data-slot=context-menu-sub-content],
[data-slot=menubar-content],
[data-slot=menubar-sub-content] {
  padding: 6px !important;
}
[data-slot=popover-content] [data-slot=command] {
  background: transparent !important;
  box-shadow: none !important;
}
[data-slot=command-input-wrapper] {
  border-bottom: 0 !important;
  margin-bottom: 4px;
}
[data-slot=command-input-wrapper] > div {
  background: var(--neu-surface) !important;
  border: 0 !important;
  box-shadow: var(--neu-pressed-sm) !important;
  border-radius: var(--theme-radius-sm);
}
[data-slot=dropdown-menu-item],
[data-slot=dropdown-menu-sub-trigger],
[data-slot=dropdown-menu-checkbox-item],
[data-slot=dropdown-menu-radio-item],
[data-slot=context-menu-item],
[data-slot=context-menu-sub-trigger],
[data-slot=context-menu-checkbox-item],
[data-slot=context-menu-radio-item],
[data-slot=menubar-item],
[data-slot=menubar-sub-trigger],
[data-slot=menubar-checkbox-item],
[data-slot=menubar-radio-item],
[data-slot=command-item] {
  border-radius: var(--theme-radius-sm);
  transition: box-shadow 140ms ease, color 140ms ease;
}
[data-slot=dropdown-menu-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=dropdown-menu-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-radio-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=context-menu-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-radio-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=menubar-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-radio-item]:is(:hover, [data-highlighted]),
[data-slot=command-item]:is(:hover, [data-selected=true], [aria-selected=true]) {
  background: var(--neu-surface) !important;
  box-shadow: var(--neu-pressed-sm) !important;
  color: var(--primary) !important;
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 新拟态（Neumorphism）

低饱和同色浮雕美学：去除硬边框，让卡片、按钮、滑块、开关与导航项如同一体成型的雕塑表面，凸起柔和、按压内凹。`,revision:`demo-neumorphism`},{id:`builtin:claymorphism`,name:`粘土拟态`,description:`蓬松 3D 粘土小玩具质感：大圆角糖果色块、饱满内外双层阴影与可按压立体手感。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f5f2ff`,sidebar:`#efeaff`,foreground:`#2b2442`,primary:`#d94f3d`,titlebar:`#e9e2ff`,card:`#ffffff`,border:`#dcd3f5`,radius:`18px`,borderWidth:`0px`,shadow:`0 8px 16px rgba(136, 112, 204, 0.18), inset 0 -4px 8px rgba(164, 144, 224, 0.25), inset 0 4px 6px rgba(255, 255, 255, 0.85)`,style:`glass`},dark:{background:`#1f1b2e`,sidebar:`#252038`,foreground:`#f4f0ff`,primary:`#ff8b78`,titlebar:`#1a1628`,card:`#2c2642`,border:`#423a63`,radius:`18px`,borderWidth:`0px`,shadow:`0 10px 20px rgba(8, 6, 18, 0.5), inset 0 -4px 8px rgba(10, 8, 22, 0.5), inset 0 4px 6px rgba(255, 255, 255, 0.12)`,style:`glass`}},codeTheme:{light:`rose-pine-dawn`,dark:`rose-pine`},lightCss:`/* 粘土拟态 Claymorphism · 浅色模式 */
:root {
  --theme-radius-sm: 12px;
  --theme-radius-md: 16px;
  --theme-radius-lg: 20px;
  --theme-radius-xl: 26px;
  --radius: 20px;
  --card-radius: 24px;
  --nav-radius: 999px;
  --segmented-radius: 999px;
  --segmented-item-radius: 999px;
  --clay-card: 0 12px 24px -6px rgba(128, 108, 198, 0.22), inset 0 -6px 10px rgba(165, 146, 224, 0.2), inset 0 6px 8px rgba(255, 255, 255, 0.92);
  --clay-pill: 0 6px 14px -4px rgba(112, 92, 180, 0.22), inset 0 -4px 6px rgba(0, 0, 0, 0.08), inset 0 4px 6px rgba(255, 255, 255, 0.72);
  --card-shadow: var(--clay-card);

  --background: #f5f2ff;
  --foreground: #2b2442;
  --card: #ffffff;
  --card-foreground: #2b2442;
  --popover: #faf8ff;
  --popover-foreground: #2b2442;
  --muted: #ebe4ff;
  --muted-foreground: #665c87;
  --border: rgba(182, 168, 228, 0.4);
  --input: rgba(182, 168, 228, 0.55);
  --accent: #ffe9a8;
  --accent-foreground: #3a2d10;
  --primary: #c74130;
  --primary-foreground: #ffffff;
  --secondary: #b9f0d8;
  --secondary-foreground: #143d2d;
  --unread-indicator: #ff6f5c;
  --destructive: #d93f56;
  --ring: #a188ff;

  --titlebar-bg: #ebe4ff;
  --titlebar-foreground: #2f274a;
  --titlebar-border: 0;
  --sidebar: #efeaff;
  --sidebar-foreground: #2f274a;
  --sidebar-muted-foreground: #6d638f;
  --sidebar-accent: #ffe48f;
  --sidebar-accent-foreground: #382a0b;
  --sidebar-border: transparent;
  --sidebar-border-width: 0px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.65);
  --theme-sidebar-selection: #ffe48f;
  --theme-sidebar-press: #ffd96b;

  --reader-background: #faf8ff;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #bfb0f2;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  box-shadow: inset 0 -3px 6px rgba(140, 120, 210, 0.12);
}
.glass-sidebar .nav-item.sidebar-search {
  border-radius: 999px;
  background: #ffe1cc;
  border: 0;
  box-shadow: var(--clay-pill);
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: linear-gradient(180deg, #ffecad 0%, #ffe07d 100%);
  box-shadow: var(--clay-pill);
}
.nav-count {
  padding: 1px 7px;
  border-radius: 999px;
  background: #b9f0d8;
  color: #164432;
  box-shadow: inset 0 -2px 3px rgba(0, 0, 0, 0.08), inset 0 2px 3px rgba(255, 255, 255, 0.7);
}
.article-card {
  border-radius: 24px;
  border: 0;
  background: linear-gradient(180deg, #ffffff 0%, #f8f5ff 100%);
  box-shadow: var(--clay-card);
  transition: transform 200ms cubic-bezier(.22, 1, .36, 1), box-shadow 200ms ease;
}
.article-card:hover {
  transform: translateY(-3px) scale(1.01);
  box-shadow: 0 18px 32px -6px rgba(128, 108, 198, 0.28), inset 0 -6px 10px rgba(165, 146, 224, 0.24), inset 0 6px 8px #ffffff;
}
.reader-prose {
  --article-link: #c94736;
  --article-code-bg: #efe9ff;
}
.reader-prose blockquote {
  border-radius: 20px;
  border: 0;
  background: linear-gradient(180deg, #d7c7ff 0%, #c6b0ff 100%);
  color: #2b2147;
  box-shadow: var(--clay-pill);
}
[data-slot=button] {
  border-radius: 999px;
  border: 0;
  font-weight: 600;
}
[data-slot=button][data-variant=default] {
  background: linear-gradient(180deg, var(--primary), color-mix(in srgb, var(--primary) 86%, black));
  box-shadow: 0 8px 16px -4px rgba(217, 79, 61, 0.4), inset 0 -4px 6px rgba(130, 30, 18, 0.25), inset 0 4px 6px rgba(255, 255, 255, 0.45);
}
[data-slot=button][data-variant=secondary] {
  background: linear-gradient(180deg, #c2f5df 0%, #9ce8c7 100%);
  box-shadow: var(--clay-pill);
}
[data-slot=button][data-variant=outline] {
  background: linear-gradient(180deg, #ffffff 0%, #f2ecff 100%);
  box-shadow: var(--clay-pill);
}
[data-slot=input],
[data-slot=select-trigger] {
  border-radius: 999px;
  border: 0;
  background: #ffffff;
  box-shadow: 0 4px 12px -4px rgba(128, 108, 198, 0.16), inset 0 -3px 6px rgba(165, 146, 224, 0.18), inset 0 3px 5px #ffffff;
}
[data-slot=textarea] {
  border-radius: 20px;
  border: 0;
  background: #ffffff;
  box-shadow: 0 4px 12px -4px rgba(128, 108, 198, 0.16), inset 0 -3px 6px rgba(165, 146, 224, 0.18);
}
[data-slot=switch] {
  background: #b8dcff;
  border: 0;
  box-shadow: inset 0 -3px 5px rgba(56, 118, 186, 0.25), inset 0 3px 5px rgba(255, 255, 255, 0.7);
}
[data-slot=switch][data-state=checked] {
  background: #7ec8ff;
}
[data-slot=switch-thumb] {
  background: #ffffff;
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.16), inset 0 -2px 4px rgba(140, 160, 190, 0.3);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: #ffffff;
  border: 0;
  box-shadow: var(--clay-pill);
  padding: 4px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: linear-gradient(180deg, #b8dcff 0%, #93c7ff 100%);
  color: #163254;
  box-shadow: inset 0 -3px 5px rgba(40, 96, 168, 0.2), inset 0 3px 4px rgba(255, 255, 255, 0.65);
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content] {
  border-radius: 26px;
  border: 0;
  background: linear-gradient(180deg, #ffffff 0%, #f5f0ff 100%);
  box-shadow: 0 22px 44px -10px rgba(112, 92, 180, 0.32), inset 0 -8px 14px rgba(165, 146, 224, 0.22), inset 0 8px 10px #ffffff;
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 粘土拟态 Claymorphism · 深色模式（蓝莓软陶） */
:root {
  --theme-radius-sm: 12px;
  --theme-radius-md: 16px;
  --theme-radius-lg: 20px;
  --theme-radius-xl: 26px;
  --radius: 20px;
  --card-radius: 24px;
  --nav-radius: 999px;
  --segmented-radius: 999px;
  --segmented-item-radius: 999px;
  --clay-card: 0 12px 26px -6px rgba(8, 6, 18, 0.58), inset 0 -6px 10px rgba(8, 6, 18, 0.45), inset 0 5px 8px rgba(255, 255, 255, 0.12);
  --clay-pill: 0 6px 14px -4px rgba(8, 6, 18, 0.5), inset 0 -4px 6px rgba(0, 0, 0, 0.35), inset 0 4px 6px rgba(255, 255, 255, 0.15);
  --card-shadow: var(--clay-card);

  --background: #1f1b2e;
  --foreground: #f4f0ff;
  --card: #2c2642;
  --card-foreground: #f4f0ff;
  --popover: #312b4a;
  --popover-foreground: #f4f0ff;
  --muted: #2a2440;
  --muted-foreground: #b2a7d4;
  --border: rgba(182, 168, 228, 0.16);
  --input: rgba(182, 168, 228, 0.24);
  --accent: #443a68;
  --accent-foreground: #ffffff;
  --primary: #ff8b78;
  --primary-foreground: #26120e;
  --secondary: #435e59;
  --secondary-foreground: #d8fff4;
  --unread-indicator: #ffd166;
  --destructive: #ff7a90;
  --ring: #b69eff;

  --titlebar-bg: #1a1628;
  --titlebar-foreground: #ebe4ff;
  --titlebar-border: 0;
  --sidebar: #252038;
  --sidebar-foreground: #ebe4ff;
  --sidebar-muted-foreground: #aba0cc;
  --sidebar-accent: #4a3f72;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: transparent;
  --sidebar-border-width: 0px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.07);
  --theme-sidebar-selection: #4a3f72;
  --theme-sidebar-press: #3e3461;

  --reader-background: #221e33;
  --glass-highlight: #62568f;
  --scrollbar-thumb: #60548c;
}

.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: linear-gradient(180deg, #564a85 0%, #44396b 100%);
  box-shadow: var(--clay-pill);
}
.article-card {
  border-radius: 24px;
  border: 0;
  background: linear-gradient(180deg, #332c4d 0%, #29233e 100%);
  box-shadow: var(--clay-card);
}
[data-slot=button] {
  border-radius: 999px;
  border: 0;
  font-weight: 600;
}
[data-slot=button][data-variant=default] {
  background: linear-gradient(180deg, #ff9b8a 0%, #f07662 100%);
  box-shadow: var(--clay-pill);
}
[data-slot=button][data-variant=outline] {
  background: linear-gradient(180deg, #383054 0%, #2c2642 100%);
  box-shadow: var(--clay-pill);
}
[data-slot=input],
[data-slot=select-trigger] {
  border-radius: 999px;
  border: 0;
  background: #27223a;
  box-shadow: var(--clay-pill);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: #27223a;
  border: 0;
  box-shadow: var(--clay-pill);
  padding: 4px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: linear-gradient(180deg, #4f4478 0%, #3d345e 100%);
  color: #f3eeff;
  box-shadow: inset 0 -3px 5px rgba(6, 4, 14, 0.35), inset 0 2px 4px rgba(255, 255, 255, 0.16);
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content] {
  border-radius: 26px;
  border: 0;
  background: linear-gradient(180deg, #352e52 0%, #28223d 100%);
  box-shadow: 0 24px 48px rgba(6, 4, 14, 0.72), inset 0 -8px 14px rgba(6, 4, 14, 0.45), inset 0 6px 10px rgba(255, 255, 255, 0.14);
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 粘土拟态（Claymorphism）

模拟柔软蓬松的 3D 橡皮泥小玩具质感：超大圆角、丰富糖果色块与内外双层柔润阴影，让按钮、卡片和开关都拥有立体的可按压手感。`,revision:`demo-claymorphism`},{id:`builtin:brutalist`,name:`新粗野主义`,description:`直白高冲击波普设计：2px 纯黑粗描边、实体硬阴影、蜜桃/青柠/薰衣草高饱和撞色与胶囊按键。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#fff5e4`,sidebar:`#ffd28a`,foreground:`#111111`,primary:`#141414`,titlebar:`#b894ff`,card:`#ffffff`,border:`#111111`,radius:`10px`,borderWidth:`2px`,shadow:`3px 3px 0 #111111`,style:`brutalist`},dark:{background:`#141418`,sidebar:`#1b1b21`,foreground:`#f4f1e8`,primary:`#d9ff3f`,titlebar:`#22222b`,card:`#1f1f26`,border:`#e8e3d5`,radius:`10px`,borderWidth:`2px`,shadow:`3px 3px 0 #d9ff3f`,style:`brutalist`}},codeTheme:{light:`stackoverflow-light`,dark:`ir-black`},lightCss:`/* 新粗野主义 Neo-Brutalism · 浅色模式 */
:root {
  --theme-radius-sm: 6px;
  --theme-radius-md: 10px;
  --theme-radius-lg: 14px;
  --theme-radius-xl: 18px;
  --radius: 12px;
  --card-radius: 16px;
  --nav-radius: 999px;
  --segmented-radius: 999px;
  --segmented-item-radius: 999px;
  --card-shadow: 4px 4px 0 #111111;

  --background: #fff4e0;
  --foreground: #111111;
  --card: #ffffff;
  --card-foreground: #111111;
  --popover: #fffdf8;
  --popover-foreground: #111111;
  --muted: #f5e2c2;
  --muted-foreground: #3f3a32;
  --border: #111111;
  --input: #111111;
  --accent: #b9f66c;
  --accent-foreground: #111111;
  --primary: #141414;
  --primary-foreground: #ffffff;
  --secondary: #ffb8e0;
  --secondary-foreground: #111111;
  --unread-indicator: #ff5e4d;
  --destructive: #e02424;
  --ring: #7c4dff;

  --titlebar-bg: #b894ff;
  --titlebar-foreground: #111111;
  --titlebar-border: 2px solid #111111;
  --sidebar: #ffd28a;
  --sidebar-foreground: #111111;
  --sidebar-muted-foreground: #3a3022;
  --sidebar-accent: #b9f66c;
  --sidebar-accent-foreground: #111111;
  --sidebar-border: #111111;
  --sidebar-border-width: 2px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.45);
  --theme-sidebar-selection: #b9f66c;
  --theme-sidebar-press: #9ee845;

  --reader-background: #fffaf0;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #111111;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 2px solid #111111;
  font-weight: 800;
}
.glass-sidebar {
  border-right: 2px solid #111111;
}
.glass-sidebar .nav-item.sidebar-search {
  border-radius: 999px;
  border: 2px solid #111111;
  background: #ffffff;
  box-shadow: 2px 2px 0 #111111;
  font-weight: 700;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: #b9f66c;
  border: 2px solid #111111;
  box-shadow: 2px 2px 0 #111111;
}
.nav-count {
  padding: 1px 6px;
  border-radius: 999px;
  border: 1.5px solid #111111;
  background: #ffffff;
  color: #111111;
  font-weight: 700;
}
.workspace-toolbar {
  border-bottom: 2px solid #111111;
  background: var(--background);
}
.articles-heading h1,
.chat-header h1 {
  font-weight: 900;
  letter-spacing: -0.02em;
}
.article-card {
  border-radius: 16px;
  border: 2px solid #111111;
  background: #ffffff;
  box-shadow: 4px 4px 0 #111111;
  transition: transform 120ms ease, box-shadow 120ms ease;
}
.article-card:where([data-masonry-color="0"]) {
  background: #d8f8a8;
}
.article-card:where([data-masonry-color="1"]) {
  background: #ffcae8;
}
.article-card:hover {
  border-color: #111111;
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 #111111;
}
.article-row {
  border-bottom: 2px solid #111111;
}
.article-row.is-selected {
  background: #b9f66c;
}
.reader-prose {
  --article-link: #5b2eff;
  --article-code-bg: #f3e5c8;
}
.reader-prose blockquote {
  border-radius: 14px;
  border: 2px solid #111111;
  background: #ffcae8;
  color: #111111;
  box-shadow: 3px 3px 0 #111111;
}
[data-slot=button] {
  border-radius: 999px;
  font-weight: 800;
}
[data-slot=button]:is([data-variant=default], [data-variant=secondary], [data-variant=outline], [data-variant=destructive]) {
  border: 2px solid #111111;
  box-shadow: 2px 2px 0 #111111;
}
[data-slot=button]:is([data-variant=default], [data-variant=secondary], [data-variant=outline], [data-variant=destructive]):active:not(:disabled) {
  transform: translate(2px, 2px);
  box-shadow: 0 0 0 #111111;
}
[data-slot=input],
[data-slot=select-trigger] {
  border-radius: 999px;
  border: 2px solid #111111;
  background: #ffffff;
  box-shadow: 2px 2px 0 #111111;
}
[data-slot=textarea] {
  border-radius: 14px;
  border: 2px solid #111111;
  background: #ffffff;
  box-shadow: 2px 2px 0 #111111;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  border-radius: 999px;
  border: 2px solid #111111;
  background: #ffffff;
  box-shadow: 2px 2px 0 #111111;
  padding: 2px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: #b9f66c;
  color: #111111;
  border: 1.5px solid #111111;
  font-weight: 800;
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content] {
  border-radius: 18px;
  border: 2px solid #111111;
  box-shadow: 6px 6px 0 #111111;
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 版画 Brutalist · 深色模式 */
:root {
  --theme-radius-sm: 2px;
  --theme-radius-md: 3px;
  --theme-radius-lg: 4px;
  --theme-radius-xl: 4px;
  --radius: 4px;
  --card-radius: 4px;
  --nav-radius: 3px;
  --segmented-radius: 4px;
  --segmented-item-radius: 2px;
  --card-shadow: 4px 4px 0 #d9ff3f;

  --background: #141418;
  --foreground: #f4f1e8;
  --card: #1f1f26;
  --card-foreground: #f4f1e8;
  --popover: #24242d;
  --popover-foreground: #f4f1e8;
  --muted: #292934;
  --muted-foreground: #b8b4a8;
  --border: #e8e3d5;
  --input: #e8e3d5;
  --accent: #d9ff3f;
  --accent-foreground: #141418;
  --primary: #d9ff3f;
  --primary-foreground: #141418;
  --secondary: #ff6b9d;
  --secondary-foreground: #141418;
  --unread-indicator: #ff6b9d;
  --destructive: #ff5c77;
  --ring: #d9ff3f;

  --titlebar-bg: #22222b;
  --titlebar-foreground: #f4f1e8;
  --titlebar-border: 2px solid #e8e3d5;
  --sidebar: #1b1b21;
  --sidebar-foreground: #f4f1e8;
  --sidebar-muted-foreground: #b5b1a5;
  --sidebar-accent: #d9ff3f;
  --sidebar-accent-foreground: #141418;
  --sidebar-border: #e8e3d5;
  --sidebar-border-width: 2px;
  --theme-sidebar-hover: rgba(217, 255, 63, 0.12);
  --theme-sidebar-selection: #d9ff3f;
  --theme-sidebar-press: #c2eb26;

  --reader-background: #17171c;
  --glass-highlight: #e8e3d5;
  --scrollbar-thumb: #d9ff3f;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 2px solid #e8e3d5;
  font-weight: 700;
}
.application-menu [data-slot=menubar-trigger] {
  border-radius: 2px;
  font-weight: 700;
}
.glass-sidebar {
  border-right: 2px solid #e8e3d5;
}
.glass-sidebar .nav-item.sidebar-search {
  border: 2px solid #e8e3d5;
  background: #141418;
  box-shadow: 2px 2px 0 #d9ff3f;
  font-weight: 600;
}
.sidebar-search kbd,
kbd {
  border: 1.5px solid #141418;
  background: #d9ff3f;
  color: #141418;
  font-weight: 700;
  border-radius: 2px;
}
.nav-selected-surface {
  background: #d9ff3f;
  border: 2px solid #141418;
  box-shadow: 2px 2px 0 #ff6b9d;
}
.nav-item.is-current,
.nav-item[aria-current=page] {
  color: #141418;
  font-weight: 800;
}
.nav-item.is-current svg,
.nav-item[aria-current=page] svg,
.nav-item.is-current .nav-count {
  color: #141418;
}
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: #d9ff3f;
  color: #141418;
  border: 2px solid #141418;
  box-shadow: 2px 2px 0 #ff6b9d;
}
.nav-count {
  font-weight: 700;
  padding: 1px 5px;
  border: 1.5px solid #e8e3d5;
  background: #141418;
  color: #f4f1e8;
  border-radius: 2px;
}

.workspace-toolbar {
  border-bottom: 2px solid #e8e3d5;
  background: var(--background);
}
.articles-heading h1,
.chat-header h1 {
  font-weight: 900;
  letter-spacing: -0.02em;
}
.article-card {
  border: 2px solid #e8e3d5;
  border-radius: 4px;
  background: var(--card);
  box-shadow: 4px 4px 0 #d9ff3f;
  transition: transform 120ms ease, box-shadow 120ms ease;
}
.article-card:hover {
  border-color: #d9ff3f;
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 #ff6b9d;
}
.article-card .article-title,
.article-row .article-title {
  font-weight: 800;
}
.article-item:not(.is-read) .article-source::before {
  width: 7px;
  height: 7px;
  border: 1.5px solid #141418;
  background: #ff6b9d;
}
.article-row {
  border-bottom: 2px solid rgba(232, 227, 213, 0.35);
}
.article-row.is-selected {
  background: rgba(217, 255, 63, 0.16);
}
.article-row.is-selected::before {
  width: 5px;
  background: #d9ff3f;
}
.article-quick-actions {
  border: 2px solid #e8e3d5;
  box-shadow: 3px 3px 0 #d9ff3f;
  border-radius: 3px;
}

.reader-content article > h1 {
  font-weight: 900;
  letter-spacing: -0.03em;
}
.reader-prose {
  --article-link: #d9ff3f;
  --article-code-bg: #23232c;
}
.reader-prose blockquote {
  border: 2px solid #e8e3d5;
  border-inline-start: 6px solid #d9ff3f;
  background: #22222c;
  color: #f4f1e8;
  box-shadow: 3px 3px 0 #d9ff3f;
}
.reader-prose pre,
.reader-code-block {
  border: 2px solid #e8e3d5;
  box-shadow: 3px 3px 0 #d9ff3f;
  border-radius: 3px;
}
.reader-prose img {
  border: 2px solid #e8e3d5;
  border-radius: 3px;
}
.reader-drawer {
  border-left: 2px solid #e8e3d5;
  box-shadow: -6px 0 0 #d9ff3f;
}

[data-slot=button] {
  font-weight: 700;
  border-radius: 3px;
}
[data-slot=button]:is([data-variant=default], [data-variant=secondary], [data-variant=outline], [data-variant=destructive]) {
  border: 2px solid #e8e3d5;
  box-shadow: 2px 2px 0 #d9ff3f;
}
[data-slot=button]:is([data-variant=default], [data-variant=secondary], [data-variant=outline], [data-variant=destructive]):active:not(:disabled) {
  transform: translate(2px, 2px);
  box-shadow: 0 0 0 #d9ff3f;
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  border: 2px solid #e8e3d5;
  border-radius: 3px;
  background: #141418;
  box-shadow: 2px 2px 0 #d9ff3f;
}
[data-slot=switch] {
  border: 2px solid #e8e3d5;
  box-shadow: 2px 2px 0 #d9ff3f;
}
[data-slot=checkbox] {
  border: 2px solid #e8e3d5;
  border-radius: 2px;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  border: 2px solid #e8e3d5;
  background: #1b1b21;
  box-shadow: 2px 2px 0 #d9ff3f;
  padding: 2px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: #d9ff3f;
  color: #141418;
  font-weight: 800;
  box-shadow: none;
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  border: 2px solid #e8e3d5;
  border-radius: 4px;
  box-shadow: 6px 6px 0 #d9ff3f;
}
[data-slot=progress] {
  border: 2px solid #e8e3d5;
  border-radius: 2px;
  background: #141418;
}
::-webkit-scrollbar-thumb {
  border-radius: 0;
  border: 1px solid #141418;
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 版画（Brutalist）

汲取新粗野主义（Neo-Brutalism）与独立丝网版画的视觉张力，以高对比粗描边、实体硬阴影和撞色块重构全套组件。

## 设计亮点

- **2px 粗实描边 + 硬偏移阴影**：卡片、按钮、输入框、侧栏选中项、弹窗与浮层全部配备无模糊硬投影。
- **物理按压反馈**：按钮按下时真实位移并压实阴影，卡片悬停反向抬升。
- **双模式强烈个性**：浅色采用暖奶油底配波普明黄顶栏与钴蓝强调；深色采用深炭底配电光酸柠硬影与洋红点缀。`,revision:`demo-brutalist`},{id:`builtin:sketch`,name:`手绘风格`,description:`笔记本草图与铅笔手绘：方格纸底纹、不规则手绘边框、铅笔排线阴影与手写书卷气。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f9f9f6`,sidebar:`#f3f4ef`,foreground:`#243040`,primary:`#243040`,titlebar:`#eef0ea`,card:`#ffffff`,border:`#364458`,radius:`6px`,borderWidth:`1.5px`,shadow:`2px 2px 0 rgba(36, 48, 64, 0.18)`,style:`atelier`},dark:{background:`#1a2029`,sidebar:`#1f2631`,foreground:`#e6ecf5`,primary:`#9bc2f0`,titlebar:`#151a22`,card:`#222a36`,border:`#6d829e`,radius:`6px`,borderWidth:`1.5px`,shadow:`2px 2px 0 rgba(0, 0, 0, 0.45)`,style:`atelier`}},codeTheme:{light:`grayscale`,dark:`nord`},lightCss:`/* 手绘风格 Sketch · 浅色模式（方格笔记本 × 铅笔手绘） */
:root {
  --font-sans: "Comic Sans MS", "Bradley Hand", "Kaiti SC", "STKaiti", "KaiTi", "PingFang SC", cursive, sans-serif;
  --font-display: "Bradley Hand", "Kaiti SC", "STKaiti", "KaiTi", cursive, serif;
  --theme-radius-sm: 4px;
  --theme-radius-md: 6px;
  --theme-radius-lg: 8px;
  --theme-radius-xl: 10px;
  --radius: 8px;
  --card-radius: 12px 6px 10px 8px / 8px 10px 6px 12px;
  --nav-radius: 18px 6px 14px 8px / 6px 14px 8px 18px;
  --segmented-radius: 14px 6px 12px 8px / 6px 12px 8px 14px;
  --segmented-item-radius: 10px 4px 10px 5px / 5px 10px 4px 10px;
  --sketch-border-radius: 255px 14px 225px 16px / 15px 225px 16px 255px;
  --card-shadow: 3px 3px 0 rgba(36, 48, 64, 0.16);

  --background: #f9f9f6;
  --foreground: #243040;
  --card: #ffffff;
  --card-foreground: #243040;
  --popover: #fcfcf9;
  --popover-foreground: #243040;
  --muted: #eceee8;
  --muted-foreground: #556478;
  --border: #38475c;
  --input: #38475c;
  --accent: #e4ebf5;
  --accent-foreground: #1b2736;
  --primary: #243040;
  --primary-foreground: #ffffff;
  --secondary: #edf0f5;
  --secondary-foreground: #243040;
  --unread-indicator: #315a8a;
  --destructive: #b83b3b;
  --ring: #315a8a;

  --titlebar-bg: #f1f3ee;
  --titlebar-foreground: #243040;
  --titlebar-border: 1.5px dashed #516278;
  --sidebar: #f4f5f0;
  --sidebar-foreground: #243040;
  --sidebar-muted-foreground: #5c6b7f;
  --sidebar-accent: #e4ebf5;
  --sidebar-accent-foreground: #1b2736;
  --sidebar-border: #516278;
  --sidebar-border-width: 1.5px;
  --sidebar-border-style: dashed;
  --theme-sidebar-hover: rgba(36, 48, 64, 0.06);
  --theme-sidebar-selection: #e4ebf5;
  --theme-sidebar-press: #d4e0f0;

  --reader-background: #fafaf7;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: rgba(56, 71, 92, 0.42);
}

/* 淡蓝方格草稿本底纹 */
.reading-workspace,
.article-pane,
.reader-pane,
.glass-sidebar {
  background-image:
    linear-gradient(rgba(96, 132, 184, 0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgba(96, 132, 184, 0.12) 1px, transparent 1px);
  background-size: 20px 20px;
}

.application-menu {
  background-color: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 1.5px dashed #516278;
}
.glass-sidebar .nav-item.sidebar-search {
  border-radius: var(--sketch-border-radius);
  border: 1.5px solid #38475c;
  background: #ffffff;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) {
  border-radius: var(--sketch-border-radius);
  border: 1.5px solid #38475c;
  background: repeating-linear-gradient(-45deg, rgba(49, 90, 138, 0.08) 0 4px, rgba(255, 255, 255, 0.75) 4px 8px);
}
.article-card {
  border-radius: 16px 8px 14px 10px / 10px 14px 8px 16px;
  border: 1.5px solid #38475c;
  background: #ffffff;
  box-shadow: 3px 3px 0 rgba(36, 48, 64, 0.18);
  transition: transform 140ms ease;
}
.article-card:hover {
  transform: rotate(-0.4deg) translateY(-2px);
  border-color: #1f2b3a;
  box-shadow: 4px 4px 0 rgba(36, 48, 64, 0.24);
}
.reader-prose {
  --article-link: #2b5485;
  --article-code-bg: #eef1f5;
}
.reader-prose blockquote {
  border-radius: var(--sketch-border-radius);
  border: 1.5px dashed #4a5b73;
  background: repeating-linear-gradient(-45deg, rgba(56, 71, 92, 0.05) 0 5px, transparent 5px 10px);
}
[data-slot=button] {
  border-radius: var(--sketch-border-radius);
}
[data-slot=button]:is([data-variant=default], [data-variant=outline], [data-variant=secondary]) {
  border: 1.5px solid #38475c;
  box-shadow: 2px 2px 0 rgba(36, 48, 64, 0.2);
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  border-radius: var(--sketch-border-radius);
  border: 1.5px solid #38475c;
  background: #ffffff;
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content] {
  border-radius: 18px 8px 16px 10px / 10px 16px 8px 18px;
  border: 1.5px solid #38475c;
  box-shadow: 5px 5px 0 rgba(36, 48, 64, 0.2);
}`,darkCss:`/* 手绘风格 Sketch · 深色模式（蓝图黑板草图） */
:root {
  --font-sans: "Comic Sans MS", "Bradley Hand", "Kaiti SC", "STKaiti", "KaiTi", "PingFang SC", cursive, sans-serif;
  --font-display: "Bradley Hand", "Kaiti SC", "STKaiti", "KaiTi", cursive, serif;
  --theme-radius-sm: 4px;
  --theme-radius-md: 6px;
  --theme-radius-lg: 8px;
  --theme-radius-xl: 10px;
  --radius: 8px;
  --card-radius: 12px 6px 10px 8px / 8px 10px 6px 12px;
  --nav-radius: 18px 6px 14px 8px / 6px 14px 8px 18px;
  --segmented-radius: 14px 6px 12px 8px / 6px 12px 8px 14px;
  --segmented-item-radius: 10px 4px 10px 5px / 5px 10px 4px 10px;
  --sketch-border-radius: 255px 14px 225px 16px / 15px 225px 16px 255px;
  --card-shadow: 3px 3px 0 rgba(0, 0, 0, 0.45);

  --background: #1a2029;
  --foreground: #e6ecf5;
  --card: #222a36;
  --card-foreground: #e6ecf5;
  --popover: #262f3d;
  --popover-foreground: #e6ecf5;
  --muted: #26303e;
  --muted-foreground: #9eb0c7;
  --border: #6d829e;
  --input: #7c92b0;
  --accent: #2c394d;
  --accent-foreground: #ffffff;
  --primary: #9bc2f0;
  --primary-foreground: #141c26;
  --secondary: #2a3545;
  --secondary-foreground: #e6ecf5;
  --unread-indicator: #9bc2f0;
  --destructive: #f08484;
  --ring: #9bc2f0;

  --titlebar-bg: #151a22;
  --titlebar-foreground: #dce4f0;
  --titlebar-border: 1.5px dashed #51647d;
  --sidebar: #1f2631;
  --sidebar-foreground: #dce4f0;
  --sidebar-muted-foreground: #93a6bf;
  --sidebar-accent: #2c394d;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #51647d;
  --sidebar-border-width: 1.5px;
  --sidebar-border-style: dashed;
  --theme-sidebar-hover: rgba(155, 194, 240, 0.08);
  --theme-sidebar-selection: #2c394d;
  --theme-sidebar-press: #232f40;

  --reader-background: #1d242e;
  --glass-highlight: #6d829e;
  --scrollbar-thumb: rgba(155, 194, 240, 0.36);
}

.reading-workspace,
.article-pane,
.reader-pane,
.glass-sidebar {
  background-image:
    linear-gradient(rgba(155, 194, 240, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(155, 194, 240, 0.08) 1px, transparent 1px);
  background-size: 20px 20px;
}
.article-card {
  border-radius: 16px 8px 14px 10px / 10px 14px 8px 16px;
  border: 1.5px solid #6d829e;
  background: var(--card);
  box-shadow: var(--card-shadow);
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) {
  border-radius: var(--sketch-border-radius);
  border: 1.5px solid #9bc2f0;
  background: repeating-linear-gradient(-45deg, rgba(155, 194, 240, 0.14) 0 4px, rgba(34, 42, 54, 0.8) 4px 8px);
}
[data-slot=button],
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  border-radius: var(--sketch-border-radius);
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content] {
  border-radius: 18px 8px 16px 10px / 10px 16px 8px 18px;
  border: 1.5px solid #7c92b0;
}`,readme:`# 手绘风格（Sketch）

把整个阅读空间变成一本方格草图笔记本：不规则手绘边框、铅笔排线阴影与轻松手写氛围。`,revision:`demo-sketch`},{id:`builtin:tactile`,name:`工业设计`,description:`精密电子设备与 Teenage Engineering 硬件美学：磨砂水泥铝面板、立体键帽按键、机械滑轨与橙色状态灯。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#c6c4be`,sidebar:`#bab8b2`,foreground:`#1a1a18`,primary:`#c13b15`,titlebar:`#b0aea8`,card:`#e6e4df`,border:`#262624`,radius:`5px`,borderWidth:`1px`,shadow:`0 3px 0 #8f8d87, inset 0 1px 0 #f7f6f2`,style:`retro`},dark:{background:`#212327`,sidebar:`#1b1d20`,foreground:`#eaedf0`,primary:`#ff7338`,titlebar:`#181a1d`,card:`#292c31`,border:`#3b3f46`,radius:`5px`,borderWidth:`1px`,shadow:`0 3px 0 #101215, inset 0 1px 0 rgba(255,255,255,0.07)`,style:`retro`}},codeTheme:{light:`stackoverflow-light`,dark:`atom-one-dark`},lightCss:`/* 工业设计 Industrial Hardware · 浅色模式（EP-133 磨砂硬件面板） */
:root {
  --font-mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
  --theme-radius-sm: 3px;
  --theme-radius-md: 5px;
  --theme-radius-lg: 6px;
  --theme-radius-xl: 8px;
  --radius: 5px;
  --card-radius: 6px;
  --nav-radius: 4px;
  --segmented-radius: 5px;
  --segmented-item-radius: 4px;
  --keycap-light: 0 3px 0 #8e8c86, 0 4px 8px rgba(0, 0, 0, 0.14), inset 0 1px 0 #ffffff;
  --keycap-dark: 0 3px 0 #111110, 0 4px 8px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.16);
  --card-shadow: var(--keycap-light);

  --background: #c6c4be;
  --foreground: #1a1a18;
  --card: #e7e5e0;
  --card-foreground: #1a1a18;
  --popover: #dfddd8;
  --popover-foreground: #1a1a18;
  --muted: #b8b6b0;
  --muted-foreground: #474642;
  --border: #918f89;
  --input: #7c7a74;
  --accent: #242422;
  --accent-foreground: #f4f3ef;
  --primary: #c13b15;
  --primary-foreground: #ffffff;
  --secondary: #2b2b29;
  --secondary-foreground: #f4f3ef;
  --unread-indicator: #f04a1a;
  --destructive: #c42b1c;
  --ring: #f04a1a;

  --titlebar-bg: #b4b2ac;
  --titlebar-foreground: #1c1c1a;
  --titlebar-border: 1px solid #8c8a84;
  --sidebar: #bcbab4;
  --sidebar-foreground: #1c1c1a;
  --sidebar-muted-foreground: #4c4b46;
  --sidebar-accent: #242422;
  --sidebar-accent-foreground: #f5f4f0;
  --sidebar-border: #8c8a84;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.35);
  --theme-sidebar-selection: #242422;
  --theme-sidebar-press: #141413;

  --reader-background: #eceae5;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #595854;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 1px solid #8c8a84;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.nav-section-heading h2 {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: #242422;
  box-shadow: var(--keycap-dark);
}
.nav-item.is-current,
.nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.chat-sidebar-row:has(> button[aria-current=page]) > button {
  color: #f5f4f0 !important;
}
.nav-item.is-current :is(svg, .nav-count),
.nav-item[aria-current=page] :is(svg, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph) {
  color: #f5f4f0 !important;
}
.article-card {
  background: linear-gradient(180deg, #eeece7 0%, #e1dfd9 100%);
  border: 1px solid #8c8a84;
  box-shadow: var(--keycap-light);
}
.article-card:hover {
  border-color: #242422;
}
.article-item:not(.is-read) .article-source::before {
  width: 7px;
  height: 7px;
  background: #f04a1a;
  box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.35), 0 0 4px rgba(240, 74, 26, 0.6);
}
[data-slot=button][data-variant=default] {
  background: linear-gradient(180deg, var(--primary), color-mix(in srgb, var(--primary) 86%, black));
  border: 1px solid #8f2306;
  box-shadow: 0 3px 0 #8f2306, inset 0 1px 0 rgba(255, 255, 255, 0.35);
  font-family: var(--font-mono);
  letter-spacing: 0.04em;
}
[data-slot=button][data-variant=secondary] {
  background: linear-gradient(180deg, #32322f 0%, #222220 100%);
  border: 1px solid #111110;
  box-shadow: var(--keycap-dark);
}
[data-slot=button][data-variant=outline] {
  background: linear-gradient(180deg, #f0eee9 0%, #dbd9d3 100%);
  border: 1px solid #7d7b75;
  box-shadow: var(--keycap-light);
}
[data-slot=button]:active:not(:disabled) {
  transform: translateY(2px);
  box-shadow: 0 1px 0 #7d7b75;
}
[data-slot=slider-track] {
  background: #1e1e1c;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.7);
}
[data-slot=slider-thumb] {
  background: linear-gradient(180deg, #52514d 0%, #2c2c29 100%);
  border: 1px solid #111110;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.4);
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #f2f0eb;
  border: 1px solid #7d7b75;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.12);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: #d8d5ce;
  border: 1px solid #9c9991;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.14);
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: linear-gradient(180deg, #f4f2ed 0%, #e4e1da 100%);
  color: var(--foreground);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.85);
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 锻铝 Tactile · 深色模式（枪灰钛金属） */
:root {
  --theme-radius-sm: 4px;
  --theme-radius-md: 6px;
  --theme-radius-lg: 7px;
  --theme-radius-xl: 9px;
  --radius: 6px;
  --card-radius: 7px;
  --nav-radius: 5px;
  --segmented-radius: 7px;
  --segmented-item-radius: 5px;
  --card-shadow: 0 4px 12px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08), inset 0 -1px 0 rgba(0, 0, 0, 0.35);

  --background: #202226;
  --foreground: #eaedf0;
  --card: #282b30;
  --card-foreground: #eaedf0;
  --popover: #2c3036;
  --popover-foreground: #eaedf0;
  --muted: #26292e;
  --muted-foreground: #9ba1ab;
  --border: #3a3e46;
  --input: #484d57;
  --accent: #32363d;
  --accent-foreground: #ffffff;
  --primary: #ff7338;
  --primary-foreground: #1b110c;
  --secondary: #30343b;
  --secondary-foreground: #eaedf0;
  --unread-indicator: #ff7338;
  --destructive: #f07570;
  --ring: #ff7338;

  --titlebar-bg: linear-gradient(180deg, #1d1f23 0%, #17191c 100%);
  --titlebar-foreground: #e3e6eb;
  --titlebar-border: 1px solid #121417;
  --sidebar: linear-gradient(180deg, #1c1e22 0%, #181a1d 100%);
  --sidebar-foreground: #e3e6eb;
  --sidebar-muted-foreground: #9298a2;
  --sidebar-accent: #2c3036;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #121417;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.06);
  --theme-sidebar-selection: #2e3239;
  --theme-sidebar-press: rgba(0, 0, 0, 0.25);

  --reader-background: #23262b;
  --glass-highlight: #5a606b;
  --scrollbar-thumb: #555b66;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: linear-gradient(180deg, #343840 0%, #2a2d34 100%);
  border: 1px solid #454a54;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
.article-card {
  background: linear-gradient(180deg, #2d3036 0%, #26292e 100%);
  border: 1px solid #3c4149;
  box-shadow: var(--card-shadow);
}
[data-slot=button]:is([data-variant=default], [data-variant=secondary], [data-variant=outline]) {
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.14);
}
[data-slot=button][data-variant=outline] {
  background: linear-gradient(180deg, #32363e 0%, #272a30 100%);
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #1a1c20;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.4);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: #17191c;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.5);
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: linear-gradient(180deg, #353941 0%, #2b2e35 100%);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 锻铝（Tactile）

致敬 Dieter Rams 与经典工业硬件设计：阳极氧化铝与枪灰钛金属表面、物理浮雕按键、内凹输入框与博朗经典橙指示点。`,revision:`demo-tactile`},{id:`builtin:swiss`,name:`瑞士主义`,description:`严格国际主义网格与极致黑白排版：零圆角、锐利黑线、斜线装饰与强烈无衬线字号反差。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f4f4f2`,sidebar:`#ecece9`,foreground:`#0d0d0d`,primary:`#0d0d0d`,titlebar:`#f4f4f2`,card:`#ffffff`,border:`#0d0d0d`,radius:`0px`,borderWidth:`1.5px`,shadow:`none`,style:`editorial`},dark:{background:`#0e0e0e`,sidebar:`#141414`,foreground:`#f2f2f0`,primary:`#f2f2f0`,titlebar:`#0e0e0e`,card:`#161616`,border:`#e8e8e6`,radius:`0px`,borderWidth:`1.5px`,shadow:`none`,style:`editorial`}},codeTheme:{light:`grayscale`,dark:`ir-black`},lightCss:`/* 瑞士主义 Swiss · 浅色模式 */
:root {
  --font-sans: "Helvetica Neue", Helvetica, Arial, "PingFang SC", "Microsoft YaHei", sans-serif;
  --font-display: "Helvetica Neue", Helvetica, Arial, "PingFang SC", sans-serif;
  --theme-radius-sm: 0px;
  --theme-radius-md: 0px;
  --theme-radius-lg: 0px;
  --theme-radius-xl: 0px;
  --radius: 0px;
  --card-radius: 0px;
  --nav-radius: 0px;
  --segmented-radius: 0px;
  --segmented-item-radius: 0px;
  --card-shadow: none;

  --background: #f4f4f2;
  --foreground: #0d0d0d;
  --card: #ffffff;
  --card-foreground: #0d0d0d;
  --popover: #ffffff;
  --popover-foreground: #0d0d0d;
  --muted: #e8e8e5;
  --muted-foreground: #525250;
  --border: #0d0d0d;
  --input: #0d0d0d;
  --accent: #0d0d0d;
  --accent-foreground: #ffffff;
  --primary: #0d0d0d;
  --primary-foreground: #ffffff;
  --secondary: #e8e8e5;
  --secondary-foreground: #0d0d0d;
  --unread-indicator: #0d0d0d;
  --destructive: #c41e1e;
  --ring: #0d0d0d;

  --titlebar-bg: #f4f4f2;
  --titlebar-foreground: #0d0d0d;
  --titlebar-border: 1.5px solid #0d0d0d;
  --sidebar: #ecece9;
  --sidebar-foreground: #0d0d0d;
  --sidebar-muted-foreground: #525250;
  --sidebar-accent: #0d0d0d;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #0d0d0d;
  --sidebar-border-width: 1.5px;
  --theme-sidebar-hover: rgba(13, 13, 13, 0.08);
  --theme-sidebar-selection: #0d0d0d;
  --theme-sidebar-press: #2a2a2a;

  --reader-background: #f8f8f6;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #0d0d0d;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 1.5px solid #0d0d0d;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 11px;
  font-weight: 600;
}
.glass-sidebar {
  border-right: 1.5px solid #0d0d0d;
}
.nav-section-heading h2 {
  text-transform: uppercase;
  letter-spacing: 0.14em;
  border-bottom: 1px solid #0d0d0d;
  padding-bottom: 4px;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]),
[data-platform=linux] .glass-sidebar .nav-item[aria-current=page]:not(:has(> .nav-selected-surface), :is(.nav-tree-row, .chat-sidebar-row) > .nav-item) {
  background: var(--theme-sidebar-selection);
}
.nav-item.is-current,
.nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.chat-sidebar-row:has(> button[aria-current=page]) > button {
  color: #ffffff !important;
}
.nav-item.is-current :is(svg, .nav-count),
.nav-item[aria-current=page] :is(svg, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph) {
  color: #ffffff !important;
}
.workspace-toolbar {
  border-bottom: 1.5px solid #0d0d0d;
}
.articles-heading h1,
.chat-header h1 {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.04em;
  text-transform: uppercase;
}
.article-card {
  border: 1.5px solid #0d0d0d;
  background: #ffffff;
}
.article-card::after {
  content: '';
  display: block;
  height: 5px;
  background: repeating-linear-gradient(-45deg, #0d0d0d 0 2px, transparent 2px 6px);
  border-top: 1px solid #0d0d0d;
}
.article-row {
  border-bottom: 1px solid #0d0d0d;
}
.article-item.is-selected:not([data-batch-selected]) {
  --muted-foreground: color-mix(in srgb, var(--accent-foreground) 85%, var(--accent));
  --ring: var(--accent-foreground);
  --unread-indicator: var(--accent-foreground);
  color: var(--accent-foreground);
  & .article-flags { color: inherit; }
}
.reader-content article > h1 {
  font-size: 2.4em;
  font-weight: 800;
  letter-spacing: -0.045em;
  line-height: 1.15;
  border-bottom: 2px solid #0d0d0d;
  padding-bottom: 16px;
}
.reader-prose {
  --article-link: #0d0d0d;
  --article-code-bg: #e8e8e5;
}
.reader-prose blockquote {
  border-inline-start: 4px solid #0d0d0d;
  background: #ecece9;
  color: #0d0d0d;
}
[data-slot=button],
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger],
[data-slot=dialog-content],
[data-slot=popover-content],
[data-slot=tabs-list],
[data-slot=tabs-trigger],
.chat-composer-form,
.inline-chat-floating,
.selection-toolbar {
  border-radius: 0;
}
::-webkit-scrollbar-thumb {
  border-radius: 0;
}`,darkCss:`/* 瑞士主义 Swiss · 深色模式 */
:root {
  --font-sans: "Helvetica Neue", Helvetica, Arial, "PingFang SC", "Microsoft YaHei", sans-serif;
  --font-display: "Helvetica Neue", Helvetica, Arial, "PingFang SC", sans-serif;
  --theme-radius-sm: 0px;
  --theme-radius-md: 0px;
  --theme-radius-lg: 0px;
  --theme-radius-xl: 0px;
  --radius: 0px;
  --card-radius: 0px;
  --nav-radius: 0px;
  --segmented-radius: 0px;
  --segmented-item-radius: 0px;
  --card-shadow: none;

  --background: #0e0e0e;
  --foreground: #f2f2f0;
  --card: #151515;
  --card-foreground: #f2f2f0;
  --popover: #181818;
  --popover-foreground: #f2f2f0;
  --muted: #1e1e1e;
  --muted-foreground: #a6a6a3;
  --border: #dcdcd9;
  --input: #dcdcd9;
  --accent: #f2f2f0;
  --accent-foreground: #0e0e0e;
  --primary: #f2f2f0;
  --primary-foreground: #0e0e0e;
  --secondary: #222222;
  --secondary-foreground: #f2f2f0;
  --unread-indicator: #f2f2f0;
  --destructive: #ff6b6b;
  --ring: #f2f2f0;

  --titlebar-bg: #0e0e0e;
  --titlebar-foreground: #f2f2f0;
  --titlebar-border: 1.5px solid #3a3a38;
  --sidebar: #131313;
  --sidebar-foreground: #f2f2f0;
  --sidebar-muted-foreground: #9e9e9b;
  --sidebar-accent: #f2f2f0;
  --sidebar-accent-foreground: #0e0e0e;
  --sidebar-border: #3a3a38;
  --sidebar-border-width: 1.5px;
  --theme-sidebar-hover: rgba(242, 242, 240, 0.1);
  --theme-sidebar-selection: #f2f2f0;
  --theme-sidebar-press: #d4d4d0;

  --reader-background: #0e0e0e;
  --glass-highlight: #525250;
  --scrollbar-thumb: #dcdcd9;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 1.5px solid #3a3a38;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 11px;
  font-weight: 600;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]),
[data-platform=linux] .glass-sidebar .nav-item[aria-current=page]:not(:has(> .nav-selected-surface), :is(.nav-tree-row, .chat-sidebar-row) > .nav-item) {
  background: var(--theme-sidebar-selection);
}
.nav-item.is-current,
.nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.chat-sidebar-row:has(> button[aria-current=page]) > button {
  color: #0e0e0e !important;
}
.nav-item.is-current :is(svg, .nav-count),
.nav-item[aria-current=page] :is(svg, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph) {
  color: #0e0e0e !important;
}
.articles-heading h1,
.chat-header h1 {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.04em;
  text-transform: uppercase;
}
.article-card {
  border: 1.5px solid #484845;
  background: #151515;
}
.article-card::after {
  content: '';
  display: block;
  height: 5px;
  background: repeating-linear-gradient(-45deg, #f2f2f0 0 2px, transparent 2px 6px);
  border-top: 1px solid #484845;
}
.article-item.is-selected:not([data-batch-selected]) {
  --muted-foreground: color-mix(in srgb, var(--accent-foreground) 85%, var(--accent));
  --ring: var(--accent-foreground);
  --unread-indicator: var(--accent-foreground);
  color: var(--accent-foreground);
  & .article-flags { color: inherit; }
}
.reader-content article > h1 {
  font-size: 2.4em;
  font-weight: 800;
  letter-spacing: -0.045em;
  line-height: 1.15;
  border-bottom: 2px solid #f2f2f0;
  padding-bottom: 16px;
}
.reader-prose {
  --article-link: #ffffff;
  --article-code-bg: #1e1e1e;
}
[data-slot=button],
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger],
[data-slot=dialog-content],
[data-slot=popover-content],
[data-slot=tabs-list],
[data-slot=tabs-trigger],
.chat-composer-form,
.inline-chat-floating,
.selection-toolbar {
  border-radius: 0;
}
::-webkit-scrollbar-thumb {
  border-radius: 0;
}`,readme:`# 瑞士主义（Swiss）

严格国际主义网格与极致黑白理性排版：零圆角、锐利分割线、无衬线大号反差与标志性斜线肌理条。`,revision:`demo-swiss`},{id:`builtin:eink`,name:`电子墨水`,description:`纯粹 E-Ink 电子纸体验：纸白底、纯黑字、全局灰阶图标、零阴影零渐变，极度专注护眼。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f8f8f6`,sidebar:`#f8f8f6`,foreground:`#000000`,primary:`#111111`,titlebar:`#f8f8f6`,card:`#ffffff`,border:`#222222`,radius:`2px`,borderWidth:`1px`,shadow:`none`,style:`editorial`},dark:{background:`#0a0a0a`,sidebar:`#0a0a0a`,foreground:`#f5f5f3`,primary:`#f5f5f3`,titlebar:`#0a0a0a`,card:`#111111`,border:`#d4d4d0`,radius:`2px`,borderWidth:`1px`,shadow:`none`,style:`editorial`}},codeTheme:{light:`grayscale`,dark:`ir-black`},lightCss:`/* 电子墨水 E-Ink · 浅色模式 */
:root {
  --theme-radius-sm: 2px;
  --theme-radius-md: 2px;
  --theme-radius-lg: 3px;
  --theme-radius-xl: 4px;
  --radius: 2px;
  --card-radius: 2px;
  --nav-radius: 2px;
  --segmented-radius: 2px;
  --segmented-item-radius: 2px;
  --card-shadow: none;

  --background: #f8f8f6;
  --foreground: #000000;
  --card: #ffffff;
  --card-foreground: #000000;
  --popover: #ffffff;
  --popover-foreground: #000000;
  --muted: #ededeb;
  --muted-foreground: #3a3a38;
  --border: #262626;
  --input: #262626;
  --accent: #111111;
  --accent-foreground: #ffffff;
  --primary: #111111;
  --primary-foreground: #ffffff;
  --secondary: #ededeb;
  --secondary-foreground: #000000;
  --unread-indicator: #000000;
  --destructive: #111111;
  --ring: #000000;

  --titlebar-bg: #f8f8f6;
  --titlebar-foreground: #000000;
  --titlebar-border: 1px solid #262626;
  --sidebar: #f8f8f6;
  --sidebar-foreground: #000000;
  --sidebar-muted-foreground: #3a3a38;
  --sidebar-accent: #111111;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #262626;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: #e8e8e6;
  --theme-sidebar-selection: #111111;
  --theme-sidebar-press: #2c2c2c;

  --reader-background: #f8f8f6;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #333333;
}

/* 电子纸全局灰阶图标与零阴影 */
.glass-sidebar img,
.article-meta img,
.article-cover img,
.reader-byline img {
  filter: grayscale(1) contrast(1.08);
}
* {
  box-shadow: none !important;
}
:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: -2px;
}
.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 1px solid #262626;
}
.glass-sidebar {
  border-right: 1px solid #262626;
}
.workspace-toolbar {
  background: #f8f8f6;
  border-bottom: 1px solid #262626;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]),
[data-platform=linux] .glass-sidebar .nav-item[aria-current=page]:not(:has(> .nav-selected-surface), :is(.nav-tree-row, .chat-sidebar-row) > .nav-item) {
  background: var(--theme-sidebar-selection);
}
.nav-item.is-current,
.nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.chat-sidebar-row:has(> button[aria-current=page]) > button {
  color: #ffffff !important;
}
.nav-item.is-current :is(svg, .nav-count),
.nav-item[aria-current=page] :is(svg, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph) {
  color: #ffffff !important;
}
.article-card {
  border: 1px solid #262626;
  background: #ffffff;
}
.article-row {
  border-bottom: 1px solid #8c8c8a;
}
.article-item.is-selected:not([data-batch-selected]) {
  --muted-foreground: color-mix(in srgb, var(--accent-foreground) 85%, var(--accent));
  --ring: var(--accent-foreground);
  --unread-indicator: var(--accent-foreground);
  color: var(--accent-foreground);
  & .article-flags { color: inherit; }
}
.reader-prose {
  --article-link: #000000;
  --article-code-bg: #ededeb;
}
.reader-prose blockquote {
  border-inline-start: 2px solid #000000;
  background: transparent;
  color: #1a1a1a;
}
[data-slot=button][data-variant=outline] {
  border: 1px solid #262626;
  background: #ffffff;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  border: 1px solid #262626;
  background: #f8f8f6;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: #111111;
  color: #ffffff;
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 电子墨水 E-Ink · 深色模式（反转墨水夜读） */
:root {
  --theme-radius-sm: 2px;
  --theme-radius-md: 2px;
  --theme-radius-lg: 3px;
  --theme-radius-xl: 4px;
  --radius: 2px;
  --card-radius: 2px;
  --nav-radius: 2px;
  --segmented-radius: 2px;
  --segmented-item-radius: 2px;
  --card-shadow: none;

  --background: #0a0a0a;
  --foreground: #f5f5f3;
  --card: #111111;
  --card-foreground: #f5f5f3;
  --popover: #111111;
  --popover-foreground: #f5f5f3;
  --muted: #1b1b1b;
  --muted-foreground: #b8b8b4;
  --border: #c8c8c4;
  --input: #c8c8c4;
  --accent: #f5f5f3;
  --accent-foreground: #0a0a0a;
  --primary: #f5f5f3;
  --primary-foreground: #0a0a0a;
  --secondary: #1e1e1e;
  --secondary-foreground: #f5f5f3;
  --unread-indicator: #f5f5f3;
  --destructive: #f5f5f3;
  --ring: #f5f5f3;

  --titlebar-bg: #0a0a0a;
  --titlebar-foreground: #f5f5f3;
  --titlebar-border: 1px solid #5a5a58;
  --sidebar: #0a0a0a;
  --sidebar-foreground: #f5f5f3;
  --sidebar-muted-foreground: #b0b0ac;
  --sidebar-accent: #f5f5f3;
  --sidebar-accent-foreground: #0a0a0a;
  --sidebar-border: #5a5a58;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: #222222;
  --theme-sidebar-selection: #f5f5f3;
  --theme-sidebar-press: #d4d4d0;

  --reader-background: #0a0a0a;
  --glass-highlight: #555555;
  --scrollbar-thumb: #b8b8b4;
}

.glass-sidebar img,
.article-meta img,
.article-cover img,
.reader-byline img {
  filter: grayscale(1) contrast(1.08);
}
* {
  box-shadow: none !important;
}
:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: -2px;
}
.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 1px solid #5a5a58;
}
.glass-sidebar {
  border-right: 1px solid #5a5a58;
}
.workspace-toolbar {
  background: #0a0a0a;
  border-bottom: 1px solid #5a5a58;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]),
[data-platform=linux] .glass-sidebar .nav-item[aria-current=page]:not(:has(> .nav-selected-surface), :is(.nav-tree-row, .chat-sidebar-row) > .nav-item) {
  background: var(--theme-sidebar-selection);
}
.nav-item.is-current,
.nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.chat-sidebar-row:has(> button[aria-current=page]) > button {
  color: #0a0a0a !important;
}
.nav-item.is-current :is(svg, .nav-count),
.nav-item[aria-current=page] :is(svg, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph) {
  color: #0a0a0a !important;
}
.article-card {
  border: 1px solid #5a5a58;
  background: #111111;
}
.article-item.is-selected:not([data-batch-selected]) {
  --muted-foreground: color-mix(in srgb, var(--accent-foreground) 85%, var(--accent));
  --ring: var(--accent-foreground);
  --unread-indicator: var(--accent-foreground);
  color: var(--accent-foreground);
  & .article-flags { color: inherit; }
}
.reader-prose {
  --article-link: #f5f5f3;
  --article-code-bg: #1b1b1b;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  border: 1px solid #5a5a58;
  background: #0a0a0a;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: #f5f5f3;
  color: #0a0a0a;
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 电子墨水（E-Ink）

纯净电子纸阅读体验：纸白底、纯黑字、全局灰阶图标、零阴影零渐变，彻底消除一切视觉干扰。`,revision:`demo-eink`},{id:`builtin:editorial`,name:`刊物`,description:`瑞士印刷网格与杂志社论排版：利落直角、细线分栏、衬线刊头与朱砂印记。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#faf8f4`,sidebar:`#f1ede4`,foreground:`#171513`,primary:`#a83226`,titlebar:`#ebe6db`,card:`#fdfcf9`,border:`#cfc6b6`,radius:`0px`,borderWidth:`1px`,style:`editorial`},dark:{background:`#161412`,sidebar:`#1d1a17`,foreground:`#ede7dd`,primary:`#e06b5c`,titlebar:`#141210`,card:`#1f1c19`,border:`#3a342c`,radius:`0px`,borderWidth:`1px`,style:`editorial`}},codeTheme:{light:`base16/atelier-plateau-light`,dark:`base16/atelier-plateau`},lightCss:`/* 刊物 Editorial · 浅色模式 */
:root {
  --font-display: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, Cambria, "Times New Roman", serif;
  --font-serif: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, Cambria, "Times New Roman", serif;
  --theme-radius-sm: 0px;
  --theme-radius-md: 1px;
  --theme-radius-lg: 2px;
  --theme-radius-xl: 2px;
  --radius: 2px;
  --card-radius: 0px;
  --nav-radius: 0px;
  --segmented-radius: 0px;
  --segmented-item-radius: 0px;
  --card-shadow: none;

  --background: #faf8f4;
  --foreground: #171513;
  --card: #fdfcf9;
  --card-foreground: #171513;
  --popover: #fcfaf6;
  --popover-foreground: #171513;
  --muted: #efeae0;
  --muted-foreground: #665e53;
  --border: #d2c9b8;
  --input: #bfb4a0;
  --accent: #e8e1d3;
  --accent-foreground: #171513;
  --primary: #a83226;
  --primary-foreground: #fdfcf9;
  --secondary: #ebe4d7;
  --secondary-foreground: #171513;
  --unread-indicator: #a83226;
  --destructive: #b42318;
  --ring: #a83226;

  --titlebar-bg: #ebe6db;
  --titlebar-foreground: #1c1916;
  --titlebar-border: 1px solid #cfc5b3;
  --sidebar: #f1ede4;
  --sidebar-foreground: #201c18;
  --sidebar-muted-foreground: #6b6257;
  --sidebar-accent: #e5ded0;
  --sidebar-accent-foreground: #141210;
  --sidebar-border: #cfc5b3;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(23, 21, 19, 0.055);
  --theme-sidebar-selection: rgba(168, 50, 38, 0.09);
  --theme-sidebar-press: rgba(23, 21, 19, 0.11);

  --reader-background: #fcfaf6;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: rgba(102, 94, 83, 0.36);
}

/* 顶部菜单栏与侧栏：报刊网格分栏感 */
.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
  font-size: 12px;
  letter-spacing: 0.02em;
}
.application-menu [data-slot=menubar-trigger] {
  border-radius: 0;
  font-weight: 500;
}
.glass-sidebar {
  border-right: 1px solid var(--sidebar-border);
}
.glass-sidebar .nav-item.sidebar-search {
  border-radius: 0;
  border: 1px solid var(--border);
  background: var(--card);
}
.sidebar-search kbd,
kbd {
  border-radius: 0;
  border: 1px solid var(--border);
  background: var(--muted);
  font-family: var(--font-mono);
}
.nav-section-heading h2 {
  font-family: var(--font-display);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  border-bottom: 1px solid var(--border);
  padding-bottom: 4px;
}
.nav-item {
  border-radius: 0;
}
.nav-selected-surface {
  border-radius: 0;
  border-inline-start: 3px solid var(--primary);
  background: var(--theme-sidebar-selection);
}
.nav-item.is-current,
.nav-item[aria-current=page] {
  font-family: var(--font-display);
  font-weight: 700;
}
.nav-tree-row:has(.nav-item[aria-current=page]) {
  border-radius: 0;
  box-shadow: inset 3px 0 0 var(--primary);
}
.nav-count {
  font-family: var(--font-mono);
  font-size: 10px;
}

/* 工作区顶栏与刊物标题 */
.workspace-toolbar {
  border-bottom: 1px solid var(--border);
  background: var(--background);
}
.articles-heading h1,
.chat-header h1 {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.01em;
}

/* 瀑布流卡片与列表行：印刷版面框 */
.article-card {
  border-radius: 0;
  border: 1px solid var(--border);
  border-top: 2px solid var(--foreground);
  background: var(--card);
  transition: border-color 150ms ease, background-color 150ms ease;
}
.article-card:hover {
  border-top-color: var(--primary);
  border-color: var(--input);
  background: #ffffff;
}
.article-card .article-title,
.article-row .article-title {
  font-family: var(--font-display);
  font-weight: 650;
  letter-spacing: -0.005em;
}
.article-card:hover .article-title {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
.article-item:not(.is-read) .article-source::before {
  border-radius: 0;
  width: 5px;
  height: 5px;
}
.article-row {
  border-bottom: 1px solid var(--border);
}
.article-row.is-selected {
  background: var(--accent);
}
.article-row.is-selected::before {
  width: 3px;
  background: var(--primary);
}
.article-quick-actions {
  border-radius: 0;
  border: 1px solid var(--foreground);
  box-shadow: 2px 2px 0 rgba(23, 21, 19, 0.12);
}

/* 阅读器：社论长文排版 */
.reader-content article > h1 {
  font-family: var(--reader-font-override, var(--font-display));
  font-size: 2em;
  font-weight: 700;
  line-height: 1.3;
  padding-bottom: 14px;
  border-bottom: 2px solid var(--foreground);
  margin-bottom: 18px;
}
.reader-byline {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.03em;
}
.reader-prose {
  --article-link: #a83226;
  --article-code-bg: #f1ece2;
}
.reader-prose :where(h1, h2, h3) {
  font-family: var(--reader-font-override, var(--font-display));
}
.reader-prose blockquote {
  border-inline-start: 3px double var(--primary);
  background: transparent;
  padding: 0.5em 1.2em;
  font-family: var(--reader-font-override, var(--font-serif));
  color: var(--foreground);
}
.reader-prose pre,
.reader-code-block {
  border-radius: 0;
  border: 1px solid var(--border);
}
.reader-prose img {
  border-radius: 0;
  border: 1px solid var(--border);
}
.reader-drawer {
  border-left: 1px solid var(--foreground);
  box-shadow: -8px 0 24px rgba(23, 21, 19, 0.08);
}

/* 全套 shadcn/ui 控件：利落直角与清晰边框 */
[data-slot=button] {
  border-radius: 1px;
  letter-spacing: 0.01em;
}
[data-slot=button][data-variant=default] {
  border: 1px solid var(--primary);
}
[data-slot=button][data-variant=outline] {
  border-color: var(--input);
  background: var(--card);
}
[data-slot=button][data-variant=outline]:hover {
  border-color: var(--foreground);
  background: var(--muted);
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  border-radius: 0;
  border-color: var(--input);
  background: var(--card);
}
[data-slot=switch] {
  border-radius: 1px;
}
[data-slot=switch-thumb] {
  border-radius: 0;
}
[data-slot=checkbox] {
  border-radius: 0;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  border-radius: 0;
  border: 1px solid var(--border);
  background: var(--muted);
  padding: 2px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger] {
  border-radius: 0;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: var(--card);
  box-shadow: inset 0 -2px 0 var(--primary);
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  border-radius: 0;
  border: 1px solid var(--foreground);
  box-shadow: 0 10px 28px rgba(23, 21, 19, 0.14);
}
[data-slot=progress] {
  border-radius: 0;
}
::-webkit-scrollbar-thumb {
  border-radius: 0;
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 刊物 Editorial · 深色模式 */
:root {
  --font-display: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, Cambria, "Times New Roman", serif;
  --font-serif: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, Cambria, "Times New Roman", serif;
  --theme-radius-sm: 0px;
  --theme-radius-md: 1px;
  --theme-radius-lg: 2px;
  --theme-radius-xl: 2px;
  --radius: 2px;
  --card-radius: 0px;
  --nav-radius: 0px;
  --segmented-radius: 0px;
  --segmented-item-radius: 0px;
  --card-shadow: none;

  --background: #161412;
  --foreground: #ede7dd;
  --card: #1f1c19;
  --card-foreground: #ede7dd;
  --popover: #24201c;
  --popover-foreground: #ede7dd;
  --muted: #27231e;
  --muted-foreground: #a59a8c;
  --border: #3a342c;
  --input: #4f463c;
  --accent: #2f2a24;
  --accent-foreground: #f6f1e9;
  --primary: #e06b5c;
  --primary-foreground: #161412;
  --secondary: #2c2721;
  --secondary-foreground: #ede7dd;
  --unread-indicator: #e06b5c;
  --destructive: #f48679;
  --ring: #e06b5c;

  --titlebar-bg: #13110f;
  --titlebar-foreground: #e5dfd5;
  --titlebar-border: 1px solid #352f28;
  --sidebar: #1b1815;
  --sidebar-foreground: #e5dfd5;
  --sidebar-muted-foreground: #9c9183;
  --sidebar-accent: #2c2620;
  --sidebar-accent-foreground: #f7f2ea;
  --sidebar-border: #352f28;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(237, 231, 221, 0.06);
  --theme-sidebar-selection: rgba(224, 107, 92, 0.14);
  --theme-sidebar-press: rgba(237, 231, 221, 0.12);

  --reader-background: #181613;
  --glass-highlight: #574e43;
  --scrollbar-thumb: rgba(165, 154, 140, 0.38);
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
  font-size: 12px;
  letter-spacing: 0.02em;
}
.application-menu [data-slot=menubar-trigger] {
  border-radius: 0;
  font-weight: 500;
}
.glass-sidebar {
  border-right: 1px solid var(--sidebar-border);
}
.glass-sidebar .nav-item.sidebar-search {
  border-radius: 0;
  border: 1px solid var(--border);
  background: var(--card);
}
.sidebar-search kbd,
kbd {
  border-radius: 0;
  border: 1px solid var(--border);
  background: var(--muted);
  font-family: var(--font-mono);
}
.nav-section-heading h2 {
  font-family: var(--font-display);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  border-bottom: 1px solid var(--border);
  padding-bottom: 4px;
}
.nav-item {
  border-radius: 0;
}
.nav-selected-surface {
  border-radius: 0;
  border-inline-start: 3px solid var(--primary);
  background: var(--theme-sidebar-selection);
}
.nav-item.is-current,
.nav-item[aria-current=page] {
  font-family: var(--font-display);
  font-weight: 700;
}
.nav-tree-row:has(.nav-item[aria-current=page]) {
  border-radius: 0;
  box-shadow: inset 3px 0 0 var(--primary);
}
.nav-count {
  font-family: var(--font-mono);
  font-size: 10px;
}

.workspace-toolbar {
  border-bottom: 1px solid var(--border);
  background: var(--background);
}
.articles-heading h1,
.chat-header h1 {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.article-card {
  border-radius: 0;
  border: 1px solid var(--border);
  border-top: 2px solid #72675a;
  background: var(--card);
  transition: border-color 150ms ease, background-color 150ms ease;
}
.article-card:hover {
  border-top-color: var(--primary);
  border-color: var(--input);
  background: #25211d;
}
.article-card .article-title,
.article-row .article-title {
  font-family: var(--font-display);
  font-weight: 650;
}
.article-card:hover .article-title {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
.article-item:not(.is-read) .article-source::before {
  border-radius: 0;
  width: 5px;
  height: 5px;
}
.article-row {
  border-bottom: 1px solid var(--border);
}
.article-row.is-selected {
  background: var(--accent);
}
.article-row.is-selected::before {
  width: 3px;
  background: var(--primary);
}
.article-quick-actions {
  border-radius: 0;
  border: 1px solid var(--input);
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.45);
}

.reader-content article > h1 {
  font-family: var(--reader-font-override, var(--font-display));
  font-size: 2em;
  font-weight: 700;
  line-height: 1.3;
  padding-bottom: 14px;
  border-bottom: 2px solid #72675a;
  margin-bottom: 18px;
}
.reader-byline {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.03em;
}
.reader-prose {
  --article-link: #e58376;
  --article-code-bg: #24201c;
}
.reader-prose :where(h1, h2, h3) {
  font-family: var(--reader-font-override, var(--font-display));
}
.reader-prose blockquote {
  border-inline-start: 3px double var(--primary);
  background: transparent;
  padding: 0.5em 1.2em;
  font-family: var(--reader-font-override, var(--font-serif));
  color: var(--foreground);
}
.reader-prose pre,
.reader-code-block {
  border-radius: 0;
  border: 1px solid var(--border);
}
.reader-prose img {
  border-radius: 0;
  border: 1px solid var(--border);
}
.reader-drawer {
  border-left: 1px solid var(--input);
  box-shadow: -8px 0 28px rgba(0, 0, 0, 0.4);
}

[data-slot=button] {
  border-radius: 1px;
  letter-spacing: 0.01em;
}
[data-slot=button][data-variant=default] {
  border: 1px solid var(--primary);
}
[data-slot=button][data-variant=outline] {
  border-color: var(--input);
  background: var(--card);
}
[data-slot=button][data-variant=outline]:hover {
  border-color: var(--foreground);
  background: var(--muted);
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  border-radius: 0;
  border-color: var(--input);
  background: var(--card);
}
[data-slot=switch] {
  border-radius: 1px;
}
[data-slot=switch-thumb] {
  border-radius: 0;
}
[data-slot=checkbox] {
  border-radius: 0;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  border-radius: 0;
  border: 1px solid var(--border);
  background: var(--muted);
  padding: 2px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger] {
  border-radius: 0;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: var(--card);
  box-shadow: inset 0 -2px 0 var(--primary);
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  border-radius: 0;
  border: 1px solid var(--input);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
}
[data-slot=progress] {
  border-radius: 0;
}
::-webkit-scrollbar-thumb {
  border-radius: 0;
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 刊物（Editorial）

以瑞士国际主义网格与经典纸质杂志社论为灵感，彻底去除圆角胶囊与浮夸投影，回归印刷级的结构秩序。

## 设计亮点

- **零圆角网格结构**：顶部菜单栏、侧栏、瀑布流卡片、表单控件与弹窗均采用利落直角与清晰 1px 分栏线。
- **衬线刊头混排**：工作区标题、文章卡片标题与阅读器正文标题采用衬线体，正文保持易读无衬线，元信息采用等宽数字对齐。
- **朱砂印刷印记**：侧栏选中态改为左侧 3px 朱砂实线，未读标记为印刷小方块，阅读器引用块为双线社论样式。`,revision:`demo-editorial`},{id:`builtin:porcelain`,name:`瓷韵`,description:`精工骨瓷微雕质感：1px 顶部高光描边、双层微距柔影与温润青瓷色阶。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f5f7f9`,sidebar:`#eef1f5`,foreground:`#1d242e`,primary:`#2f6b7d`,titlebar:`#e9edf2`,card:`#ffffff`,border:`#dbe2ea`,radius:`10px`,borderWidth:`1px`,shadow:`0 2px 8px rgba(29, 36, 46, 0.06), inset 0 1px 0 #ffffff`,style:`default`},dark:{background:`#161a20`,sidebar:`#1b2028`,foreground:`#e8eef5`,primary:`#7ac2d6`,titlebar:`#13171d`,card:`#202630`,border:`#303947`,radius:`10px`,borderWidth:`1px`,shadow:`0 4px 14px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255,255,255,0.06)`,style:`default`}},codeTheme:{light:`base16/atelier-lakeside-light`,dark:`base16/atelier-lakeside`},lightCss:`/* 瓷韵 Porcelain · 浅色模式 */
:root {
  --theme-radius-sm: 6px;
  --theme-radius-md: 8px;
  --theme-radius-lg: 10px;
  --theme-radius-xl: 14px;
  --radius: 10px;
  --card-radius: 12px;
  --nav-radius: 9px;
  --segmented-radius: 10px;
  --segmented-item-radius: 8px;
  --card-shadow: 0 1px 2px rgba(20, 30, 46, 0.04), 0 6px 16px -6px rgba(20, 30, 46, 0.08), inset 0 1px 0 #ffffff;

  --background: #f5f7f9;
  --foreground: #1d242e;
  --card: #ffffff;
  --card-foreground: #1d242e;
  --popover: #fcfdfe;
  --popover-foreground: #1d242e;
  --muted: #e9eef3;
  --muted-foreground: #5e6c7e;
  --border: #d8e0e8;
  --input: #c6d1dc;
  --accent: #e5ecf2;
  --accent-foreground: #161d26;
  --primary: #2f6b7d;
  --primary-foreground: #ffffff;
  --secondary: #e8eef4;
  --secondary-foreground: #1d242e;
  --unread-indicator: #377c91;
  --destructive: #c43c44;
  --ring: #4e8fa3;

  --titlebar-bg: linear-gradient(180deg, #eff3f7 0%, #e7ecf2 100%);
  --titlebar-foreground: #202833;
  --titlebar-border: 1px solid #d4dde6;
  --sidebar: #eef1f5;
  --sidebar-foreground: #232b36;
  --sidebar-muted-foreground: #5d6a7b;
  --sidebar-accent: #ffffff;
  --sidebar-accent-foreground: #1d242e;
  --sidebar-border: #d8e0e8;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.58);
  --theme-sidebar-selection: #ffffff;
  --theme-sidebar-press: rgba(47, 107, 125, 0.12);

  --reader-background: #fafcfd;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: rgba(94, 108, 126, 0.35);
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85);
}
.glass-sidebar {
  box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.7);
}
.glass-sidebar .nav-item.sidebar-search {
  background: linear-gradient(180deg, #ffffff 0%, #f7f9fb 100%);
  border: 1px solid var(--border);
  box-shadow: 0 1px 2px rgba(20, 30, 46, 0.04), inset 0 1px 0 #ffffff;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: linear-gradient(180deg, #ffffff 0%, #f7fafc 100%);
  border: 1px solid rgba(216, 224, 232, 0.9);
  box-shadow: 0 2px 6px -2px rgba(20, 30, 46, 0.09), inset 0 1px 0 #ffffff;
}
.article-card {
  background: linear-gradient(180deg, #ffffff 0%, #fcfdfe 100%);
  border: 1px solid var(--border);
  box-shadow: var(--card-shadow);
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}
.article-card:hover {
  transform: translateY(-1px);
  border-color: #b7c8d6;
  box-shadow: 0 8px 22px -6px rgba(29, 36, 46, 0.12), inset 0 1px 0 #ffffff;
}
[data-slot=button][data-variant=default] {
  background: linear-gradient(180deg, #387a8e 0%, #2b6273 100%);
  box-shadow: 0 2px 6px rgba(47, 107, 125, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.28);
}
[data-slot=button][data-variant=outline] {
  background: linear-gradient(180deg, #ffffff 0%, #f4f7fa 100%);
  box-shadow: 0 1px 2px rgba(20, 30, 46, 0.05), inset 0 1px 0 #ffffff;
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #ffffff;
  box-shadow: inset 0 1px 2px rgba(20, 30, 46, 0.04);
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content] {
  border: 1px solid var(--border);
  box-shadow: 0 16px 40px -10px rgba(20, 30, 46, 0.16), inset 0 1px 0 #ffffff;
}`,darkCss:`/* 瓷韵 Porcelain · 深色模式 */
:root {
  --theme-radius-sm: 6px;
  --theme-radius-md: 8px;
  --theme-radius-lg: 10px;
  --theme-radius-xl: 14px;
  --radius: 10px;
  --card-radius: 12px;
  --nav-radius: 9px;
  --segmented-radius: 10px;
  --segmented-item-radius: 8px;
  --card-shadow: 0 6px 20px -6px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.07);

  --background: #161a20;
  --foreground: #e8eef5;
  --card: #202630;
  --card-foreground: #e8eef5;
  --popover: #242b36;
  --popover-foreground: #e8eef5;
  --muted: #242b35;
  --muted-foreground: #96a4b8;
  --border: #313a48;
  --input: #424e60;
  --accent: #293240;
  --accent-foreground: #f4f8fc;
  --primary: #7ac2d6;
  --primary-foreground: #101d22;
  --secondary: #28313e;
  --secondary-foreground: #e8eef5;
  --unread-indicator: #7ac2d6;
  --destructive: #f0848a;
  --ring: #7ac2d6;

  --titlebar-bg: linear-gradient(180deg, #1b2028 0%, #151920 100%);
  --titlebar-foreground: #e4ebf2;
  --titlebar-border: 1px solid #2b3340;
  --sidebar: #1b2028;
  --sidebar-foreground: #e4ebf2;
  --sidebar-muted-foreground: #8f9db0;
  --sidebar-accent: #272f3b;
  --sidebar-accent-foreground: #f6faff;
  --sidebar-border: #2c3542;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.06);
  --theme-sidebar-selection: #272f3b;
  --theme-sidebar-press: rgba(122, 194, 214, 0.18);

  --reader-background: #181d24;
  --glass-highlight: #5a6a80;
  --scrollbar-thumb: rgba(150, 164, 184, 0.36);
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: linear-gradient(180deg, #2b3442 0%, #242c38 100%);
  border: 1px solid rgba(122, 194, 214, 0.2);
  box-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
.article-card {
  background: linear-gradient(180deg, #232a35 0%, #1e242e 100%);
  border: 1px solid var(--border);
  box-shadow: var(--card-shadow);
}
.article-card:hover {
  border-color: rgba(122, 194, 214, 0.45);
}
[data-slot=button][data-variant=default] {
  background: linear-gradient(180deg, #88cfe3 0%, #6cb5ca 100%);
  box-shadow: 0 3px 10px rgba(122, 194, 214, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.45);
}
[data-slot=button][data-variant=outline] {
  background: linear-gradient(180deg, #262e3a 0%, #202731 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content] {
  border: 1px solid var(--border);
  box-shadow: 0 20px 48px -10px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.08);
}`,readme:`# 瓷韵（Porcelain）

精工骨瓷微雕美学：每一处卡片、按钮与浮层均配 1px 顶部高光与微距双层柔影，细腻克制、耐看精致。`,revision:`demo-porcelain`},{id:`builtin:paper-craft`,name:`纸境`,description:`棉质再生纸与物理叠层工艺：离线纸张肌理、书脊装订侧栏与裁切卡纸叠影。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f2ece1`,sidebar:`#e6decf`,foreground:`#2c261f`,primary:`#38634a`,titlebar:`#dfd6c4`,card:`#faf6ee`,border:`#cfc3ae`,radius:`4px`,borderWidth:`1px`,shadow:`0 3px 0 #d9ceb8, 0 4px 10px rgba(44, 38, 31, 0.08)`,style:`atelier`},dark:{background:`#1b1917`,sidebar:`#23201d`,foreground:`#e8e1d6`,primary:`#8cb89d`,titlebar:`#161412`,card:`#282420`,border:`#3f3830`,radius:`4px`,borderWidth:`1px`,shadow:`0 3px 0 #12100e, 0 6px 14px rgba(0, 0, 0, 0.42)`,style:`atelier`}},codeTheme:{light:`base16/atelier-forest-light`,dark:`base16/atelier-forest`},lightCss:`/* 纸境 Paper Craft · 浅色模式 */
:root {
  --font-serif: "Songti SC", "Noto Serif SC", Georgia, serif;
  --theme-radius-sm: 3px;
  --theme-radius-md: 4px;
  --theme-radius-lg: 5px;
  --theme-radius-xl: 6px;
  --radius: 5px;
  --card-radius: 4px;
  --nav-radius: 4px;
  --segmented-radius: 5px;
  --segmented-item-radius: 3px;
  --card-shadow: 0 2px 0 #d9ceb8, 0 5px 14px -4px rgba(44, 38, 31, 0.12);

  --background: #f2ece1;
  --foreground: #2c261f;
  --card: #faf6ee;
  --card-foreground: #2c261f;
  --popover: #f8f3e8;
  --popover-foreground: #2c261f;
  --muted: #e6decf;
  --muted-foreground: #6b5f50;
  --border: #cfc3ae;
  --input: #bfb199;
  --accent: #e4dac7;
  --accent-foreground: #241f19;
  --primary: #38634a;
  --primary-foreground: #faf6ee;
  --secondary: #e5dccb;
  --secondary-foreground: #2c261f;
  --unread-indicator: #38634a;
  --destructive: #b43e34;
  --ring: #4e8063;

  --titlebar-bg: #dfd6c4;
  --titlebar-foreground: #2c261f;
  --titlebar-border: 1px solid #c4b79f;
  --sidebar: #e6decf;
  --sidebar-foreground: #2e2720;
  --sidebar-muted-foreground: #695d4e;
  --sidebar-accent: #faf6ee;
  --sidebar-accent-foreground: #244733;
  --sidebar-border: #c4b79f;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(44, 38, 31, 0.055);
  --theme-sidebar-selection: #faf6ee;
  --theme-sidebar-press: rgba(44, 38, 31, 0.11);

  --reader-background: #f5efe4;
  --glass-highlight: #fffdf7;
  --scrollbar-thumb: rgba(107, 95, 80, 0.36);
}

.reading-workspace,
.article-pane,
.reader-pane,
.glass-sidebar {
  background-image: url("./images/cotton-paper.svg");
  background-repeat: repeat;
  background-size: 180px 180px;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
}
.glass-sidebar {
  box-shadow: inset -8px 0 14px -10px rgba(44, 38, 31, 0.22);
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: #faf6ee;
  border: 1px solid #cbbda4;
  box-shadow: 0 2px 0 #d5c9b2;
}
.article-card {
  background: var(--card);
  border: 1px solid #d4c8b2;
  box-shadow: var(--card-shadow);
  transition: transform 160ms ease, box-shadow 160ms ease;
}
.article-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 0 #d4c8b2, 0 10px 22px -6px rgba(44, 38, 31, 0.16);
}
.reader-content article {
  background: #fdfaf3;
  padding: clamp(24px, 4vw, 40px);
  border: 1px solid #d8ccb7;
  box-shadow: 0 3px 0 #dfd4bf, 0 8px 24px -8px rgba(44, 38, 31, 0.12);
}
.reader-prose {
  --article-link: #38634a;
  --article-code-bg: #ece4d5;
  font-family: var(--font-serif);
}
.reader-prose blockquote {
  background: #f4ebd8;
  border: 1px solid #d7c9ae;
  border-inline-start: 4px solid #38634a;
  box-shadow: 0 2px 0 #ddd1ba;
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #fdfaf3;
  box-shadow: inset 0 1px 3px rgba(44, 38, 31, 0.08);
}`,darkCss:`/* 纸境 Paper Craft · 深色模式（暗房黑卡纸） */
:root {
  --font-serif: "Songti SC", "Noto Serif SC", Georgia, serif;
  --theme-radius-sm: 3px;
  --theme-radius-md: 4px;
  --theme-radius-lg: 5px;
  --theme-radius-xl: 6px;
  --radius: 5px;
  --card-radius: 4px;
  --nav-radius: 4px;
  --segmented-radius: 5px;
  --segmented-item-radius: 3px;
  --card-shadow: 0 2px 0 #100e0d, 0 6px 16px -4px rgba(0, 0, 0, 0.45);

  --background: #1b1917;
  --foreground: #e8e1d6;
  --card: #27231f;
  --card-foreground: #e8e1d6;
  --popover: #2d2823;
  --popover-foreground: #e8e1d6;
  --muted: #292521;
  --muted-foreground: #a59a8c;
  --border: #3f3830;
  --input: #52493f;
  --accent: #332d27;
  --accent-foreground: #f4eee4;
  --primary: #8cb89d;
  --primary-foreground: #141f18;
  --secondary: #312c26;
  --secondary-foreground: #e8e1d6;
  --unread-indicator: #8cb89d;
  --destructive: #eb857b;
  --ring: #8cb89d;

  --titlebar-bg: #151311;
  --titlebar-foreground: #e3dcd0;
  --titlebar-border: 1px solid #363029;
  --sidebar: #221f1c;
  --sidebar-foreground: #e3dcd0;
  --sidebar-muted-foreground: #9d9284;
  --sidebar-accent: #312b25;
  --sidebar-accent-foreground: #b2dfc3;
  --sidebar-border: #363029;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(232, 225, 214, 0.06);
  --theme-sidebar-selection: #312b25;
  --theme-sidebar-press: rgba(232, 225, 214, 0.12);

  --reader-background: #1d1a18;
  --glass-highlight: #574e44;
  --scrollbar-thumb: rgba(165, 154, 140, 0.36);
}

.reading-workspace,
.article-pane,
.reader-pane,
.glass-sidebar {
  background-image: url("./images/cotton-paper.svg");
  background-repeat: repeat;
  background-size: 180px 180px;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
}
.glass-sidebar {
  box-shadow: inset -8px 0 14px -10px rgba(0, 0, 0, 0.55);
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: #312b25;
  border: 1px solid #4d443a;
  box-shadow: 0 2px 0 #12100e;
}
.article-card {
  background: var(--card);
  border: 1px solid var(--border);
  box-shadow: var(--card-shadow);
}
.reader-content article {
  background: #24201c;
  padding: clamp(24px, 4vw, 40px);
  border: 1px solid var(--border);
  box-shadow: 0 3px 0 #110f0d, 0 8px 24px -8px rgba(0, 0, 0, 0.5);
}
.reader-prose {
  --article-link: #8cb89d;
  --article-code-bg: #2c2722;
  font-family: var(--font-serif);
}
.reader-prose blockquote {
  background: #2b2621;
  border: 1px solid #463e35;
  border-inline-start: 4px solid #8cb89d;
}`,readme:`# 纸境（Paper Craft）

围绕“纸”的物理形态打造的阅读空间：离线棉质再生纸肌理、书脊装订侧栏、带厚度叠影的裁切卡纸与压凹输入框。`,revision:`demo-paper-craft`},{id:`builtin:fresh-breeze`,name:`晴岚`,description:`日系空气感小清新：海盐薄荷白与晴空蓝绿，圆润轻盈的低焦虑阅读界面。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f3faf8`,sidebar:`#e6f4f0`,foreground:`#1b332e`,primary:`#1e856d`,titlebar:`#dff0eb`,card:`#ffffff`,border:`#cde5de`,radius:`14px`,borderWidth:`1px`,shadow:`0 4px 14px rgba(30, 133, 109, 0.08)`,style:`glass`},dark:{background:`#122120`,sidebar:`#162a28`,foreground:`#e4f5f0`,primary:`#66d1b6`,titlebar:`#0f1c1b`,card:`#192f2d`,border:`#284744`,radius:`14px`,borderWidth:`1px`,shadow:`0 6px 18px rgba(4, 16, 15, 0.42)`,style:`glass`}},codeTheme:{light:`base16/atelier-forest-light`,dark:`base16/atelier-lakeside`},lightCss:`/* 晴岚 Fresh Breeze · 浅色模式（小清新） */
:root {
  --theme-radius-sm: 8px;
  --theme-radius-md: 10px;
  --theme-radius-lg: 14px;
  --theme-radius-xl: 18px;
  --radius: 14px;
  --card-radius: 16px;
  --nav-radius: 999px;
  --segmented-radius: 999px;
  --segmented-item-radius: 999px;
  --card-shadow: 0 4px 16px -6px rgba(30, 133, 109, 0.12);

  --background: #f3faf8;
  --foreground: #1b332e;
  --card: #ffffff;
  --card-foreground: #1b332e;
  --popover: #f9fdfc;
  --popover-foreground: #1b332e;
  --muted: #e3f2ee;
  --muted-foreground: #4c7068;
  --border: #cde5de;
  --input: #b5d8ce;
  --accent: #d8efe8;
  --accent-foreground: #142a25;
  --primary: #1e856d;
  --primary-foreground: #ffffff;
  --secondary: #ddf1eb;
  --secondary-foreground: #1b332e;
  --unread-indicator: #1ea686;
  --destructive: #d44d5c;
  --ring: #38a88d;

  --titlebar-bg: linear-gradient(90deg, #e0f2ed 0%, #e4f2f9 100%);
  --titlebar-foreground: #1b332e;
  --titlebar-border: 1px solid #cce3dc;
  --sidebar: linear-gradient(180deg, #e7f5f1 0%, #ebf4fa 100%);
  --sidebar-foreground: #1e3832;
  --sidebar-muted-foreground: #50756c;
  --sidebar-accent: #ffffff;
  --sidebar-accent-foreground: #176b57;
  --sidebar-border: #cde5de;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.65);
  --theme-sidebar-selection: #ffffff;
  --theme-sidebar-press: rgba(30, 133, 109, 0.12);

  --reader-background: #f9fdfc;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: rgba(30, 133, 109, 0.28);
}

.reading-workspace,
.article-pane {
  background:
    radial-gradient(500px 300px at 12% 0%, rgba(56, 189, 160, 0.09), transparent 70%),
    radial-gradient(460px 300px at 90% 8%, rgba(96, 185, 240, 0.09), transparent 70%),
    var(--background);
}
.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: #ffffff;
  box-shadow: 0 3px 10px -2px rgba(30, 133, 109, 0.14);
}
.article-card {
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid #d4eae4;
  box-shadow: var(--card-shadow);
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}
.article-card:hover {
  transform: translateY(-2px);
  border-color: #7cc9b6;
  box-shadow: 0 10px 24px -8px rgba(30, 133, 109, 0.2);
}
.reader-prose {
  --article-link: #1e856d;
  --article-code-bg: #e8f5f1;
}
.reader-prose blockquote {
  border-radius: 12px;
  border-inline-start: 4px solid #38a88d;
  background: #edf8f5;
}
[data-slot=button] {
  border-radius: 999px;
}
[data-slot=button][data-variant=default] {
  background: linear-gradient(135deg, #1e856d 0%, #2a9d8f 100%);
}
[data-slot=progress-indicator] {
  background: linear-gradient(90deg, #1e856d, #4fc3b5);
}`,darkCss:`/* 晴岚 Fresh Breeze · 深色模式（夏夜湖蓝） */
:root {
  --theme-radius-sm: 8px;
  --theme-radius-md: 10px;
  --theme-radius-lg: 14px;
  --theme-radius-xl: 18px;
  --radius: 14px;
  --card-radius: 16px;
  --nav-radius: 999px;
  --segmented-radius: 999px;
  --segmented-item-radius: 999px;
  --card-shadow: 0 6px 20px -6px rgba(4, 16, 15, 0.45);

  --background: #122120;
  --foreground: #e4f5f0;
  --card: #192f2d;
  --card-foreground: #e4f5f0;
  --popover: #1d3633;
  --popover-foreground: #e4f5f0;
  --muted: #1b3330;
  --muted-foreground: #8fb8ae;
  --border: #284744;
  --input: #345c58;
  --accent: #213e3b;
  --accent-foreground: #f2fffb;
  --primary: #66d1b6;
  --primary-foreground: #0c211c;
  --secondary: #1f3b38;
  --secondary-foreground: #e4f5f0;
  --unread-indicator: #66d1b6;
  --destructive: #f48692;
  --ring: #66d1b6;

  --titlebar-bg: linear-gradient(90deg, #0f1d1c 0%, #112228 100%);
  --titlebar-foreground: #ddf2ec;
  --titlebar-border: 1px solid #24403d;
  --sidebar: linear-gradient(180deg, #162a28 0%, #14272d 100%);
  --sidebar-foreground: #ddf2ec;
  --sidebar-muted-foreground: #89b3a9;
  --sidebar-accent: rgba(102, 209, 182, 0.18);
  --sidebar-accent-foreground: #b8ffed;
  --sidebar-border: #254340;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(102, 209, 182, 0.09);
  --theme-sidebar-selection: rgba(102, 209, 182, 0.18);
  --theme-sidebar-press: rgba(102, 209, 182, 0.26);

  --reader-background: #142524;
  --glass-highlight: #529c8b;
  --scrollbar-thumb: rgba(102, 209, 182, 0.34);
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: var(--titlebar-border);
}
.article-card {
  background: var(--card);
  border: 1px solid var(--border);
  box-shadow: var(--card-shadow);
}
.article-card:hover {
  border-color: rgba(102, 209, 182, 0.5);
}
.reader-prose {
  --article-link: #66d1b6;
  --article-code-bg: #1e3835;
}
.reader-prose blockquote {
  border-radius: 12px;
  border-inline-start: 4px solid #66d1b6;
  background: rgba(102, 209, 182, 0.08);
}
[data-slot=button] {
  border-radius: 999px;
}`,readme:`# 晴岚（Fresh Breeze）

日系空气感小清新风格：浅色为海盐薄荷与晴空微晕，深色为舒缓夏夜湖蓝，全胶囊轻盈控件带来零压迫的清爽阅读体验。`,revision:`demo-fresh-breeze`},{id:`builtin:bauhaus`,name:`包豪斯`,description:`包豪斯现代主义构成：克制暖白底面与红黄蓝原色点线面，干脆几何网格秩序。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f7f5f0`,sidebar:`#efece4`,foreground:`#151515`,primary:`#1d4ed8`,titlebar:`#e9e5dc`,card:`#ffffff`,border:`#1f1f1f`,radius:`0px`,borderWidth:`1.5px`,shadow:`none`,style:`editorial`},dark:{background:`#16171a`,sidebar:`#1c1e22`,foreground:`#f3f1ec`,primary:`#60a5fa`,titlebar:`#111215`,card:`#202227`,border:`#3c404a`,radius:`0px`,borderWidth:`1.5px`,shadow:`none`,style:`editorial`}},codeTheme:{light:`stackoverflow-light`,dark:`tokyo-night-dark`},lightCss:`/* 包豪斯 Bauhaus · 浅色模式 */
:root {
  --theme-radius-sm: 0px;
  --theme-radius-md: 0px;
  --theme-radius-lg: 0px;
  --theme-radius-xl: 0px;
  --radius: 0px;
  --card-radius: 0px;
  --nav-radius: 0px;
  --segmented-radius: 0px;
  --segmented-item-radius: 0px;
  --card-shadow: none;

  --bauhaus-red: #d93829;
  --bauhaus-yellow: #eab308;
  --bauhaus-blue: #1d4ed8;

  --background: #f7f5f0;
  --foreground: #151515;
  --card: #ffffff;
  --card-foreground: #151515;
  --popover: #ffffff;
  --popover-foreground: #151515;
  --muted: #ece8df;
  --muted-foreground: #54524d;
  --border: #2b2b2b;
  --input: #2b2b2b;
  --accent: #f2e8b8;
  --accent-foreground: #151515;
  --primary: #1d4ed8;
  --primary-foreground: #ffffff;
  --secondary: #ece8df;
  --secondary-foreground: #151515;
  --unread-indicator: #d93829;
  --destructive: #d93829;
  --ring: #1d4ed8;

  --titlebar-bg: #efece4;
  --titlebar-foreground: #151515;
  --titlebar-border: 2px solid #151515;
  --sidebar: #efece4;
  --sidebar-foreground: #151515;
  --sidebar-muted-foreground: #54524d;
  --sidebar-accent: #eab308;
  --sidebar-accent-foreground: #151515;
  --sidebar-border: #151515;
  --sidebar-border-width: 1.5px;
  --theme-sidebar-hover: rgba(21, 21, 21, 0.07);
  --theme-sidebar-selection: #facc15;
  --theme-sidebar-press: #eab308;

  --reader-background: #fbf9f5;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #1d4ed8;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 2px solid #151515;
  background-image: linear-gradient(90deg, #d93829 0 10px, #eab308 10px 20px, #1d4ed8 20px 30px, transparent 30px);
}
.glass-sidebar {
  border-right: 1.5px solid #151515;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: #facc15;
  border-inline-start: 4px solid #d93829;
}
.workspace-toolbar {
  border-bottom: 1.5px solid #151515;
}
.article-card {
  border: 1.5px solid #1f1f1f;
  background: #ffffff;
  position: relative;
}
.article-card::before {
  content: '';
  display: block;
  height: 4px;
  background: linear-gradient(90deg, #1d4ed8 0 65%, #eab308 65% 85%, #d93829 85% 100%);
}
.article-card:hover {
  border-color: #1d4ed8;
}
.article-item:not(.is-read) .article-source::before {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #d93829;
}
.reader-prose {
  --article-link: #1d4ed8;
  --article-code-bg: #ece8df;
}
.reader-prose blockquote {
  border-inline-start: 5px solid #eab308;
  background: #f5f2ea;
}
[data-slot=button] {
  border-radius: 0;
  font-weight: 600;
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger],
[data-slot=dialog-content],
[data-slot=popover-content],
[data-slot=tabs-list],
[data-slot=tabs-trigger],
.chat-composer-form,
.inline-chat-floating,
.selection-toolbar {
  border-radius: 0;
  border: 1.5px solid #1f1f1f;
}`,darkCss:`/* 包豪斯 Bauhaus · 深色模式 */
:root {
  --theme-radius-sm: 0px;
  --theme-radius-md: 0px;
  --theme-radius-lg: 0px;
  --theme-radius-xl: 0px;
  --radius: 0px;
  --card-radius: 0px;
  --nav-radius: 0px;
  --segmented-radius: 0px;
  --segmented-item-radius: 0px;
  --card-shadow: none;

  --background: #151619;
  --foreground: #f3f1ec;
  --card: #1d1f24;
  --card-foreground: #f3f1ec;
  --popover: #22252b;
  --popover-foreground: #f3f1ec;
  --muted: #24272e;
  --muted-foreground: #a2a5ae;
  --border: #3d414b;
  --input: #525763;
  --accent: #2a2e38;
  --accent-foreground: #ffffff;
  --primary: #60a5fa;
  --primary-foreground: #0c1726;
  --secondary: #262a33;
  --secondary-foreground: #f3f1ec;
  --unread-indicator: #ef4444;
  --destructive: #f87171;
  --ring: #60a5fa;

  --titlebar-bg: #101114;
  --titlebar-foreground: #f0eee9;
  --titlebar-border: 2px solid #3d414b;
  --sidebar: #1a1c20;
  --sidebar-foreground: #f0eee9;
  --sidebar-muted-foreground: #9ca0a9;
  --sidebar-accent: rgba(96, 165, 250, 0.2);
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #3d414b;
  --sidebar-border-width: 1.5px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.07);
  --theme-sidebar-selection: rgba(96, 165, 250, 0.2);
  --theme-sidebar-press: rgba(96, 165, 250, 0.3);

  --reader-background: #17191d;
  --glass-highlight: #525763;
  --scrollbar-thumb: #60a5fa;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 2px solid #3d414b;
  background-image: linear-gradient(90deg, #ef4444 0 10px, #facc15 10px 20px, #3b82f6 20px 30px, transparent 30px);
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]) {
  background: rgba(96, 165, 250, 0.18);
  border-inline-start: 4px solid #facc15;
}
.article-card {
  border: 1.5px solid var(--border);
  background: var(--card);
}
.article-card::before {
  content: '';
  display: block;
  height: 4px;
  background: linear-gradient(90deg, #3b82f6 0 65%, #facc15 65% 85%, #ef4444 85% 100%);
}
.article-card:hover {
  border-color: #60a5fa;
}
.reader-prose {
  --article-link: #60a5fa;
  --article-code-bg: #23262d;
}
.reader-prose blockquote {
  border-inline-start: 5px solid #facc15;
  background: #202329;
}
[data-slot=button],
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger],
[data-slot=dialog-content],
[data-slot=popover-content],
[data-slot=tabs-list],
[data-slot=tabs-trigger],
.chat-composer-form,
.inline-chat-floating,
.selection-toolbar {
  border-radius: 0;
}`,readme:`# 包豪斯（Bauhaus）

现代主义几何构成风格：利落直角网格搭配精准克制的红黄蓝三原色结构装饰，秩序感极强。`,revision:`demo-bauhaus`},{id:`builtin:retro-os`,name:`复古风`,description:`90 年代经典图形工作站美学：灰阶面板、立体 3D 凹凸斜角、海军蓝渐变顶栏与机械按压反馈。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#e4e0d8`,sidebar:`#d4d0c8`,foreground:`#111111`,primary:`#0a246a`,titlebar:`#0a246a`,card:`#f4f2ec`,border:`#808080`,radius:`0px`,borderWidth:`1px`,shadow:`inset 1px 1px 0 #ffffff, inset -1px -1px 0 #808080`,style:`retro`},dark:{background:`#232830`,sidebar:`#2b313c`,foreground:`#e8ecf2`,primary:`#2f6db0`,titlebar:`#1d426c`,card:`#2d333f`,border:`#12151a`,radius:`0px`,borderWidth:`1px`,shadow:`inset 1px 1px 0 #464f60, inset -1px -1px 0 #14181f`,style:`retro`}},codeTheme:{light:`github`,dark:`nord`},lightCss:`/* 复古风 Retro OS · 浅色模式（全组件 3D 立体斜角） */
:root {
  --font-sans: "Tahoma", "Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif;
  --theme-radius-sm: 0px;
  --theme-radius-md: 0px;
  --theme-radius-lg: 0px;
  --theme-radius-xl: 0px;
  --radius: 0px;
  --card-radius: 0px;
  --nav-radius: 0px;
  --segmented-radius: 0px;
  --segmented-item-radius: 0px;
  --card-shadow: inset 1px 1px 0 #ffffff, inset -1px -1px 0 #808080, 1px 1px 0 #404040;

  --retro-face: #d4d0c8;
  --retro-face-active: #e6e2da;
  --bevel-raised: inset 1px 1px 0 #ffffff, inset -1px -1px 0 #404040, inset 2px 2px 0 #ece9e2, inset -2px -2px 0 #808080;
  --bevel-sunken: inset 1px 1px 0 #404040, inset -1px -1px 0 #ffffff, inset 2px 2px 0 #808080, inset -2px -2px 0 #dfdfdf;
  --bevel-thin: inset 1px 1px 0 #ffffff, inset -1px -1px 0 #808080;

  --background: #d4d0c8;
  --foreground: #111111;
  --card: #f6f5f0;
  --card-foreground: #111111;
  --popover: #d4d0c8;
  --popover-foreground: #111111;
  --muted: #d4d0c8;
  --muted-foreground: #4c4a46;
  --border: #808080;
  --input: #808080;
  --accent: #0a246a;
  --accent-foreground: #ffffff;
  --primary: #0a246a;
  --primary-foreground: #ffffff;
  --secondary: #d4d0c8;
  --secondary-foreground: #111111;
  --unread-indicator: #0a246a;
  --destructive: #a61c1c;
  --ring: #0a246a;

  --titlebar-bg: linear-gradient(90deg, #0a246a 0%, #2a62b5 100%);
  --titlebar-foreground: #ffffff;
  --titlebar-window-control-foreground: #111111;
  --titlebar-border: 1px solid #404040;
  --sidebar: #d4d0c8;
  --sidebar-foreground: #111111;
  --sidebar-muted-foreground: #4c4a46;
  --sidebar-accent: #0a246a;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #808080;
  --sidebar-border-width: 2px;
  --theme-sidebar-hover: rgba(10, 36, 106, 0.14);
  --theme-sidebar-selection: #0a246a;
  --theme-sidebar-press: #061848;

  --reader-background: #ffffff;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #d4d0c8;
}

/* 彻底清除所有现代圆角 */
*,
*::before,
*::after {
  border-radius: 0 !important;
}

/* 经典海军蓝渐变顶栏与立体控制按钮 */
.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 2px solid #404040;
}
.application-menu [data-slot=menubar-trigger] {
  color: #ffffff;
  font-weight: 500;
}
.application-menu [data-slot=menubar-trigger]:hover,
.application-menu [data-slot=menubar-trigger][data-state=open] {
  background: rgba(255, 255, 255, 0.2);
  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.5), inset -1px -1px 0 rgba(0, 0, 0, 0.35);
}
.window-controls button {
  background: var(--retro-face) !important;
  color: #111111 !important;
  box-shadow: var(--bevel-raised);
  margin: 3px 2px;
  width: 26px;
  min-height: 24px;
  height: auto;
}
.window-controls button:active {
  box-shadow: var(--bevel-sunken);
}

/* 侧栏：经典灰面板 + 内凹搜索框 + 选中/按压反色纯白文字 */
.glass-sidebar {
  background: var(--sidebar);
  box-shadow: inset -1px 0 0 #404040, inset -2px 0 0 #808080, inset 1px 0 0 #ffffff;
}
.glass-sidebar .nav-item.sidebar-search {
  background: #ffffff !important;
  color: #4c4a46 !important;
  border: 0;
  box-shadow: var(--bevel-sunken);
}
.sidebar-search kbd,
kbd {
  background: var(--retro-face);
  color: #111111;
  border: 0;
  box-shadow: var(--bevel-thin);
}
.nav-selected-surface {
  background: #0a246a;
}
.nav-item.is-current,
.nav-item[aria-current=page],
.nav-item:active,
.settings-workspace-nav button[aria-current=page],
.settings-workspace-nav button:active,
.settings-nav button[aria-pressed=true],
.settings-nav button:active,
.chat-sidebar-row:has(> button[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) > button,
.chat-sidebar-row:has(> button:active),
.chat-sidebar-row:has(> button:active) > button,
.nav-tree-row:has(.nav-item[aria-current=page]),
.nav-tree-row:has(.nav-item[aria-current=page]) > button,
.nav-tree-row:has(> button:active),
.nav-tree-row:has(> button:active) > button {
  color: #ffffff !important;
}
.nav-item.is-current :is(svg, .animated-glyph, .nav-count),
.nav-item[aria-current=page] :is(svg, .animated-glyph, .nav-count),
.nav-item:active :is(svg, .animated-glyph, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph),
.settings-workspace-nav button:active :is(svg, .animated-glyph),
.settings-nav button[aria-pressed=true] :is(svg, .animated-glyph),
.settings-nav button:active :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button[aria-current=page]) :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button:active) :is(svg, .animated-glyph),
.nav-tree-row:has(.nav-item[aria-current=page]) :is(svg, .animated-glyph, .nav-count),
.nav-tree-row:has(> button:active) :is(svg, .animated-glyph, .nav-count) {
  color: #ffffff !important;
}
.nav-item:active:not(.sidebar-search),
.nav-tree-row:has(> button:active),
.chat-sidebar-row:has(> button:active) {
  background: #061848 !important;
}
.settings-nav button[aria-pressed=true],
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: #0a246a !important;
}
.chat-tree-row:hover {
  background: #0a246a;
  color: #ffffff;
}

/* 侧栏底部设置按钮与折叠按钮：立体凸起按钮 */
.workspace-footer > button,
.sidebar-toggle button,
.nav-section-heading button {
  background: var(--retro-face) !important;
  color: #111111 !important;
  border: 0 !important;
  box-shadow: var(--bevel-raised) !important;
}
.workspace-footer > button:hover,
.sidebar-toggle button:hover,
.nav-section-heading button:hover {
  background: #dedad2 !important;
}
.workspace-footer > button:active,
.sidebar-toggle button:active,
.nav-section-heading button:active {
  background: var(--retro-face-active) !important;
  color: #111111 !important;
  box-shadow: var(--bevel-sunken) !important;
}

/* 工作区顶栏 + 所有工具栏按钮 + 瀑布流/列表切换 Tab 全部 3D 凸起 */
.workspace-toolbar {
  background: var(--retro-face);
  border-bottom: 2px solid #808080;
  box-shadow: inset 0 1px 0 #ffffff, inset 0 -1px 0 #404040;
}
.workspace-toolbar button,
.toolbar-actions button,
.reader-toolbar button,
.chat-header button,
.view-toolbar button,
[data-slot=tabs-trigger] {
  background: var(--retro-face) !important;
  color: #111111 !important;
  border: 0 !important;
  box-shadow: var(--bevel-raised) !important;
}
.workspace-toolbar button:hover:not(:disabled),
.toolbar-actions button:hover:not(:disabled),
.reader-toolbar button:hover:not(:disabled),
.chat-header button:hover:not(:disabled),
[data-slot=tabs-trigger]:hover:not(:disabled) {
  background: #dedad2 !important;
}
.workspace-toolbar button:active:not(:disabled),
.toolbar-actions button:active:not(:disabled),
.reader-toolbar button:active:not(:disabled),
.chat-header button:active:not(:disabled),
.workspace-toolbar button[data-active=true],
.workspace-toolbar button[aria-pressed=true],
.workspace-toolbar button[aria-expanded=true],
[data-slot=tabs-trigger][data-state=active],
[data-slot=tabs-trigger]:active:not(:disabled) {
  background: repeating-conic-gradient(#d4d0c8 0% 25%, #f0ede6 0% 50%) 50% / 2px 2px !important;
  color: #111111 !important;
  box-shadow: var(--bevel-sunken) !important;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  gap: 2px;
  padding: 2px;
  background: var(--retro-face);
  box-shadow: var(--bevel-sunken);
  border: 0;
}

/* 瀑布流卡片、列表行与空态 */
.article-card {
  border: 1px solid #404040;
  background: #ffffff;
  box-shadow: var(--bevel-raised), 2px 2px 0 rgba(0, 0, 0, 0.16);
}
.article-card::before {
  content: '';
  display: block;
  height: 7px;
  background: linear-gradient(90deg, #808080 0%, #b5b1a8 100%);
  border-bottom: 1px solid #404040;
}
.article-card:hover::before {
  background: linear-gradient(90deg, #0a246a 0%, #2a62b5 100%);
}
.article-card:hover {
  border-color: #0a246a;
}
.article-row {
  background: #ffffff;
  border-bottom: 1px dotted #808080;
}
.article-row.is-selected {
  background: #0a246a;
  color: #ffffff;
}
.article-row.is-selected .article-meta,
.article-row.is-selected .article-summary {
  color: rgba(255, 255, 255, 0.85);
}
.article-item:not(.is-read) .article-source::before {
  width: 6px;
  height: 6px;
}
.article-quick-actions {
  background: var(--retro-face);
  border: 1px solid #404040;
  box-shadow: var(--bevel-raised);
  padding: 2px;
}
.library-empty [data-slot=empty-icon],
.library-empty [data-slot=empty-media],
.reader-empty [data-slot=empty-icon] {
  background: var(--retro-face);
  box-shadow: var(--bevel-raised);
  border: 1px solid #404040;
}

/* 阅读器：内凹白纸文档视口 */
.reader-pane {
  background: #ffffff;
  box-shadow: var(--bevel-sunken);
}
.reader-prose {
  --article-link: #0000ee;
  --article-code-bg: #eceae4;
}
.reader-prose blockquote {
  background: #f0eee8;
  border-inline-start: 3px solid #0a246a;
  box-shadow: var(--bevel-sunken);
}
.reader-prose pre,
.reader-code-block {
  border: 0;
  box-shadow: var(--bevel-sunken);
}
.reader-prose :not(pre) > code,
.chat-message :not(pre) > code {
  background: #eceae4;
  border: 1px solid #a09c94;
}

/* AI 聊天工作区：凸起输入面板 + 内凹白底编辑框 + 立体按钮 */
.chat-workspace {
  background: var(--retro-face);
}
.chat-composer-form {
  background: var(--retro-face) !important;
  border: 1px solid #404040 !important;
  box-shadow: var(--bevel-raised) !important;
  padding: 6px !important;
}
.chat-input[data-slot=textarea] {
  background: #ffffff !important;
  color: #111111 !important;
  border: 0 !important;
  box-shadow: var(--bevel-sunken) !important;
  padding: 8px !important;
  margin-bottom: 6px;
}
.chat-composer-toolbar button,
.chat-composer-actions button {
  background: var(--retro-face) !important;
  color: #111111 !important;
  border: 0 !important;
  box-shadow: var(--bevel-raised) !important;
}
.chat-composer-actions button[type=submit],
.chat-composer-actions button[data-variant=default] {
  background: #0a246a !important;
  color: #ffffff !important;
  box-shadow: var(--bevel-raised) !important;
}
.chat-composer-toolbar button:active:not(:disabled),
.chat-composer-actions button:active:not(:disabled) {
  box-shadow: var(--bevel-sunken) !important;
}
.chat-user-stack > p {
  background: #ffffff;
  color: #111111;
  border: 1px solid #404040;
  box-shadow: var(--bevel-raised);
}
.chat-workspace-panel {
  background: var(--retro-face);
  border-left: 2px solid #808080;
  box-shadow: inset 1px 0 0 #ffffff;
}
.chat-workspace-panel-body {
  background: #ffffff;
  box-shadow: var(--bevel-sunken);
  margin: 4px;
}

/* 全套 shadcn/ui 控件：经典 3D 凹凸 */
[data-slot=button]:not(.nav-item):not([data-slot=menubar-trigger]) {
  background: var(--retro-face);
  color: #111111;
  border: 0;
  box-shadow: var(--bevel-raised);
}
[data-slot=button][data-variant=default]:not(.nav-item) {
  background: #0a246a;
  color: #ffffff;
  box-shadow: var(--bevel-raised);
}
[data-slot=button][data-variant=destructive]:not(.nav-item) {
  background: #a61c1c;
  color: #ffffff;
  box-shadow: var(--bevel-raised);
}
[data-slot=button]:not(.nav-item):active:not(:disabled) {
  box-shadow: var(--bevel-sunken);
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #ffffff;
  border: 0;
  box-shadow: var(--bevel-sunken);
}
[data-slot=switch] {
  background: #b8b4ac;
  box-shadow: var(--bevel-sunken);
}
[data-slot=switch][data-state=checked] {
  background: #0a246a;
}
[data-slot=switch-thumb] {
  background: var(--retro-face);
  box-shadow: var(--bevel-raised);
}
[data-slot=checkbox] {
  background: #ffffff;
  color: #111111 !important;
  border: 0;
  box-shadow: var(--bevel-sunken);
}
[data-slot=checkbox][data-state=checked],
[data-slot=checkbox][data-state=indeterminate] {
  background: #ffffff !important;
  color: #111111 !important;
}
[data-slot=checkbox]:active:not(:disabled) {
  background: var(--retro-face) !important;
}
[data-slot=checkbox-indicator] {
  color: #111111 !important;
}
[data-slot=slider-track] {
  background: #ffffff;
  box-shadow: var(--bevel-sunken);
}
[data-slot=slider-thumb] {
  background: var(--retro-face);
  border: 0;
  box-shadow: var(--bevel-raised);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: #c8c4bc;
  box-shadow: var(--bevel-sunken);
  padding: 2px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: var(--retro-face-active) !important;
  box-shadow: var(--bevel-sunken) !important;
  font-weight: 600;
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  background: var(--retro-face);
  border: 1px solid #404040;
  box-shadow: var(--bevel-raised), 4px 4px 0 rgba(0, 0, 0, 0.28);
}
[data-slot=progress] {
  box-shadow: var(--bevel-sunken);
  background: #ffffff;
}
::-webkit-scrollbar-thumb {
  background: var(--retro-face);
  box-shadow: var(--bevel-raised);
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 复古风 Retro OS · 深色模式（深板岩工作站全组件 3D 斜角） */
:root {
  --font-sans: "Tahoma", "Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif;
  --theme-radius-sm: 0px;
  --theme-radius-md: 0px;
  --theme-radius-lg: 0px;
  --theme-radius-xl: 0px;
  --radius: 0px;
  --card-radius: 0px;
  --nav-radius: 0px;
  --segmented-radius: 0px;
  --segmented-item-radius: 0px;
  --card-shadow: inset 1px 1px 0 #485263, inset -1px -1px 0 #14181f, 1px 1px 0 #0c0e12;

  --retro-face: #303744;
  --retro-face-active: #252b35;
  --bevel-raised: inset 1px 1px 0 #535f73, inset -1px -1px 0 #10141a, inset 2px 2px 0 #3f4859, inset -2px -2px 0 #1c212b;
  --bevel-sunken: inset 1px 1px 0 #10141a, inset -1px -1px 0 #535f73, inset 2px 2px 0 #191e26, inset -2px -2px 0 #3a4252;
  --bevel-thin: inset 1px 1px 0 #535f73, inset -1px -1px 0 #14181f;

  --background: #232830;
  --foreground: #e8ecf2;
  --card: #2c323d;
  --card-foreground: #e8ecf2;
  --popover: #2b313c;
  --popover-foreground: #e8ecf2;
  --muted: #292f39;
  --muted-foreground: #9ca7b8;
  --border: #14181f;
  --input: #14181f;
  --accent: #3268a8;
  --accent-foreground: #ffffff;
  --primary: #2f6db0;
  --primary-foreground: #ffffff;
  --secondary: #343b48;
  --secondary-foreground: #e8ecf2;
  --unread-indicator: #5cb0ff;
  --destructive: #e06c75;
  --ring: #5cb0ff;

  --titlebar-bg: linear-gradient(90deg, #1a3b61 0%, #2c5f99 100%);
  --titlebar-foreground: #f2f6fb;
  --titlebar-window-control-foreground: #e8ecf2;
  --titlebar-border: 1px solid #0e1116;
  --sidebar: #2b313c;
  --sidebar-foreground: #e4e9f0;
  --sidebar-muted-foreground: #98a3b4;
  --sidebar-accent: #3268a8;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #14181f;
  --sidebar-border-width: 2px;
  --theme-sidebar-hover: rgba(92, 176, 255, 0.16);
  --theme-sidebar-selection: #3268a8;
  --theme-sidebar-press: #244f82;

  --reader-background: #1e222a;
  --glass-highlight: #4d586b;
  --scrollbar-thumb: #3c4555;
}

*,
*::before,
*::after {
  border-radius: 0 !important;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 2px solid #0e1116;
}
.application-menu [data-slot=menubar-trigger] {
  color: #f2f6fb;
}
.window-controls button {
  background: var(--retro-face) !important;
  color: #e8ecf2 !important;
  box-shadow: var(--bevel-raised);
  margin: 3px 2px;
  width: 26px;
  min-height: 24px;
  height: auto;
}
.window-controls button:active {
  box-shadow: var(--bevel-sunken);
}

.glass-sidebar {
  background: var(--sidebar);
  box-shadow: inset -1px 0 0 #10141a, inset -2px 0 0 #485263;
}
.glass-sidebar .nav-item.sidebar-search {
  background: #1a1e25 !important;
  border: 0;
  box-shadow: var(--bevel-sunken);
}
.sidebar-search kbd,
kbd {
  background: var(--retro-face);
  color: #e8ecf2;
  border: 0;
  box-shadow: var(--bevel-thin);
}
.nav-selected-surface {
  background: #3268a8;
}
.nav-item.is-current,
.nav-item[aria-current=page],
.nav-item:active,
.settings-workspace-nav button[aria-current=page],
.settings-workspace-nav button:active,
.settings-nav button[aria-pressed=true],
.settings-nav button:active,
.chat-sidebar-row:has(> button[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) > button,
.chat-sidebar-row:has(> button:active),
.chat-sidebar-row:has(> button:active) > button,
.nav-tree-row:has(.nav-item[aria-current=page]),
.nav-tree-row:has(.nav-item[aria-current=page]) > button,
.nav-tree-row:has(> button:active),
.nav-tree-row:has(> button:active) > button {
  color: #ffffff !important;
}
.nav-item.is-current :is(svg, .animated-glyph, .nav-count),
.nav-item[aria-current=page] :is(svg, .animated-glyph, .nav-count),
.nav-item:active :is(svg, .animated-glyph, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph),
.settings-nav button[aria-pressed=true] :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button[aria-current=page]) :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button:active) :is(svg, .animated-glyph) {
  color: #ffffff !important;
}
.nav-item:active:not(.sidebar-search),
.nav-tree-row:has(> button:active),
.chat-sidebar-row:has(> button:active) {
  background: #244f82 !important;
}
.settings-nav button[aria-pressed=true],
.nav-tree-row:has(.nav-item[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: #3268a8 !important;
}

.workspace-footer > button,
.sidebar-toggle button,
.nav-section-heading button {
  background: var(--retro-face) !important;
  color: #e8ecf2 !important;
  border: 0 !important;
  box-shadow: var(--bevel-raised) !important;
}
.workspace-footer > button:active,
.sidebar-toggle button:active,
.nav-section-heading button:active {
  background: var(--retro-face-active) !important;
  box-shadow: var(--bevel-sunken) !important;
}

.workspace-toolbar {
  background: #2b313c;
  border-bottom: 2px solid #14181f;
  box-shadow: inset 0 1px 0 #485263;
}
.workspace-toolbar button,
.toolbar-actions button,
.reader-toolbar button,
.chat-header button,
.view-toolbar button,
[data-slot=tabs-trigger] {
  background: var(--retro-face) !important;
  color: #e8ecf2 !important;
  border: 0 !important;
  box-shadow: var(--bevel-raised) !important;
}
.workspace-toolbar button:active:not(:disabled),
.toolbar-actions button:active:not(:disabled),
.reader-toolbar button:active:not(:disabled),
.chat-header button:active:not(:disabled),
.workspace-toolbar button[data-active=true],
.workspace-toolbar button[aria-pressed=true],
.workspace-toolbar button[aria-expanded=true],
[data-slot=tabs-trigger][data-state=active],
[data-slot=tabs-trigger]:active:not(:disabled) {
  background: var(--retro-face-active) !important;
  box-shadow: var(--bevel-sunken) !important;
}
[data-slot=tabs-list][data-orientation=horizontal] {
  gap: 2px;
  padding: 2px;
  background: #20252e;
  box-shadow: var(--bevel-sunken);
  border: 0;
}

.article-card {
  border: 1px solid #14181f;
  background: #2c323d;
  box-shadow: var(--bevel-raised), 2px 2px 0 rgba(0, 0, 0, 0.35);
}
.article-card::before {
  content: '';
  display: block;
  height: 7px;
  background: linear-gradient(90deg, #3c4554 0%, #2f3644 100%);
  border-bottom: 1px solid #14181f;
}
.article-card:hover::before {
  background: linear-gradient(90deg, #2b5c94 0%, #4a90d9 100%);
}
.article-row {
  background: #232830;
  border-bottom: 1px dotted #424c5c;
}
.article-row.is-selected {
  background: #3268a8;
  color: #ffffff;
}

.reader-pane {
  background: #1e222a;
  box-shadow: var(--bevel-sunken);
}
.reader-prose {
  --article-link: #7ac0ff;
  --article-code-bg: #262c36;
}
.reader-prose blockquote {
  background: #252b35;
  border-inline-start: 3px solid #4a90d9;
  box-shadow: var(--bevel-sunken);
}
.reader-prose pre,
.reader-code-block {
  border: 0;
  box-shadow: var(--bevel-sunken);
}

.chat-workspace {
  background: #232830;
}
.chat-composer-form {
  background: #2b313c !important;
  border: 1px solid #14181f !important;
  box-shadow: var(--bevel-raised) !important;
  padding: 6px !important;
}
.chat-input[data-slot=textarea] {
  background: #1a1e25 !important;
  color: #e8ecf2 !important;
  border: 0 !important;
  box-shadow: var(--bevel-sunken) !important;
  padding: 8px !important;
  margin-bottom: 6px;
}
.chat-composer-toolbar button,
.chat-composer-actions button {
  background: var(--retro-face) !important;
  color: #e8ecf2 !important;
  border: 0 !important;
  box-shadow: var(--bevel-raised) !important;
}
.chat-composer-actions button[type=submit],
.chat-composer-actions button[data-variant=default] {
  background: #2f6db0 !important;
  color: #ffffff !important;
}
.chat-composer-toolbar button:active:not(:disabled),
.chat-composer-actions button:active:not(:disabled) {
  box-shadow: var(--bevel-sunken) !important;
}
.chat-user-stack > p {
  background: #2c323d;
  color: #e8ecf2;
  border: 1px solid #14181f;
  box-shadow: var(--bevel-raised);
}
.chat-workspace-panel {
  background: #2b313c;
  border-left: 2px solid #14181f;
}
.chat-workspace-panel-body {
  background: #1e222a;
  box-shadow: var(--bevel-sunken);
  margin: 4px;
}

[data-slot=button]:not(.nav-item):not([data-slot=menubar-trigger]) {
  background: var(--retro-face);
  color: #e8ecf2;
  border: 0;
  box-shadow: var(--bevel-raised);
}
[data-slot=button][data-variant=default]:not(.nav-item) {
  background: #2f6db0;
  color: #ffffff;
}
[data-slot=button][data-variant=destructive]:not(.nav-item) {
  background: #a6343d;
  color: #ffffff;
}
[data-slot=button]:not(.nav-item):active:not(:disabled) {
  box-shadow: var(--bevel-sunken);
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #1a1e25;
  border: 0;
  box-shadow: var(--bevel-sunken);
}
[data-slot=switch] {
  background: #1c212b;
  box-shadow: var(--bevel-sunken);
}
[data-slot=switch][data-state=checked] {
  background: #2f6db0;
}
[data-slot=switch-thumb] {
  background: #465062;
  box-shadow: var(--bevel-raised);
}
[data-slot=checkbox] {
  background: #1a1e25;
  color: #ffffff !important;
  border: 0;
  box-shadow: var(--bevel-sunken);
}
[data-slot=checkbox][data-state=checked],
[data-slot=checkbox][data-state=indeterminate] {
  background: #1a1e25 !important;
  color: #ffffff !important;
}
[data-slot=checkbox]:active:not(:disabled) {
  background: var(--retro-face-active) !important;
}
[data-slot=checkbox-indicator] {
  color: #ffffff !important;
}
[data-slot=slider-track] {
  background: #1a1e25;
  box-shadow: var(--bevel-sunken);
}
[data-slot=slider-thumb] {
  background: #465062;
  border: 0;
  box-shadow: var(--bevel-raised);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  background: #1d2129;
  box-shadow: var(--bevel-sunken);
  padding: 2px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: var(--retro-face-active) !important;
  box-shadow: var(--bevel-sunken) !important;
  font-weight: 600;
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  background: #2b313c;
  border: 1px solid #0e1116;
  box-shadow: var(--bevel-raised), 5px 5px 0 rgba(0, 0, 0, 0.45);
}
[data-slot=progress] {
  box-shadow: var(--bevel-sunken);
  background: #1a1e25;
}
::-webkit-scrollbar-thumb {
  background: #3b4454;
  box-shadow: var(--bevel-raised);
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 复古风

以 90 年代经典图形工作站的视觉语言重塑界面，强调硬朗直角、高对比灰阶面板与清晰的 3D 凹凸立体边界。

## 设计特点

- **立体 3D 斜角体系**：按钮、窗口控制键、工具栏按键、滚动条与弹窗采用凸起斜角；输入框、搜索框、复选框、文档视口与进度条采用内凹斜角，点击时呈现真实的下陷反馈。
- **高对比标题与反色选中**：顶栏采用深海军蓝渐变（深色模式为深板岩蓝），侧栏、列表与菜单选中项使用实心反色高亮，层次分明。
- **零圆角纯粹构型**：全界面采用直角边界与高可读实体边框，呈现利落的经典桌面质感。`,revision:`demo-retro-os`},{id:`builtin:millennium-blue`,name:`千禧蓝`,description:`千禧年初的明朗蓝调桌面风格：蓝紫渐变侧栏卡片、暖米黄工具条、绿宝石主按键与金橙悬停微光。`,author:`折栈`,version:`1.2.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f6f5f0`,sidebar:`#6b89de`,foreground:`#000000`,primary:`#0054e3`,titlebar:`#0054e3`,card:`#ffffff`,border:`#7f9db9`,radius:`4px`,borderWidth:`1px`,shadow:`inset 0 1px 0 #ffffff, 0 1px 3px rgba(0, 56, 148, 0.16)`,style:`retro`},dark:{background:`#1d2026`,sidebar:`#1b2334`,foreground:`#edf1f7`,primary:`#2f68c8`,titlebar:`#1f2329`,card:`#262b35`,border:`#485468`,radius:`4px`,borderWidth:`1px`,shadow:`inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 2px 4px rgba(0, 0, 0, 0.35)`,style:`retro`}},codeTheme:{light:`github`,dark:`nord`},lightCss:`/* 千禧蓝 Millennium Blue · 浅色模式 */
:root {
  --font-sans: "Tahoma", "Microsoft YaHei", "SimSun", "Segoe UI", sans-serif;
  --theme-radius-sm: 3px;
  --theme-radius-md: 3px;
  --theme-radius-lg: 5px;
  --theme-radius-xl: 6px;
  --radius: 3px;
  --card-radius: 5px;
  --nav-radius: 3px;
  --segmented-radius: 3px;
  --segmented-item-radius: 2px;
  --card-shadow: 0 1px 3px rgba(0, 56, 148, 0.14);

  --xp-face: #ece9d8;
  --xp-rebar: linear-gradient(180deg, #faf9f5 0%, #f0ede2 54%, #e5e1d2 100%);
  --xp-blue: #0054e3;
  --xp-selection: #316ac5;
  --xp-input-border: #7f9db9;
  --xp-btn-border: #003c74;
  --xp-btn-bg: linear-gradient(180deg, #ffffff 0%, #f4f3ee 48%, #e9e7df 52%, #e0ddd3 88%, #d6d0c5 100%);
  --xp-btn-hover: inset 0 0 0 2px #f8b330, inset 0 0 2px #e59700;
  --xp-btn-focus: inset 0 0 0 2px #89b3f8;
  --xp-btn-active: linear-gradient(180deg, #e5e4df 0%, #e0dfd8 50%, #e6e5de 100%);
  --xp-titlebar-grad: linear-gradient(180deg,
    #0997ff 0%,
    #0053ee 8%,
    #0050ee 40%,
    #0066ff 88%,
    #005bff 94%,
    #003dd7 100%);
  --xp-taskbar-grad: linear-gradient(180deg,
    #3168d5 0%,
    #4993e6 10%,
    #2157d7 24%,
    #245edb 88%,
    #1941a5 100%);
  --xp-start-grad: linear-gradient(180deg,
    #8ee07b 0%,
    #4ec23d 12%,
    #3aa72a 50%,
    #2c8f1e 52%,
    #3eb52e 90%,
    #247818 100%);
  --xp-start-hover: linear-gradient(180deg,
    #a8ef96 0%,
    #5fd64e 12%,
    #46bb34 50%,
    #35a325 52%,
    #4ac73a 90%,
    #2c8c1f 100%);
  --xp-start-active: linear-gradient(180deg,
    #267c1a 0%,
    #349626 20%,
    #2e8821 85%,
    #1f6615 100%);

  --background: #ffffff;
  --foreground: #000000;
  --card: #ffffff;
  --card-foreground: #000000;
  --popover: #ffffff;
  --popover-foreground: #000000;
  --muted: #f4f3ec;
  --muted-foreground: #525048;
  --border: #c9c6b8;
  --input: #7f9db9;
  --accent: #dce8fc;
  --accent-foreground: #11326e;
  --primary: #0054e3;
  --primary-foreground: #ffffff;
  --secondary: #ece9d8;
  --secondary-foreground: #000000;
  --unread-indicator: #0054e3;
  --destructive: #c53118;
  --ring: #316ac5;

  --titlebar-bg: var(--xp-titlebar-grad);
  --titlebar-foreground: #ffffff;
  --titlebar-window-control-foreground: #ffffff;
  --titlebar-border: 1px solid #00359a;
  --sidebar: linear-gradient(180deg, #7ba2e7 0%, #6375d6 100%);
  --sidebar-foreground: #143678;
  --sidebar-muted-foreground: #325496;
  --sidebar-accent: #316ac5;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #0046c7;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.55);
  --theme-sidebar-selection: #316ac5;
  --theme-sidebar-press: #1f4f9e;

  --reader-background: #ffffff;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #b9d1f8;
}

/* 1. 皇家蓝渐变顶栏与三态窗口键（含猩红关闭键） */
.application-menu {
  background: var(--xp-titlebar-grad);
  color: #ffffff;
  border-bottom: 1px solid #00359a;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
}
.application-menu [data-slot=menubar-trigger] {
  color: #ffffff;
  font-weight: 500;
  text-shadow: 1px 1px 1px rgba(0, 22, 84, 0.7);
  border-radius: 3px;
}
.application-menu [data-slot=menubar-trigger]:hover,
.application-menu [data-slot=menubar-trigger][data-state=open] {
  background: linear-gradient(180deg, #3c8df9 0%, #1c69e6 55%, #1252c4 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.55);
}
.window-controls {
  gap: 3px;
  padding-inline-end: 4px;
}
.window-controls button {
  background: linear-gradient(135deg, #62a5ff 0%, #2463e0 48%, #1849b8 100%) !important;
  color: #ffffff !important;
  border: 1px solid #ffffff !important;
  border-radius: 3px !important;
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.55), 0 1px 1px rgba(0, 20, 75, 0.4);
  width: 22px;
  min-height: 21px;
  height: 21px;
  margin: 4px 0;
}
.window-controls button:hover {
  background: linear-gradient(135deg, #87beff 0%, #387cf2 48%, #2159cc 100%) !important;
}
.window-controls button:active {
  background: linear-gradient(135deg, #1b4bb3 0%, #143a8f 100%) !important;
  box-shadow: inset 1px 1px 2px rgba(0, 0, 0, 0.45);
}
.window-controls button:last-child {
  background: linear-gradient(135deg, #f39b86 0%, #e35737 45%, #c73015 100%) !important;
}
.window-controls button:last-child:hover {
  background: linear-gradient(135deg, #ffb4a1 0%, #f26c4c 45%, #d93c20 100%) !important;
}
.window-controls button:last-child:active {
  background: linear-gradient(135deg, #b52a12 0%, #99210c 100%) !important;
}

/* 2. 资源管理器蓝紫渐变任务窗格侧栏：所有导航区统一包进白边淡蓝任务卡片，彻底告别蓝底深蓝字 */
.glass-sidebar {
  background: linear-gradient(180deg, #7ba2e7 0%, #6375d6 100%);
  border-inline-end: 1px solid #0046c7;
  box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.25);
}
.glass-sidebar .system-nav,
.glass-sidebar .nav-section,
.glass-sidebar .settings-nav-group,
.glass-sidebar.chat-sidebar .sidebar-organize {
  background: #d6dff7;
  border: 1px solid #ffffff;
  border-radius: 5px;
  padding: 5px;
  box-shadow: 0 2px 4px rgba(13, 39, 110, 0.26);
}
.glass-sidebar .system-nav {
  margin: 0 8px 8px;
}
.glass-sidebar.chat-sidebar .sidebar-organize {
  margin: 0 8px 8px;
}
.glass-sidebar .nav-item.sidebar-search {
  background: #ffffff !important;
  color: #3f4a5c !important;
  border: 1px solid #7f9db9 !important;
  border-radius: 3px;
  box-shadow: inset 1px 1px 2px rgba(0, 0, 0, 0.1);
}
.sidebar-search kbd,
kbd {
  background: var(--xp-btn-bg);
  color: #000000;
  border: 1px solid #7f9db9;
  border-radius: 2px;
  box-shadow: inset 0 1px 0 #ffffff;
}

/* 经典白到淡紫蓝渐变分组卡片头 */
.glass-sidebar .nav-section-heading,
.glass-sidebar .settings-nav-heading {
  background: linear-gradient(90deg, #ffffff 0%, #c6d3f7 100%);
  color: #215dc6 !important;
  font-weight: 700;
  border-radius: 4px 4px 0 0;
  margin: -5px -5px 5px;
  padding: 5px 8px;
  border-bottom: 1px solid #b5c6f0;
}

/* 侧栏项：在 #d6dff7 卡片内清晰高对比 */
.glass-sidebar .nav-item,
.settings-workspace-nav button,
.settings-nav button,
.chat-sidebar-row > button {
  background: transparent;
  border: 0;
  box-shadow: none;
  color: #153c86;
  border-radius: 3px;
}
.glass-sidebar .nav-item:hover:not(.sidebar-search):not(.is-current):not([aria-current=page]):not(.nav-tree-row .nav-item):not(.chat-sidebar-row .nav-item),
.nav-tree-row:not(:has(.nav-item[aria-current=page])):hover,
.chat-sidebar-row:not(:has(> button[aria-current=page])):hover:where(:has(> button:not(:disabled))),
.settings-workspace-nav button:not([aria-current=page]):hover,
.settings-nav button:not([aria-pressed=true]):hover {
  background: rgba(255, 255, 255, 0.72) !important;
  color: #0046c7;
  border-radius: 3px;
}

/* 三页侧栏统一选中态：经典 XP #316ac5 皇家蓝反白 */
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.feed-nav .nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: #316ac5 !important;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px #1d4e9e;
}
.nav-item.is-current,
.nav-item[aria-current=page],
.nav-item:active:not(.sidebar-search),
.settings-workspace-nav button[aria-current=page],
.settings-workspace-nav button:active,
.settings-nav button[aria-pressed=true],
.settings-nav button:active,
.chat-sidebar-row:has(> button[aria-current=page]),
.chat-sidebar-row:has(> button[aria-current=page]) > button,
.chat-sidebar-row:has(> button:active),
.chat-sidebar-row:has(> button:active) > button,
.nav-tree-row:has(.nav-item[aria-current=page]),
.nav-tree-row:has(.nav-item[aria-current=page]) > button,
.nav-tree-row:has(> button:active),
.nav-tree-row:has(> button:active) > button {
  color: #ffffff !important;
}
.nav-item.is-current :is(svg, .animated-glyph, .nav-count),
.nav-item[aria-current=page] :is(svg, .animated-glyph, .nav-count),
.nav-item:active:not(.sidebar-search) :is(svg, .animated-glyph, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph),
.settings-workspace-nav button:active :is(svg, .animated-glyph),
.settings-nav button[aria-pressed=true] :is(svg, .animated-glyph),
.settings-nav button:active :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button[aria-current=page]) :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button:active) :is(svg, .animated-glyph),
.nav-tree-row:has(.nav-item[aria-current=page]) :is(svg, .animated-glyph, .nav-count),
.nav-tree-row:has(> button:active) :is(svg, .animated-glyph, .nav-count) {
  color: #ffffff !important;
}
.nav-item:active:not(.sidebar-search),
.nav-tree-row:has(> button:active),
.chat-sidebar-row:has(> button:active) {
  background: #1f4f9e !important;
}

/* 侧栏折叠键与分组新增键：精致 XP 白蓝圆形按钮 */
.sidebar-toggle button,
.nav-section-heading button {
  background: linear-gradient(180deg, #ffffff 0%, #dce6fb 100%) !important;
  color: #215dc6 !important;
  border: 1px solid #91aee6 !important;
  border-radius: 999px !important;
  box-shadow: inset 0 1px 0 #ffffff, 0 1px 1px rgba(17, 45, 118, 0.16);
}
.sidebar-toggle button:hover,
.nav-section-heading button:hover {
  border-color: #215dc6 !important;
  box-shadow: var(--xp-btn-hover) !important;
}

/* 灵魂：底部 XP 经典蓝任务栏 + 绿宝石工作区激活键 + 系统托盘设置键 */
.workspace-footer {
  background: var(--xp-taskbar-grad);
  border-top: 1px solid #163e9c;
  box-shadow: inset 0 1px 0 rgba(125, 180, 255, 0.55);
  padding: 5px 8px !important;
}
.workspace-footer .workspace-tabs {
  background: rgba(12, 46, 128, 0.38) !important;
  border: 1px solid rgba(125, 180, 255, 0.45) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger] {
  color: rgba(255, 255, 255, 0.88) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active] {
  background: var(--xp-start-grad) !important;
  color: #ffffff !important;
  border: 1px solid #1f6b15 !important;
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.55), 0 1px 2px rgba(0, 20, 60, 0.42) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active]:hover {
  background: var(--xp-start-hover) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active]:active {
  background: var(--xp-start-active) !important;
  box-shadow: inset 1px 1px 3px rgba(0, 0, 0, 0.45) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active] :is(svg, .animated-glyph) {
  color: #ffffff !important;
}
.workspace-footer #open-settings,
.workspace-footer #open-ai-settings {
  background: linear-gradient(180deg, #1b9bf7 0%, #107ee3 52%, #0c6ad0 100%) !important;
  color: #ffffff !important;
  border: 1px solid #0952a8 !important;
  border-radius: 3px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4) !important;
}
.workspace-footer #open-settings:hover,
.workspace-footer #open-ai-settings:hover {
  background: linear-gradient(180deg, #35acff 0%, #1d8ff2 52%, #1378e0 100%) !important;
}

/* 3. 工作区顶栏（经典 XP 米黄 Rebar 工具条）：清爽扁平工具键 + 悬停天蓝框/橙光反馈 */
.workspace-toolbar,
.reader-toolbar,
.chat-header,
.inline-chat-header {
  background: var(--xp-rebar);
  border-bottom: 1px solid #aca899;
  box-shadow: inset 0 1px 0 #ffffff;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]),
.toolbar-actions button:not([data-slot=tabs-trigger]),
.reader-toolbar button:not([data-slot=tabs-trigger]),
.chat-header button:not([data-slot=tabs-trigger]),
.view-toolbar button:not([data-slot=tabs-trigger]) {
  background: transparent !important;
  color: #1c2430 !important;
  border: 1px solid transparent !important;
  border-radius: 3px !important;
  box-shadow: none !important;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.view-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled) {
  background: var(--xp-btn-bg) !important;
  border-color: var(--xp-btn-border) !important;
  box-shadow: var(--xp-btn-hover) !important;
  color: #000000 !important;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):active:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):active:not(:disabled),
.workspace-toolbar button[data-active=true],
.workspace-toolbar button[aria-pressed=true],
.workspace-toolbar button[aria-expanded=true] {
  background: #dce7fa !important;
  border-color: #316ac5 !important;
  color: #003c74 !important;
  box-shadow: inset 1px 1px 2px rgba(0, 40, 120, 0.18) !important;
}

/* 瀑布流/列表切换与分段选项卡：经典 XP 顶部橙金标识条 */
[data-slot=tabs-list][data-orientation=horizontal] {
  background: #e3dfd0;
  border: 1px solid #aca899 !important;
  border-radius: 3px;
  padding: 2px;
  gap: 2px;
}
[data-slot=tabs-trigger] {
  background: transparent !important;
  color: #2b2b2b !important;
  border: 1px solid transparent !important;
  border-radius: 2px !important;
}
[data-slot=tabs-trigger]:hover:not([data-state=on]) {
  background: #f6f4ec !important;
  border-color: #bdb9a8 !important;
  box-shadow: inset 0 2px 0 #ffc73c !important;
}
[data-slot=tabs-trigger][data-state=active] {
  background: #ffffff !important;
  color: #003c74 !important;
  border-color: #7f9db9 !important;
  box-shadow: inset 0 2px 0 #e68b2c, inset 0 3px 0 #ffc73c !important;
  font-weight: 600;
}

/* 4. 文章瀑布流卡片（精致迷你 XP 蓝顶窗口）与列表行 */
.masonry-scroll {
  background: #f4f3ec;
}
.article-card {
  background: #ffffff;
  border: 1px solid #7f9db9;
  border-radius: 5px 5px 3px 3px;
  box-shadow: 0 1px 3px rgba(0, 48, 140, 0.12);
  overflow: hidden;
  transition: border-color 140ms ease, box-shadow 140ms ease;
}
.article-card::before {
  content: '';
  display: block;
  height: 7px;
  background: linear-gradient(180deg, #5ba4ff 0%, #246ee8 50%, #0d52cc 100%);
  border-bottom: 1px solid #0941a8;
}
.article-card:hover {
  border-color: #0054e3;
  box-shadow: 0 3px 8px rgba(0, 62, 179, 0.2), inset 0 0 0 1px #f8b330;
}
.article-card.is-selected {
  background: #eef4fd !important;
  border-color: #0054e3 !important;
  box-shadow: 0 0 0 2px rgba(49, 106, 197, 0.28) !important;
}
.article-row {
  background: #ffffff;
  border-bottom: 1px solid #eae7dc;
}
.article-row:hover:not(.is-selected) {
  background: #eef4fd;
}
.article-row.is-selected {
  background: #316ac5 !important;
  color: #ffffff !important;
}
.article-row.is-selected .article-meta,
.article-row.is-selected .article-summary {
  color: rgba(255, 255, 255, 0.9) !important;
}
.article-quick-actions {
  background: var(--xp-rebar);
  border: 1px solid #7f9db9;
  border-radius: 3px;
  box-shadow: 2px 2px 4px rgba(0, 0, 0, 0.18);
}
.library-empty [data-slot=empty-icon],
.library-empty [data-slot=empty-media],
.reader-empty [data-slot=empty-icon] {
  background: linear-gradient(180deg, #ffffff 0%, #d6dff7 100%);
  border: 1px solid #7f9db9;
  border-radius: 5px;
  color: #0054e3;
  box-shadow: inset 0 1px 0 #ffffff;
}

/* 5. 阅读器：纯白干净文档视口 */
.reader-pane {
  background: #ffffff;
  border-inline-start: 1px solid #aca899;
}
.reader-prose {
  --article-link: #0046b8;
  --article-code-bg: #f4f3ec;
}
.reader-prose blockquote {
  background: #f5f8fd;
  border-inline-start: 3px solid #316ac5;
  border-radius: 3px;
}
.reader-prose pre,
.reader-code-block {
  border: 1px solid #c3d0e4;
  border-radius: 3px;
  background: #faf9f5;
}
.reader-prose :not(pre) > code,
.chat-message :not(pre) > code {
  background: #f4f3ec;
  border: 1px solid #d4d0c2;
  border-radius: 2px;
}

/* 6. AI 对话工作区：纯白清爽对话视口 + 暖米黄 XP 输入底座 + 绿宝石发送键 */
.chat-workspace {
  background: #ffffff;
}
.chat-composer-form {
  background: var(--xp-rebar) !important;
  border: 1px solid #7f9db9 !important;
  border-radius: 5px !important;
  box-shadow: inset 0 1px 0 #ffffff, 0 2px 5px rgba(0, 32, 96, 0.1) !important;
  padding: 8px !important;
}
.chat-input[data-slot=textarea] {
  background: #ffffff !important;
  color: #000000 !important;
  border: 1px solid #7f9db9 !important;
  border-radius: 2px !important;
  box-shadow: inset 1px 1px 2px rgba(0, 0, 0, 0.06) !important;
  padding: 8px 10px !important;
  margin-bottom: 6px;
}
.chat-composer-toolbar button,
.chat-composer-actions button {
  background: var(--xp-btn-bg) !important;
  color: #000000 !important;
  border: 1px solid var(--xp-btn-border) !important;
  border-radius: 3px !important;
  box-shadow: inset 0 1px 0 #ffffff !important;
}
.chat-composer-toolbar button:hover:not(:disabled),
.chat-composer-actions button:hover:not(:disabled):not([type=submit]):not([data-variant=default]) {
  box-shadow: var(--xp-btn-hover) !important;
}
.chat-composer-toolbar button:active:not(:disabled),
.chat-composer-actions button:active:not(:disabled) {
  background: var(--xp-btn-active) !important;
  box-shadow: inset 1px 1px 2px rgba(0, 0, 0, 0.22) !important;
}
.chat-composer-actions button[type=submit],
.chat-composer-actions button[data-variant=default] {
  background: var(--xp-start-grad) !important;
  color: #ffffff !important;
  border: 1px solid #1f6b15 !important;
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.5) !important;
}
.chat-composer-actions button[type=submit]:hover:not(:disabled),
.chat-composer-actions button[data-variant=default]:hover:not(:disabled) {
  background: var(--xp-start-hover) !important;
}
.chat-chip {
  background: #eef4fd;
  border: 1px solid #7f9db9;
  border-radius: 3px;
  color: #143678;
}
.chat-user-stack > p {
  background: #eef4fd;
  color: #111926;
  border: 1px solid #9db8e3;
  border-radius: 4px;
}
.chat-workspace-panel {
  background: #f5f4ee;
  border-inline-start: 1px solid #aca899;
}
.chat-workspace-panel-header {
  background: var(--xp-rebar);
  border-bottom: 1px solid #aca899;
}
.chat-workspace-panel-body {
  background: #ffffff;
  border: 1px solid #7f9db9;
  margin: 6px;
}

/* 7. 设置页：经典 XP 控制面板暖米黄底 + GroupBox 分组框 */
.settings-workspace,
.settings-body {
  background: #ece9d8;
}
[data-slot=setting-card] {
  background: #faf9f4 !important;
  border: 1px solid #d0cdc0 !important;
  border-radius: 4px !important;
  box-shadow: inset 0 1px 0 #ffffff;
}

/* 8. XP 推按按钮（乳白渐变 + 橙边悬停 + 蓝环焦点） */
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button) {
  background: var(--xp-btn-bg);
  color: #000000;
  border: 1px solid var(--xp-btn-border);
  border-radius: 3px;
  box-shadow: inset 0 1px 0 #ffffff;
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button):hover:not(:disabled) {
  box-shadow: var(--xp-btn-hover);
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button):active:not(:disabled) {
  background: var(--xp-btn-active);
  box-shadow: inset 1px 1px 2px rgba(0, 0, 0, 0.22);
}
[data-slot=button][data-variant=default]:not(.nav-item) {
  background: linear-gradient(180deg, #4b94ff 0%, #246ce0 50%, #1554c7 100%);
  color: #ffffff;
  border: 1px solid #003c74;
  border-radius: 3px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), var(--xp-btn-focus);
}
[data-slot=button][data-variant=default]:not(.nav-item):hover:not(:disabled) {
  background: linear-gradient(180deg, #62a5ff 0%, #347ef2 50%, #1e62d6 100%);
  box-shadow: var(--xp-btn-hover);
}
[data-slot=button][data-variant=destructive]:not(.nav-item) {
  background: linear-gradient(180deg, #f07b64 0%, #d94126 52%, #b82911 100%);
  color: #ffffff;
  border: 1px solid #7c1908;
  border-radius: 3px;
}

/* 输入框与下拉框触发器 */
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #ffffff;
  color: #000000;
  border: 1px solid var(--xp-input-border);
  border-radius: 2px;
  box-shadow: inset 1px 1px 1px rgba(0, 0, 0, 0.06);
}
[data-slot=select-trigger]:hover {
  border-color: #0054e3;
}

/* XP 原生复选框：白底蓝框 + 橙边悬停 + 翠绿对勾 */
[data-slot=checkbox] {
  background: linear-gradient(135deg, #dcdcd7 0%, #ffffff 100%);
  border: 1px solid #1c5180;
  border-radius: 0;
  color: #21a121 !important;
}
[data-slot=checkbox]:hover:not(:disabled) {
  box-shadow: var(--xp-btn-hover);
}
[data-slot=checkbox][data-state=checked],
[data-slot=checkbox][data-state=indeterminate] {
  background: linear-gradient(135deg, #e5e5e0 0%, #ffffff 100%) !important;
  border-color: #1c5180 !important;
  color: #21a121 !important;
}
[data-slot=checkbox-indicator] {
  color: #21a121 !important;
}

/* XP 开关、滑块与绿色分段进度条 */
[data-slot=switch] {
  background: #dfdcd0;
  border: 1px solid #7f9db9;
  box-shadow: inset 1px 1px 2px rgba(0, 0, 0, 0.14);
}
[data-slot=switch][data-state=checked] {
  background: linear-gradient(180deg, #43b533 0%, #2a8e1d 100%);
  border-color: #1f6b15;
}
[data-slot=switch-thumb] {
  background: var(--xp-btn-bg);
  border: 1px solid #003c74;
}
[data-slot=slider-track] {
  background: #e3e0d3;
  border: 1px solid #9d998b;
}
[data-slot=slider-thumb] {
  background: var(--xp-btn-bg);
  border: 1px solid #003c74;
  border-radius: 3px;
}
[data-slot=slider-thumb]:hover {
  box-shadow: var(--xp-btn-hover);
}
[data-slot=progress] {
  background: #ffffff;
  border: 1px solid #686868;
  border-radius: 3px;
  box-shadow: inset 1px 1px 2px rgba(0, 0, 0, 0.18);
}
[data-slot=progress-indicator] {
  background: repeating-linear-gradient(90deg, #28d028 0 8px, transparent 8px 10px),
    linear-gradient(180deg, #9cf09c 0%, #2ad42a 45%, #1fb21f 100%);
}

/* 弹窗、下拉菜单与二级菜单：纯白直角菜单 + #316ac5 整体反白高亮 */
[data-slot=dialog-content] {
  background: var(--xp-face) !important;
  border: 2px solid #0054e3 !important;
  border-radius: 6px 6px 3px 3px !important;
  box-shadow: 0 8px 24px rgba(0, 32, 96, 0.3), inset 0 1px 0 #ffffff !important;
}
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=dropdown-menu-sub-content],
[data-slot=context-menu-content],
[data-slot=context-menu-sub-content],
[data-slot=menubar-content],
[data-slot=menubar-sub-content],
[data-slot=select-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  background: #ffffff !important;
  border: 1px solid #8a867a !important;
  border-radius: 0 !important;
  box-shadow: 2px 2px 4px rgba(0, 0, 0, 0.24) !important;
}
[data-slot=dropdown-menu-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=dropdown-menu-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-radio-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=menubar-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=command-item]:is(:hover, [data-selected=true], [aria-selected=true]) {
  background: #316ac5 !important;
  color: #ffffff !important;
  border-radius: 0 !important;
}
[data-slot=dropdown-menu-item]:is(:hover, [data-highlighted]) *,
[data-slot=dropdown-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]) *,
[data-slot=command-item]:is(:hover, [data-selected=true], [aria-selected=true]) * {
  color: #ffffff !important;
}

/* 经典 XP 淡蓝光泽滚动条 */
::-webkit-scrollbar-thumb {
  background: linear-gradient(90deg, #d7e5fc 0%, #b5cef7 55%, #c7dcfb 100%);
  border: 1px solid #7f9db9;
  border-radius: 2px;
  box-shadow: inset 1px 1px 0 #ffffff;
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 千禧蓝 Millennium Blue · 深色模式 */
:root {
  --font-sans: "Tahoma", "Microsoft YaHei", "SimSun", "Segoe UI", sans-serif;
  --theme-radius-sm: 3px;
  --theme-radius-md: 3px;
  --theme-radius-lg: 5px;
  --theme-radius-xl: 6px;
  --radius: 3px;
  --card-radius: 5px;
  --nav-radius: 3px;
  --segmented-radius: 3px;
  --segmented-item-radius: 2px;
  --card-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);

  --xp-rebar: linear-gradient(180deg, #2d323d 0%, #242831 55%, #1e222a 100%);
  --xp-selection: #2f68c8;
  --xp-input-border: #4a566b;
  --xp-btn-border: #55647c;
  --xp-btn-bg: linear-gradient(180deg, #3c424f 0%, #2f3440 48%, #252933 52%, #2c313d 100%);
  --xp-btn-hover: inset 0 0 0 2px #f09a2b;
  --xp-btn-focus: inset 0 0 0 2px #6fa3f7;
  --xp-btn-active: linear-gradient(180deg, #1d2028 0%, #252933 100%);
  --xp-titlebar-grad: linear-gradient(180deg, #4b5059 0%, #2b2f36 46%, #181b20 50%, #22262d 92%, #131519 100%);
  --xp-taskbar-grad: linear-gradient(180deg, #3b404a 0%, #23272f 45%, #16181e 52%, #1f232b 100%);
  --xp-start-grad: linear-gradient(180deg, #52b846 0%, #2e8f24 48%, #217319 52%, #2b8721 100%);
  --xp-start-hover: linear-gradient(180deg, #64cc58 0%, #39a32e 48%, #28851f 52%, #359c2a 100%);

  --background: #1d2026;
  --foreground: #edf1f7;
  --card: #262b35;
  --card-foreground: #edf1f7;
  --popover: #242831;
  --popover-foreground: #edf1f7;
  --muted: #262b35;
  --muted-foreground: #9ba6ba;
  --border: #384050;
  --input: #4a566b;
  --accent: #273752;
  --accent-foreground: #eef4ff;
  --primary: #2f68c8;
  --primary-foreground: #ffffff;
  --secondary: #2b303b;
  --secondary-foreground: #edf1f7;
  --unread-indicator: #5ea0ff;
  --destructive: #d94b38;
  --ring: #5ea0ff;

  --titlebar-bg: var(--xp-titlebar-grad);
  --titlebar-foreground: #f2f5fa;
  --titlebar-window-control-foreground: #f2f5fa;
  --titlebar-border: 1px solid #0e1014;
  --sidebar: linear-gradient(180deg, #212c40 0%, #172030 100%);
  --sidebar-foreground: #dce6f7;
  --sidebar-muted-foreground: #94a6c4;
  --sidebar-accent: #2f68c8;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #121721;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: rgba(255, 255, 255, 0.08);
  --theme-sidebar-selection: #2f68c8;
  --theme-sidebar-press: #1e498e;

  --reader-background: #1d2026;
  --glass-highlight: #475063;
  --scrollbar-thumb: #3c4659;
}

.application-menu {
  background: var(--xp-titlebar-grad);
  color: #f2f5fa;
  border-bottom: 1px solid #0e1014;
}
.application-menu [data-slot=menubar-trigger]:hover,
.application-menu [data-slot=menubar-trigger][data-state=open] {
  background: #2f68c8;
  color: #ffffff;
}
.window-controls {
  gap: 3px;
  padding-inline-end: 4px;
}
.window-controls button {
  background: linear-gradient(135deg, #4b5466 0%, #2d3340 50%, #1f232c 100%) !important;
  color: #f2f5fa !important;
  border: 1px solid #758299 !important;
  border-radius: 3px !important;
  width: 22px;
  min-height: 21px;
  height: 21px;
  margin: 4px 0;
}
.window-controls button:last-child {
  background: linear-gradient(135deg, #df7761 0%, #bf3b22 48%, #992410 100%) !important;
  border-color: #f0a493 !important;
}

.glass-sidebar {
  background: linear-gradient(180deg, #212c40 0%, #172030 100%);
  border-inline-end: 1px solid #121721;
}
.glass-sidebar .system-nav,
.glass-sidebar .nav-section,
.glass-sidebar .settings-nav-group,
.glass-sidebar.chat-sidebar .sidebar-organize {
  background: #222b3c;
  border: 1px solid #394863;
  border-radius: 5px;
  padding: 5px;
}
.glass-sidebar .system-nav,
.glass-sidebar.chat-sidebar .sidebar-organize {
  margin: 0 8px 8px;
}
.glass-sidebar .nav-item.sidebar-search {
  background: #171b24 !important;
  color: #dce6f7 !important;
  border: 1px solid #4a566b !important;
  border-radius: 3px;
}
.glass-sidebar .nav-section-heading,
.glass-sidebar .settings-nav-heading {
  background: linear-gradient(90deg, #324059 0%, #263146 100%);
  color: #93beff !important;
  font-weight: 700;
  border-radius: 4px 4px 0 0;
  margin: -5px -5px 5px;
  padding: 5px 8px;
  border-bottom: 1px solid #3f4f6d;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.feed-nav .nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: #2f68c8 !important;
  border-radius: 3px;
}
.nav-item.is-current,
.nav-item[aria-current=page],
.nav-item:active:not(.sidebar-search),
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) > button,
.nav-tree-row:has(.nav-item[aria-current=page]) > button {
  color: #ffffff !important;
}
.nav-item.is-current :is(svg, .animated-glyph, .nav-count),
.nav-item[aria-current=page] :is(svg, .animated-glyph, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph),
.settings-nav button[aria-pressed=true] :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button[aria-current=page]) :is(svg, .animated-glyph),
.nav-tree-row:has(.nav-item[aria-current=page]) :is(svg, .animated-glyph, .nav-count) {
  color: #ffffff !important;
}
.sidebar-toggle button,
.nav-section-heading button {
  background: var(--xp-btn-bg) !important;
  color: #93beff !important;
  border: 1px solid #4a566b !important;
  border-radius: 999px !important;
}
.workspace-footer {
  background: var(--xp-taskbar-grad);
  border-top: 1px solid #12151b;
  padding: 5px 8px !important;
}
.workspace-footer .workspace-tabs {
  background: rgba(12, 16, 24, 0.52) !important;
  border: 1px solid rgba(110, 145, 198, 0.32) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger] {
  color: #c7d4e8 !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active] {
  background: var(--xp-start-grad) !important;
  color: #ffffff !important;
  border: 1px solid #1e6317 !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active]:hover {
  background: var(--xp-start-hover) !important;
}
.workspace-footer #open-settings,
.workspace-footer #open-ai-settings {
  background: linear-gradient(180deg, #32548a 0%, #24406b 100%) !important;
  color: #edf1f7 !important;
  border: 1px solid #4c6fa8 !important;
  border-radius: 3px !important;
}

.workspace-toolbar,
.reader-toolbar,
.chat-header,
.inline-chat-header {
  background: var(--xp-rebar);
  border-bottom: 1px solid #14171d;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]),
.toolbar-actions button:not([data-slot=tabs-trigger]),
.reader-toolbar button:not([data-slot=tabs-trigger]),
.chat-header button:not([data-slot=tabs-trigger]),
.view-toolbar button:not([data-slot=tabs-trigger]) {
  background: transparent !important;
  color: #e2e8f2 !important;
  border: 1px solid transparent !important;
  border-radius: 3px !important;
  box-shadow: none !important;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):hover:not(:disabled) {
  background: var(--xp-btn-bg) !important;
  border-color: var(--xp-btn-border) !important;
  box-shadow: var(--xp-btn-hover) !important;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):active:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):active:not(:disabled),
.workspace-toolbar button[data-active=true],
.workspace-toolbar button[aria-pressed=true],
.workspace-toolbar button[aria-expanded=true] {
  background: rgba(74, 134, 232, 0.28) !important;
  border-color: #5a94eb !important;
}

[data-slot=tabs-list][data-orientation=horizontal] {
  background: #1a1d24;
  border: 1px solid #3c4557 !important;
  border-radius: 3px;
  padding: 2px;
  gap: 2px;
}
[data-slot=tabs-trigger] {
  background: transparent !important;
  color: #cdd6e5 !important;
  border: 1px solid transparent !important;
  border-radius: 2px !important;
}
[data-slot=tabs-trigger][data-state=active] {
  background: #2b313e !important;
  color: #ffffff !important;
  border-color: #55647c !important;
  box-shadow: inset 0 2px 0 #f09a2b !important;
  font-weight: 600;
}

.article-card {
  background: #262b35;
  border: 1px solid #3f4a5e;
  border-radius: 5px 5px 3px 3px;
  overflow: hidden;
}
.article-card::before {
  content: '';
  display: block;
  height: 7px;
  background: linear-gradient(180deg, #4a515e 0%, #262b33 50%, #191c22 100%);
  border-bottom: 1px solid #12151a;
}
.article-card:hover {
  border-color: #5ea0ff;
  box-shadow: inset 0 0 0 1px #f09a2b;
}
.article-card.is-selected {
  background: #28364e !important;
  border-color: #5ea0ff !important;
}
.article-row {
  background: #1d2026;
  border-bottom: 1px solid #2d3340;
}
.article-row.is-selected {
  background: #2f68c8 !important;
  color: #ffffff !important;
}

.reader-pane {
  background: #1d2026;
  border-inline-start: 1px solid #323947;
}
.reader-prose {
  --article-link: #7cb0ff;
  --article-code-bg: #262b34;
}
.reader-prose blockquote {
  background: #242933;
  border-inline-start: 3px solid #2f68c8;
}
.reader-prose pre,
.reader-code-block {
  border: 1px solid #3f495c;
  background: #191c22;
}

.chat-workspace {
  background: #1d2026;
}
.chat-composer-form {
  background: var(--xp-rebar) !important;
  border: 1px solid #485366 !important;
  border-radius: 5px !important;
  padding: 8px !important;
}
.chat-input[data-slot=textarea] {
  background: #161920 !important;
  color: #edf1f7 !important;
  border: 1px solid #4a566b !important;
  border-radius: 2px !important;
  padding: 8px 10px !important;
  margin-bottom: 6px;
}
.chat-composer-toolbar button,
.chat-composer-actions button {
  background: var(--xp-btn-bg) !important;
  color: #edf1f7 !important;
  border: 1px solid var(--xp-btn-border) !important;
  border-radius: 3px !important;
}
.chat-composer-toolbar button:hover:not(:disabled),
.chat-composer-actions button:hover:not(:disabled):not([type=submit]):not([data-variant=default]) {
  box-shadow: var(--xp-btn-hover) !important;
}
.chat-composer-actions button[type=submit],
.chat-composer-actions button[data-variant=default] {
  background: var(--xp-start-grad) !important;
  color: #ffffff !important;
  border: 1px solid #1e6317 !important;
}
.chat-user-stack > p {
  background: #252e40;
  color: #edf1f7;
  border: 1px solid #3f5275;
  border-radius: 4px;
}
.chat-workspace-panel {
  background: #21252e;
  border-inline-start: 1px solid #141820;
}
.chat-workspace-panel-header {
  background: var(--xp-rebar);
  border-bottom: 1px solid #141820;
}
.chat-workspace-panel-body {
  background: #1a1d24;
  border: 1px solid #3f4859;
  margin: 6px;
}

.settings-workspace,
.settings-body {
  background: #1f232b;
}
[data-slot=setting-card] {
  background: #252a34 !important;
  border: 1px solid #3a4354 !important;
  border-radius: 4px !important;
}

[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button) {
  background: var(--xp-btn-bg);
  color: #edf1f7;
  border: 1px solid var(--xp-btn-border);
  border-radius: 3px;
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button):hover:not(:disabled) {
  box-shadow: var(--xp-btn-hover);
}
[data-slot=button][data-variant=default]:not(.nav-item) {
  background: linear-gradient(180deg, #4b85e0 0%, #2f68c8 100%);
  color: #ffffff;
  border: 1px solid #6ea0ff;
  border-radius: 3px;
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #161920;
  color: #edf1f7;
  border: 1px solid var(--xp-input-border);
  border-radius: 2px;
}
[data-slot=checkbox] {
  background: #161920;
  border: 1px solid #55647c;
  border-radius: 0;
  color: #52d952 !important;
}
[data-slot=checkbox][data-state=checked],
[data-slot=checkbox][data-state=indeterminate] {
  background: #161920 !important;
  border-color: #6ea0ff !important;
  color: #52d952 !important;
}
[data-slot=checkbox-indicator] {
  color: #52d952 !important;
}
[data-slot=switch] {
  background: #1a1d24;
  border: 1px solid #4a566b;
}
[data-slot=switch][data-state=checked] {
  background: linear-gradient(180deg, #43b533 0%, #2a8e1d 100%);
}
[data-slot=switch-thumb] {
  background: var(--xp-btn-bg);
  border: 1px solid #6b7a94;
}
[data-slot=progress] {
  background: #161920;
  border: 1px solid #4a566b;
  border-radius: 3px;
}
[data-slot=progress-indicator] {
  background: repeating-linear-gradient(90deg, #3ad43a 0 8px, transparent 8px 10px);
}
[data-slot=dialog-content] {
  background: #232730 !important;
  border: 2px solid #4a5568 !important;
  border-radius: 6px 6px 3px 3px !important;
}
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=dropdown-menu-sub-content],
[data-slot=context-menu-content],
[data-slot=context-menu-sub-content],
[data-slot=menubar-content],
[data-slot=menubar-sub-content],
[data-slot=select-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  background: #242831 !important;
  border: 1px solid #4a566b !important;
  border-radius: 0 !important;
  box-shadow: 2px 2px 8px rgba(0, 0, 0, 0.45) !important;
}
[data-slot=dropdown-menu-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=dropdown-menu-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-radio-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=menubar-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=command-item]:is(:hover, [data-selected=true], [aria-selected=true]) {
  background: #2f68c8 !important;
  color: #ffffff !important;
  border-radius: 0 !important;
}
[data-slot=dropdown-menu-item]:is(:hover, [data-highlighted]) *,
[data-slot=dropdown-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]) *,
[data-slot=command-item]:is(:hover, [data-selected=true], [aria-selected=true]) * {
  color: #ffffff !important;
}
::-webkit-scrollbar-thumb {
  background: linear-gradient(90deg, #3c4659 0%, #2d3545 100%);
  border: 1px solid #526078;
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 千禧蓝

以千禧年初明朗鲜活的蓝调与暖米黄配色为核心，浅色模式清爽明快，深色模式沉稳深邃。

## 设计特点

- **明朗渐变顶栏与分区侧栏**：顶栏采用多段皇家蓝渐变与亮白文字；侧栏以蓝紫渐变托底，所有导航分组收进白边淡蓝任务卡片，视觉层次清晰且易于辨识。
- **绿宝石主按钮与暖米黄工具条**：侧栏底部配备高光蓝底操作栏与醒目的绿宝石主功能键；工作区顶栏采用温润的暖米黄渐变条，搭配悬停亮起金橙内描边的实体按键。
- **细腻原生控件细节**：选项卡顶部带橙金标识条，复选框配翠绿对勾，进度条采用绿色分段方块，阅读与对话主视口保持干净纯白。`,revision:`demo-millennium-blue`},{id:`builtin:aero-glass`,name:`Aero`,description:`通透的天光毛玻璃美学：斜纹高光玻璃顶栏、双段镜面反射按钮、天蓝外光晕与液态翠绿进度条。`,author:`折栈`,version:`1.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f7fafd`,sidebar:`#eef5fc`,foreground:`#16202c`,primary:`#1f6fb8`,titlebar:`#98c7ed`,card:`#ffffff`,border:`#8eb2d4`,radius:`5px`,borderWidth:`1px`,shadow:`inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 4px 12px rgba(25, 65, 115, 0.14)`,style:`glass`},dark:{background:`#181d26`,sidebar:`#1d2430`,foreground:`#edf2fa`,primary:`#2f78c8`,titlebar:`#24344a`,card:`#212836`,border:`#48607e`,radius:`5px`,borderWidth:`1px`,shadow:`inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 6px 16px rgba(0, 0, 0, 0.42)`,style:`glass`}},codeTheme:{light:`github`,dark:`nord`},lightCss:`/* Aero · 浅色通透天蓝毛玻璃 */
:root {
  --font-sans: "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif;
  --theme-radius-sm: 3px;
  --theme-radius-md: 4px;
  --theme-radius-lg: 7px;
  --theme-radius-xl: 8px;
  --radius: 4px;
  --card-radius: 7px;
  --nav-radius: 3px;
  --segmented-radius: 4px;
  --segmented-item-radius: 3px;
  --card-shadow: 0 6px 18px rgba(18, 56, 102, 0.16), inset 0 0 0 1px rgba(255, 255, 255, 0.85);

  /* Aero 斜向玻璃反光纹理 + 50% 双段镜面高光 */
  --aero-streaks: linear-gradient(118deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.52) 16%,
    rgba(255, 255, 255, 0.08) 19%,
    rgba(255, 255, 255, 0.44) 36%,
    rgba(255, 255, 255, 0.04) 41%,
    rgba(255, 255, 255, 0.38) 64%,
    rgba(255, 255, 255, 0.06) 70%,
    rgba(255, 255, 255, 0.3) 88%,
    rgba(255, 255, 255, 0) 100%);
  --aero-glass-bar: var(--aero-streaks),
    linear-gradient(180deg,
      #cbe5fa 0%,
      #a1cef2 47%,
      #78b4e6 50%,
      #95c6ef 86%,
      #b7dcf8 100%);
  --aero-glass-card-bar: var(--aero-streaks),
    linear-gradient(180deg,
      #d6ecfc 0%,
      #a9d2f2 47%,
      #84bce9 50%,
      #add5f4 100%);
  --aero-taskbar: var(--aero-streaks),
    linear-gradient(180deg,
      rgba(154, 202, 240, 0.94) 0%,
      rgba(74, 138, 198, 0.92) 47%,
      rgba(36, 98, 160, 0.96) 50%,
      rgba(76, 146, 208, 0.96) 100%);
  --aero-orb: linear-gradient(180deg,
    #9aeaff 0%,
    #34aee8 42%,
    #0b66b5 50%,
    #1482d4 82%,
    #66dcff 100%);
  --aero-orb-hover: linear-gradient(180deg,
    #baf2ff 0%,
    #4cc2f8 42%,
    #1479cc 50%,
    #2298eb 82%,
    #88e6ff 100%);
  --aero-glass-btn: linear-gradient(180deg,
    rgba(255, 255, 255, 0.82) 0%,
    rgba(235, 246, 255, 0.58) 48%,
    rgba(196, 224, 248, 0.45) 50%,
    rgba(234, 246, 255, 0.72) 100%);
  --aero-btn-bg: linear-gradient(180deg, #f6f6f6 0%, #ebebeb 48%, #dddddd 50%, #cfcfcf 100%);
  --aero-btn-hover: linear-gradient(180deg, #ecf8fe 0%, #d8f0fc 48%, #bce5fc 50%, #a5d9f6 100%);
  --aero-btn-active: linear-gradient(180deg, #e5f4fc 0%, #c2e4f6 48%, #96d0ef 50%, #6cb6de 100%);
  --aero-sel-bg: linear-gradient(180deg, #e2f1fd 0%, #c2e0fa 48%, #a6d0f6 50%, #c6e2fc 100%);
  --aero-hover-row: linear-gradient(180deg, #f5fafe 0%, #e4f1fd 48%, #d4e8fc 50%, #e6f3fe 100%);

  --background: #ffffff;
  --foreground: #14202e;
  --card: #ffffff;
  --card-foreground: #14202e;
  --popover: #ffffff;
  --popover-foreground: #14202e;
  --muted: #edf4fb;
  --muted-foreground: #465a70;
  --border: #9cb9d6;
  --input: #95adc6;
  --accent: #dcecfb;
  --accent-foreground: #0a2a54;
  --primary: #1a6cb5;
  --primary-foreground: #ffffff;
  --secondary: #e8f1fa;
  --secondary-foreground: #14202e;
  --unread-indicator: #1a6cb5;
  --destructive: #cb3320;
  --ring: #3c7fb1;

  --titlebar-bg: var(--aero-glass-bar);
  --titlebar-foreground: #0b223d;
  --titlebar-window-control-foreground: #14202e;
  --titlebar-border: 1px solid #5985b0;
  --sidebar: linear-gradient(180deg, #edf5fc 0%, #ddebfa 100%);
  --sidebar-foreground: #16283c;
  --sidebar-muted-foreground: #475e78;
  --sidebar-accent: #c2e0fa;
  --sidebar-accent-foreground: #0a2a54;
  --sidebar-border: #7ea3c7;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: transparent;
  --theme-sidebar-selection: #c2e0fa;
  --theme-sidebar-press: #a6d0f6;

  --reader-background: #ffffff;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: #d2e1f0;
}

/* 1. Aero 斜纹反光玻璃窗体顶栏 */
.application-menu {
  background: var(--aero-glass-bar);
  color: #0b223d;
  border-bottom: 1px solid #5985b0;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.88);
}
.application-menu [data-slot=menubar-trigger] {
  color: #0b223d;
  font-weight: 500;
  text-shadow: 0 0 8px rgba(255, 255, 255, 0.95), 0 0 4px rgba(255, 255, 255, 0.9);
  border-radius: 3px;
}
.application-menu [data-slot=menubar-trigger]:hover,
.application-menu [data-slot=menubar-trigger][data-state=open] {
  background: var(--aero-btn-hover);
  border: 1px solid #3c7fb1;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.9), 0 0 8px rgba(72, 185, 255, 0.65);
}
.window-controls {
  gap: 1px;
  padding-inline-end: 6px;
}
.window-controls button {
  background: var(--aero-glass-btn) !important;
  color: #142234 !important;
  border: 1px solid rgba(46, 82, 118, 0.6) !important;
  border-radius: 0 0 4px 4px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.88);
  width: 28px;
  min-height: 20px;
  height: 20px;
  margin-top: 0;
}
.window-controls button:hover {
  background: linear-gradient(180deg, #dcf4ff 0%, #8cd6ff 48%, #3baef2 50%, #7fd4ff 100%) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 0 10px rgba(72, 185, 255, 0.9);
}
.window-controls button:last-child {
  width: 42px;
  background: linear-gradient(180deg, #f4a498 0%, #e56d5c 48%, #cc321e 50%, #de5542 100%) !important;
  color: #ffffff !important;
  border-color: rgba(110, 28, 18, 0.72) !important;
}
.window-controls button:last-child:hover {
  background: linear-gradient(180deg, #ffc2b8 0%, #f67e6d 48%, #e23822 50%, #f26652 100%) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 0 12px rgba(242, 72, 48, 0.95);
}

/* 2. 工作区玻璃顶栏 + 侧栏玻璃顶栏：斜纹天蓝玻璃 + 白色标题光晕 */
.sidebar-titlebar {
  background: var(--aero-glass-bar);
  border-bottom: 1px solid #6b95be;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.88);
}
.workspace-toolbar,
.reader-toolbar,
.chat-header,
.inline-chat-header {
  background: var(--aero-glass-bar);
  border-bottom: 1px solid #6b95be;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 2px 6px rgba(25, 72, 125, 0.12);
}
.workspace-toolbar h1,
.articles-heading h1,
.articles-heading > span,
.chat-header h1,
.reader-toolbar-title {
  color: #0b223d;
  text-shadow: 0 0 10px #ffffff, 0 0 6px #ffffff, 0 0 2px #ffffff;
}

/* 玻璃顶栏上的胶囊玻璃按钮（双段反光 + 悬停天蓝外光晕） */
.workspace-toolbar button:not([data-slot=tabs-trigger]),
.toolbar-actions button:not([data-slot=tabs-trigger]),
.reader-toolbar button:not([data-slot=tabs-trigger]),
.chat-header button:not([data-slot=tabs-trigger]),
.view-toolbar button:not([data-slot=tabs-trigger]),
.sidebar-toggle button {
  background: var(--aero-glass-btn) !important;
  color: #102a49 !important;
  border: 1px solid rgba(56, 98, 142, 0.52) !important;
  border-radius: 4px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 1px 2px rgba(18, 56, 102, 0.14) !important;
  transition: box-shadow 140ms ease, border-color 140ms ease;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.view-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.sidebar-toggle button:hover:not(:disabled) {
  background: var(--aero-btn-hover) !important;
  border-color: #2c74b3 !important;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.95), 0 0 8px rgba(72, 192, 255, 0.78) !important;
  color: #082346 !important;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):active:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):active:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):active:not(:disabled),
.workspace-toolbar button[data-active=true],
.workspace-toolbar button[aria-pressed=true],
.workspace-toolbar button[aria-expanded=true] {
  background: var(--aero-btn-active) !important;
  border-color: #245c90 !important;
  box-shadow: inset 0 1px 2px rgba(0, 42, 82, 0.28) !important;
}

/* 瀑布流/列表切换与分段控件：玻璃底座 + 双段冰蓝激活项 */
[data-slot=tabs-list][data-orientation=horizontal] {
  background: rgba(255, 255, 255, 0.42);
  border: 1px solid rgba(56, 98, 142, 0.5) !important;
  border-radius: 4px;
  padding: 2px;
  gap: 2px;
  box-shadow: inset 0 1px 2px rgba(18, 56, 102, 0.14), 0 1px 0 rgba(255, 255, 255, 0.65);
}
[data-slot=tabs-trigger] {
  background: transparent !important;
  color: #173457 !important;
  border: 1px solid transparent !important;
  border-radius: 3px !important;
}
[data-slot=tabs-trigger]:hover:not([data-state=on]) {
  background: rgba(255, 255, 255, 0.6) !important;
  border-color: rgba(60, 127, 177, 0.55) !important;
}
[data-slot=tabs-trigger][data-state=active] {
  background: var(--aero-sel-bg) !important;
  color: #082346 !important;
  border-color: #3c7fb1 !important;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.92), 0 0 5px rgba(72, 185, 255, 0.45) !important;
  font-weight: 600;
}

/* 3. 侧栏：通透淡天蓝磨砂窗格 + Aero 冰蓝双段玻璃选中胶囊 + 底部发光玻璃任务栏 */
.glass-sidebar {
  background: linear-gradient(180deg, #eff6fd 0%, #dfecfa 100%);
  border-inline-end: 1px solid #7ea3c7;
  box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.9);
}
.glass-sidebar .nav-item.sidebar-search {
  background: linear-gradient(180deg, #ffffff 0%, #f5fafe 100%) !important;
  color: #465a70 !important;
  border: 1px solid #8aa9c8 !important;
  border-radius: 3px;
  box-shadow: inset 0 1px 2px rgba(20, 56, 98, 0.1), 0 1px 0 rgba(255, 255, 255, 0.9);
}
.glass-sidebar .nav-item.sidebar-search:hover {
  border-color: #3c7fb1 !important;
  box-shadow: inset 0 1px 2px rgba(20, 56, 98, 0.08), 0 0 6px rgba(72, 185, 255, 0.55);
}
.sidebar-search kbd,
kbd {
  background: var(--aero-btn-bg);
  color: #1f3247;
  border: 1px solid #96a8ba;
  border-radius: 3px;
  box-shadow: inset 0 1px 0 #ffffff;
}
.glass-sidebar .nav-section-heading,
.glass-sidebar .settings-nav-heading {
  color: #1a4f8c !important;
  font-weight: 600;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.8);
}
.glass-sidebar .nav-item,
.settings-workspace-nav button,
.settings-nav button,
.chat-sidebar-row > button {
  background: transparent;
  border: 1px solid transparent;
  box-shadow: none;
  color: #16283c;
  border-radius: 3px;
}
.glass-sidebar .nav-item:hover:not(.sidebar-search):not(.is-current):not([aria-current=page]):not(.nav-tree-row .nav-item):not(.chat-sidebar-row .nav-item),
.nav-tree-row:not(:has(.nav-item[aria-current=page])):hover,
.chat-sidebar-row:not(:has(> button[aria-current=page])):hover:where(:has(> button:not(:disabled))),
.settings-workspace-nav button:not([aria-current=page]):hover,
.settings-nav button:not([aria-pressed=true]):hover {
  background: var(--aero-hover-row) !important;
  border: 1px solid #9ec4ea;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.9);
  border-radius: 3px;
}

/* 三页侧栏统一选中态：Aero 双段冰蓝玻璃胶囊 */
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.feed-nav .nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: var(--aero-sel-bg) !important;
  border: 1px solid #6b97c7 !important;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.88), 0 1px 3px rgba(25, 84, 152, 0.18) !important;
}
.nav-item.is-current,
.nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) > button,
.nav-tree-row:has(.nav-item[aria-current=page]) > button {
  color: #082346 !important;
  font-weight: 500;
}
.nav-item.is-current :is(svg, .animated-glyph, .nav-count),
.nav-item[aria-current=page] :is(svg, .animated-glyph, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph),
.settings-nav button[aria-pressed=true] :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button[aria-current=page]) :is(svg, .animated-glyph),
.nav-tree-row:has(.nav-item[aria-current=page]) :is(svg, .animated-glyph, .nav-count) {
  color: #134a8e !important;
}
.nav-section-heading button {
  background: var(--aero-glass-btn) !important;
  color: #1b4b85 !important;
  border: 1px solid rgba(105, 145, 190, 0.55) !important;
  border-radius: 3px !important;
}
.nav-section-heading button:hover {
  background: var(--aero-btn-hover) !important;
  border-color: #3c7fb1 !important;
  box-shadow: 0 0 6px rgba(72, 185, 255, 0.6) !important;
}

/* 底部 Aero 玻璃任务栏 + 发光蓝宝石工作区切换键 */
.workspace-footer {
  background: var(--aero-taskbar);
  border-top: 1px solid #2e5d8c;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.78);
  padding: 5px 8px !important;
}
.workspace-footer .workspace-tabs {
  background: rgba(14, 38, 70, 0.34) !important;
  border: 1px solid rgba(255, 255, 255, 0.42) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger] {
  color: rgba(255, 255, 255, 0.86) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active] {
  background: var(--aero-orb) !important;
  color: #ffffff !important;
  border: 1px solid #124578 !important;
  box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.9), 0 0 10px rgba(76, 206, 255, 0.75) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active]:hover {
  background: var(--aero-orb-hover) !important;
  box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.96), 0 0 14px rgba(102, 222, 255, 0.98) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active] :is(svg, .animated-glyph) {
  color: #ffffff !important;
}
.workspace-footer #open-settings,
.workspace-footer #open-ai-settings {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.52) 0%, rgba(255, 255, 255, 0.18) 48%, rgba(255, 255, 255, 0.08) 50%, rgba(255, 255, 255, 0.28) 100%) !important;
  color: #ffffff !important;
  border: 1px solid rgba(255, 255, 255, 0.62) !important;
  border-radius: 3px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72) !important;
}
.workspace-footer #open-settings:hover,
.workspace-footer #open-ai-settings:hover {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(190, 232, 255, 0.42) 50%, rgba(150, 215, 255, 0.58) 100%) !important;
  box-shadow: 0 0 10px rgba(120, 220, 255, 0.9), inset 0 1px 0 rgba(255, 255, 255, 0.95) !important;
}

/* 4. Frutiger Aero 天光画布 + 迷你玻璃窗框卡片 */
.masonry-scroll {
  background:
    radial-gradient(640px 360px at 18% 0%, rgba(152, 212, 255, 0.34), transparent 70%),
    radial-gradient(560px 340px at 88% 12%, rgba(182, 234, 255, 0.28), transparent 70%),
    linear-gradient(180deg, #e8f2fc 0%, #f4f9fe 100%);
}
.article-card {
  background: #ffffff;
  border: 1px solid #6b96c2;
  border-radius: 7px;
  box-shadow: 0 5px 16px rgba(18, 56, 102, 0.14), inset 0 0 0 1px rgba(255, 255, 255, 0.88);
  overflow: hidden;
  transition: border-color 150ms ease, box-shadow 150ms ease, transform 150ms ease;
}
.article-card::before {
  content: '';
  display: block;
  height: 13px;
  background: var(--aero-glass-card-bar);
  border-bottom: 1px solid #7ca4cc;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.88);
}
.article-card:hover {
  border-color: #2b78be;
  box-shadow: 0 8px 22px rgba(26, 108, 188, 0.24), 0 0 10px rgba(72, 192, 255, 0.45);
  transform: translateY(-1px);
}
.article-card.is-selected {
  background: #eef6fe !important;
  border-color: #2b78be !important;
  box-shadow: 0 0 0 2px rgba(56, 152, 232, 0.38), 0 6px 18px rgba(26, 108, 188, 0.2) !important;
}
.article-row {
  background: #ffffff;
  border-bottom: 1px solid #e2edf8;
}
.article-row:hover:not(.is-selected) {
  background: #eff7fe;
}
.article-row.is-selected {
  background: var(--aero-sel-bg) !important;
  color: #082346 !important;
  border-bottom-color: #7da2ce;
}
.article-quick-actions {
  background: var(--aero-glass-bar);
  border: 1px solid #6b95be;
  border-radius: 5px;
  box-shadow: 0 4px 12px rgba(18, 56, 102, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  padding: 2px;
}
.library-empty [data-slot=empty-icon],
.library-empty [data-slot=empty-media],
.reader-empty [data-slot=empty-icon] {
  background: var(--aero-glass-card-bar);
  border: 1px solid #6b95be;
  border-radius: 7px;
  color: #134a8e;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 4px 12px rgba(25, 84, 152, 0.16);
}

/* 5. 阅读器：纯白通透文档区 */
.reader-pane {
  background: #ffffff;
  border-inline-start: 1px solid #7ea3c7;
}
.reader-prose {
  --article-link: #145ca8;
  --article-code-bg: #eef5fc;
}
.reader-prose blockquote {
  background: #f2f8fe;
  border-inline-start: 3px solid #3c7fb1;
  border-radius: 4px;
}
.reader-prose pre,
.reader-code-block {
  border: 1px solid #b5cce3;
  border-radius: 4px;
  background: #f6fafe;
}
.reader-prose :not(pre) > code,
.chat-message :not(pre) > code {
  background: #edf5fc;
  border: 1px solid #c3d8ec;
  border-radius: 3px;
}

/* 6. AI 对话工作区：纯白清爽视口 + 斜纹 Aero 玻璃输入底座 + 蓝宝石发送键 */
.chat-workspace {
  background: #ffffff;
}
.chat-composer-form {
  background: var(--aero-glass-card-bar) !important;
  border: 1px solid #6b95be !important;
  border-radius: 7px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 6px 18px rgba(18, 56, 102, 0.16) !important;
  padding: 8px !important;
}
.chat-input[data-slot=textarea] {
  background: #ffffff !important;
  color: #14202e !important;
  border: 1px solid #8aa9c8 !important;
  border-radius: 4px !important;
  box-shadow: inset 0 1px 2px rgba(20, 56, 98, 0.1) !important;
  padding: 8px 10px !important;
  margin-bottom: 6px;
}
.chat-composer-toolbar button,
.chat-composer-actions button {
  background: var(--aero-glass-btn) !important;
  color: #102a49 !important;
  border: 1px solid rgba(56, 98, 142, 0.55) !important;
  border-radius: 4px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9) !important;
}
.chat-composer-toolbar button:hover:not(:disabled),
.chat-composer-actions button:hover:not(:disabled):not([type=submit]):not([data-variant=default]) {
  background: var(--aero-btn-hover) !important;
  border-color: #2c74b3 !important;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.95), 0 0 8px rgba(72, 192, 255, 0.72) !important;
}
.chat-composer-actions button[type=submit],
.chat-composer-actions button[data-variant=default] {
  background: var(--aero-orb) !important;
  color: #ffffff !important;
  border: 1px solid #124578 !important;
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.85), 0 0 8px rgba(76, 206, 255, 0.65) !important;
}
.chat-composer-actions button[type=submit]:hover:not(:disabled),
.chat-composer-actions button[data-variant=default]:hover:not(:disabled) {
  background: var(--aero-orb-hover) !important;
}
.chat-chip {
  background: var(--aero-glass-btn);
  border: 1px solid #7ea3c7;
  border-radius: 4px;
  color: #0b2c59;
}
.chat-user-stack > p {
  background: linear-gradient(180deg, #f2f8fe 0%, #e4f1fd 100%);
  color: #102236;
  border: 1px solid #96bce3;
  border-radius: 6px;
  box-shadow: inset 0 1px 0 #ffffff, 0 2px 6px rgba(25, 84, 152, 0.1);
}
.chat-workspace-panel {
  background: #edf5fc;
  border-inline-start: 1px solid #7ea3c7;
}
.chat-workspace-panel-header {
  background: var(--aero-glass-bar);
  border-bottom: 1px solid #6b95be;
}
.chat-workspace-panel-body {
  background: #ffffff;
  border: 1px solid #95b5d4;
  margin: 6px;
}

/* 7. 设置页：Aero 控制面板淡天蓝画布 + 玻璃边框分组卡 */
.settings-workspace,
.settings-body {
  background: linear-gradient(180deg, #ecf4fc 0%, #f5fafe 100%);
}
[data-slot=setting-card] {
  background: #ffffff !important;
  border: 1px solid #a4c1de !important;
  border-radius: 6px !important;
  box-shadow: 0 3px 10px rgba(25, 72, 125, 0.08), inset 0 1px 0 #ffffff;
}

/* 8. 全套 Aero 双段高光控件 */
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button) {
  background: var(--aero-btn-bg);
  color: #14202e;
  border: 1px solid #707070;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.8);
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button):hover:not(:disabled) {
  background: var(--aero-btn-hover);
  border-color: #3c7fb1;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.92), 0 0 6px rgba(72, 192, 255, 0.55);
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button):active:not(:disabled) {
  background: var(--aero-btn-active);
  border-color: #2c628b;
  box-shadow: inset 0 1px 2px rgba(0, 42, 82, 0.25);
}
[data-slot=button][data-variant=default]:not(.nav-item) {
  background: linear-gradient(180deg, #62baf8 0%, #2a87d6 48%, #1569b8 50%, #2682d4 100%);
  color: #ffffff;
  border: 1px solid #18558f;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.48), 0 0 6px rgba(72, 192, 255, 0.55);
}
[data-slot=button][data-variant=default]:not(.nav-item):hover:not(:disabled) {
  background: linear-gradient(180deg, #7cc9ff 0%, #3a99e8 48%, #1e7ad0 50%, #3594e6 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.7), 0 0 10px rgba(72, 192, 255, 0.85);
}
[data-slot=button][data-variant=destructive]:not(.nav-item) {
  background: linear-gradient(180deg, #f3998d 0%, #df5e4d 48%, #c72e1b 50%, #d84b38 100%);
  color: #ffffff;
  border: 1px solid #8a2012;
  border-radius: 3px;
}

[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #ffffff;
  color: #14202e;
  border: 1px solid #95adc6;
  border-radius: 3px;
  box-shadow: inset 0 1px 2px rgba(20, 56, 98, 0.08);
}
[data-slot=input]:hover,
[data-slot=textarea]:hover,
[data-slot=select-trigger]:hover {
  border-color: #3c7fb1;
  box-shadow: 0 0 5px rgba(72, 192, 255, 0.45);
}

[data-slot=checkbox] {
  background: linear-gradient(135deg, #e2e9f2 0%, #ffffff 100%);
  border: 1px solid #74889c;
  border-radius: 2px;
  color: #144f99 !important;
}
[data-slot=checkbox]:hover:not(:disabled) {
  border-color: #3c7fb1;
  background: var(--aero-btn-hover);
  box-shadow: 0 0 5px rgba(72, 192, 255, 0.6);
}
[data-slot=checkbox][data-state=checked],
[data-slot=checkbox][data-state=indeterminate] {
  background: var(--aero-btn-hover) !important;
  border-color: #3c7fb1 !important;
  color: #144f99 !important;
}
[data-slot=checkbox-indicator] {
  color: #144f99 !important;
}

[data-slot=switch] {
  background: linear-gradient(180deg, #d7e2ee 0%, #edf3fa 100%);
  border: 1px solid #8aa4bf;
  box-shadow: inset 0 1px 2px rgba(20, 56, 98, 0.16);
}
[data-slot=switch][data-state=checked] {
  background: linear-gradient(180deg, #62c4ff 0%, #2488d8 48%, #156eb8 50%, #2e92e0 100%);
  border-color: #18558f;
}
[data-slot=switch-thumb] {
  background: var(--aero-btn-bg);
  border: 1px solid #68788a;
  box-shadow: inset 0 1px 0 #ffffff;
}
[data-slot=slider-track] {
  background: linear-gradient(180deg, #d5e0ec 0%, #edf3fa 100%);
  border: 1px solid #96aec7;
}
[data-slot=slider-thumb] {
  background: var(--aero-btn-bg);
  border: 1px solid #68788a;
  border-radius: 3px;
}
[data-slot=slider-thumb]:hover {
  background: var(--aero-btn-hover);
  border-color: #3c7fb1;
  box-shadow: 0 0 6px rgba(72, 192, 255, 0.72);
}
[data-slot=progress] {
  background: linear-gradient(180deg, #f3f3f3 0%, #e5e5e5 48%, #d8d8d8 50%, #e6e6e6 100%);
  border: 1px solid #b5b5b5;
  border-radius: 3px;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.14);
}
[data-slot=progress-indicator] {
  background: linear-gradient(180deg, #cdffcd 0%, #98f098 46%, #06b025 50%, #30d848 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.75), 0 0 8px rgba(20, 215, 65, 0.55);
}

/* 弹窗、下拉菜单与子菜单：Aero 玻璃厚边框 + 冰蓝双段高亮胶囊 */
[data-slot=dialog-content] {
  background: #f4f8fd !important;
  border: 1px solid #527ea8 !important;
  border-radius: 8px !important;
  box-shadow: 0 16px 40px rgba(14, 46, 88, 0.32), 0 0 0 4px rgba(148, 200, 242, 0.45), inset 0 0 0 1px rgba(255, 255, 255, 0.9) !important;
}
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=dropdown-menu-sub-content],
[data-slot=context-menu-content],
[data-slot=context-menu-sub-content],
[data-slot=menubar-content],
[data-slot=menubar-sub-content],
[data-slot=select-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  background: #ffffff !important;
  border: 1px solid #7ea3c7 !important;
  border-radius: 5px !important;
  box-shadow: 0 6px 20px rgba(18, 52, 92, 0.24), inset 0 0 0 1px rgba(255, 255, 255, 0.95) !important;
}
[data-slot=dropdown-menu-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=dropdown-menu-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-radio-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=menubar-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=command-item]:is(:hover, [data-selected=true], [aria-selected=true]) {
  background: var(--aero-sel-bg) !important;
  color: #082346 !important;
  box-shadow: inset 0 0 0 1px #6b97c7 !important;
  border-radius: 3px !important;
}

::-webkit-scrollbar-thumb {
  background: linear-gradient(90deg, #f3f7fb 0%, #dde8f4 48%, #cce0f2 50%, #e2edf8 100%);
  border: 1px solid #94aec8;
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: var(--aero-btn-hover);
  border-color: #3c7fb1;
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* Aero · 深色烟熏暮蓝玻璃 */
:root {
  --font-sans: "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif;
  --theme-radius-sm: 3px;
  --theme-radius-md: 4px;
  --theme-radius-lg: 7px;
  --theme-radius-xl: 8px;
  --radius: 4px;
  --card-radius: 7px;
  --nav-radius: 3px;
  --segmented-radius: 4px;
  --segmented-item-radius: 3px;
  --card-shadow: 0 6px 20px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.14);

  --aero-streaks: linear-gradient(118deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.16) 16%,
    rgba(255, 255, 255, 0.02) 19%,
    rgba(255, 255, 255, 0.14) 36%,
    rgba(255, 255, 255, 0.02) 41%,
    rgba(255, 255, 255, 0.12) 64%,
    rgba(255, 255, 255, 0.02) 70%,
    rgba(255, 255, 255, 0.09) 88%,
    rgba(255, 255, 255, 0) 100%);
  --aero-glass-bar: var(--aero-streaks),
    linear-gradient(180deg, #425d7d 0%, #2a405a 47%, #1c2e44 50%, #29415e 100%);
  --aero-glass-card-bar: var(--aero-streaks),
    linear-gradient(180deg, #3e5775 0%, #273b54 47%, #1b2b40 50%, #29405c 100%);
  --aero-taskbar: var(--aero-streaks),
    linear-gradient(180deg, rgba(50, 78, 112, 0.95) 0%, rgba(28, 48, 72, 0.95) 47%, rgba(15, 28, 46, 0.98) 50%, rgba(30, 52, 80, 0.96) 100%);
  --aero-orb: linear-gradient(180deg, #88e6ff 0%, #289ee2 42%, #0c62ab 50%, #157bc7 82%, #52d0ff 100%);
  --aero-orb-hover: linear-gradient(180deg, #aaf0ff 0%, #40b4f4 42%, #1475c6 50%, #2290e4 82%, #7be0ff 100%);
  --aero-glass-btn: linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(180, 212, 245, 0.14) 48%, rgba(82, 122, 168, 0.16) 50%, rgba(140, 182, 224, 0.22) 100%);
  --aero-btn-bg: linear-gradient(180deg, #3c4657 0%, #303948 48%, #252c38 50%, #2d3544 100%);
  --aero-btn-hover: linear-gradient(180deg, #486c96 0%, #345882 48%, #23456c 50%, #325b8a 100%);
  --aero-btn-active: linear-gradient(180deg, #1f3957 0%, #294a70 100%);
  --aero-sel-bg: linear-gradient(180deg, #3f6896 0%, #2d5380 48%, #20426b 50%, #2f5785 100%);
  --aero-hover-row: linear-gradient(180deg, rgba(102, 168, 238, 0.24) 0%, rgba(68, 132, 204, 0.18) 100%);

  --background: #171d26;
  --foreground: #edf2fa;
  --card: #212836;
  --card-foreground: #edf2fa;
  --popover: #222a38;
  --popover-foreground: #edf2fa;
  --muted: #242c3a;
  --muted-foreground: #96a8c0;
  --border: #38485e;
  --input: #485d78;
  --accent: #274469;
  --accent-foreground: #eef5ff;
  --primary: #2f78c8;
  --primary-foreground: #ffffff;
  --secondary: #283242;
  --secondary-foreground: #edf2fa;
  --unread-indicator: #68beff;
  --destructive: #e05a4a;
  --ring: #58b4ff;

  --titlebar-bg: var(--aero-glass-bar);
  --titlebar-foreground: #eef5ff;
  --titlebar-window-control-foreground: #eef5ff;
  --titlebar-border: 1px solid #101722;
  --sidebar: linear-gradient(180deg, #1f2837 0%, #17202e 100%);
  --sidebar-foreground: #e2eaf6;
  --sidebar-muted-foreground: #92a5bf;
  --sidebar-accent: #2d5380;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #121822;
  --sidebar-border-width: 1px;
  --theme-sidebar-hover: transparent;
  --theme-sidebar-selection: #2d5380;
  --theme-sidebar-press: #20426b;

  --reader-background: #171d26;
  --glass-highlight: #4c627e;
  --scrollbar-thumb: #3c4b61;
}

.application-menu {
  background: var(--aero-glass-bar);
  color: #eef5ff;
  border-bottom: 1px solid #101722;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
}
.window-controls {
  gap: 1px;
  padding-inline-end: 6px;
}
.window-controls button {
  background: var(--aero-glass-btn) !important;
  color: #eef5ff !important;
  border: 1px solid rgba(255, 255, 255, 0.3) !important;
  border-radius: 0 0 4px 4px !important;
  width: 28px;
  min-height: 20px;
  height: 20px;
}
.window-controls button:hover {
  background: linear-gradient(180deg, #6ec8ff 0%, #3498e0 48%, #1d74ba 50%, #38a0eb 100%) !important;
  box-shadow: 0 0 10px rgba(72, 185, 255, 0.9);
}
.window-controls button:last-child {
  width: 42px;
  background: linear-gradient(180deg, #e07c70 0%, #c74736 48%, #a62516 50%, #c23f2e 100%) !important;
}
.window-controls button:last-child:hover {
  box-shadow: 0 0 12px rgba(242, 72, 48, 0.95);
}

.sidebar-titlebar {
  background: var(--aero-glass-bar);
  border-bottom: 1px solid #121b28;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
}
.workspace-toolbar,
.reader-toolbar,
.chat-header,
.inline-chat-header {
  background: var(--aero-glass-bar);
  border-bottom: 1px solid #121b28;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
}
.workspace-toolbar button:not([data-slot=tabs-trigger]),
.toolbar-actions button:not([data-slot=tabs-trigger]),
.reader-toolbar button:not([data-slot=tabs-trigger]),
.chat-header button:not([data-slot=tabs-trigger]),
.view-toolbar button:not([data-slot=tabs-trigger]),
.sidebar-toggle button {
  background: var(--aero-glass-btn) !important;
  color: #eef5ff !important;
  border: 1px solid rgba(155, 200, 245, 0.34) !important;
  border-radius: 4px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22) !important;
}
.workspace-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.toolbar-actions button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.reader-toolbar button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.chat-header button:not([data-slot=tabs-trigger]):hover:not(:disabled),
.sidebar-toggle button:hover:not(:disabled) {
  background: var(--aero-btn-hover) !important;
  border-color: #6ab4f5 !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0 8px rgba(72, 192, 255, 0.65) !important;
}
.workspace-toolbar button[data-active=true],
.workspace-toolbar button[aria-pressed=true],
.workspace-toolbar button[aria-expanded=true] {
  background: var(--aero-btn-active) !important;
  border-color: #6ab4f5 !important;
}

[data-slot=tabs-list][data-orientation=horizontal] {
  background: rgba(16, 24, 36, 0.55);
  border: 1px solid rgba(155, 200, 245, 0.32) !important;
  border-radius: 4px;
  padding: 2px;
  gap: 2px;
}
[data-slot=tabs-trigger] {
  background: transparent !important;
  color: #cfe0f5 !important;
  border: 1px solid transparent !important;
  border-radius: 3px !important;
}
[data-slot=tabs-trigger][data-state=active] {
  background: var(--aero-sel-bg) !important;
  color: #ffffff !important;
  border-color: #6ab4f5 !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28) !important;
  font-weight: 600;
}

.glass-sidebar {
  background: linear-gradient(180deg, #1f2837 0%, #17202e 100%);
  border-inline-end: 1px solid #121822;
}
.glass-sidebar .nav-item.sidebar-search {
  background: #141a24 !important;
  color: #dce6f5 !important;
  border: 1px solid #485d78 !important;
  border-radius: 3px;
}
.glass-sidebar .nav-section-heading,
.glass-sidebar .settings-nav-heading {
  color: #8cc6ff !important;
  font-weight: 600;
}
.glass-sidebar .nav-item,
.settings-workspace-nav button,
.settings-nav button,
.chat-sidebar-row > button {
  background: transparent;
  border: 1px solid transparent;
  box-shadow: none;
  border-radius: 3px;
}
.glass-sidebar .nav-item:hover:not(.sidebar-search):not(.is-current):not([aria-current=page]):not(.nav-tree-row .nav-item):not(.chat-sidebar-row .nav-item),
.nav-tree-row:not(:has(.nav-item[aria-current=page])):hover,
.chat-sidebar-row:not(:has(> button[aria-current=page])):hover:where(:has(> button:not(:disabled))),
.settings-workspace-nav button:not([aria-current=page]):hover,
.settings-nav button:not([aria-pressed=true]):hover {
  background: var(--aero-hover-row) !important;
  border-color: rgba(110, 185, 255, 0.45);
  border-radius: 3px;
}
.nav-selected-surface,
.nav-tree-row:has(.nav-item[aria-current=page]),
.feed-nav .nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) {
  background: var(--aero-sel-bg) !important;
  border: 1px solid #6ab4f5 !important;
  border-radius: 3px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 0 8px rgba(72, 185, 255, 0.3) !important;
}
.nav-item.is-current,
.nav-item[aria-current=page],
.settings-workspace-nav button[aria-current=page],
.settings-nav button[aria-pressed=true],
.chat-sidebar-row:has(> button[aria-current=page]) > button,
.nav-tree-row:has(.nav-item[aria-current=page]) > button {
  color: #ffffff !important;
  font-weight: 500;
}
.nav-item.is-current :is(svg, .animated-glyph, .nav-count),
.nav-item[aria-current=page] :is(svg, .animated-glyph, .nav-count),
.settings-workspace-nav button[aria-current=page] :is(svg, .animated-glyph),
.settings-nav button[aria-pressed=true] :is(svg, .animated-glyph),
.chat-sidebar-row:has(> button[aria-current=page]) :is(svg, .animated-glyph),
.nav-tree-row:has(.nav-item[aria-current=page]) :is(svg, .animated-glyph, .nav-count) {
  color: #bfe2ff !important;
}
.workspace-footer {
  background: var(--aero-taskbar);
  border-top: 1px solid #3c597d;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
  padding: 5px 8px !important;
}
.workspace-footer .workspace-tabs {
  background: rgba(10, 18, 30, 0.52) !important;
  border: 1px solid rgba(155, 200, 245, 0.3) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger] {
  color: #cfe0f5 !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active] {
  background: var(--aero-orb) !important;
  color: #ffffff !important;
  border: 1px solid #4ca6e8 !important;
  box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.72), 0 0 12px rgba(76, 206, 255, 0.65) !important;
}
.workspace-footer .workspace-tabs [data-slot=tabs-trigger][data-state=active]:hover {
  background: var(--aero-orb-hover) !important;
  box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.88), 0 0 16px rgba(102, 222, 255, 0.9) !important;
}
.workspace-footer #open-settings,
.workspace-footer #open-ai-settings {
  background: var(--aero-glass-btn) !important;
  color: #eef5ff !important;
  border: 1px solid rgba(255, 255, 255, 0.3) !important;
  border-radius: 3px !important;
}

.masonry-scroll {
  background:
    radial-gradient(640px 360px at 18% 0%, rgba(56, 128, 210, 0.16), transparent 70%),
    linear-gradient(180deg, #171e2a 0%, #141a24 100%);
}
.article-card {
  background: #212836;
  border: 1px solid #455c7a;
  border-radius: 7px;
  overflow: hidden;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.38);
}
.article-card::before {
  content: '';
  display: block;
  height: 13px;
  background: var(--aero-glass-card-bar);
  border-bottom: 1px solid #16202e;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
}
.article-card:hover {
  border-color: #6ab4f5;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.5), 0 0 10px rgba(72, 192, 255, 0.4);
}
.article-card.is-selected {
  background: #25364e !important;
  border-color: #6ab4f5 !important;
}
.article-row {
  background: #171d26;
  border-bottom: 1px solid #283242;
}
.article-row.is-selected {
  background: var(--aero-sel-bg) !important;
  color: #ffffff !important;
}

.reader-pane {
  background: #171d26;
  border-inline-start: 1px solid #2c384a;
}
.reader-prose {
  --article-link: #7ac4ff;
  --article-code-bg: #222a38;
}
.reader-prose blockquote {
  background: #202836;
  border-inline-start: 3px solid #4ca6e8;
}
.reader-prose pre,
.reader-code-block {
  border: 1px solid #3a4b63;
  background: #141922;
}

.chat-workspace {
  background: #171d26;
}
.chat-composer-form {
  background: var(--aero-glass-card-bar) !important;
  border: 1px solid #4a6485 !important;
  border-radius: 7px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2) !important;
  padding: 8px !important;
}
.chat-input[data-slot=textarea] {
  background: #141922 !important;
  color: #edf2fa !important;
  border: 1px solid #485d78 !important;
  border-radius: 4px !important;
  padding: 8px 10px !important;
  margin-bottom: 6px;
}
.chat-composer-toolbar button,
.chat-composer-actions button {
  background: var(--aero-glass-btn) !important;
  color: #edf2fa !important;
  border: 1px solid rgba(155, 200, 245, 0.34) !important;
  border-radius: 4px !important;
}
.chat-composer-toolbar button:hover:not(:disabled),
.chat-composer-actions button:hover:not(:disabled):not([type=submit]):not([data-variant=default]) {
  background: var(--aero-btn-hover) !important;
  border-color: #6ab4f5 !important;
  box-shadow: 0 0 8px rgba(72, 192, 255, 0.6) !important;
}
.chat-composer-actions button[type=submit],
.chat-composer-actions button[data-variant=default] {
  background: var(--aero-orb) !important;
  color: #ffffff !important;
  border: 1px solid #4ca6e8 !important;
}
.chat-user-stack > p {
  background: #23344d;
  color: #edf2fa;
  border: 1px solid #43628a;
  border-radius: 6px;
}
.chat-workspace-panel {
  background: #1f2837;
  border-inline-start: 1px solid #121822;
}
.chat-workspace-panel-header {
  background: var(--aero-glass-bar);
  border-bottom: 1px solid #121822;
}
.chat-workspace-panel-body {
  background: #151a23;
  border: 1px solid #3c4d66;
  margin: 6px;
}

.settings-workspace,
.settings-body {
  background: #19202c;
}
[data-slot=setting-card] {
  background: #212836 !important;
  border: 1px solid #38485e !important;
  border-radius: 6px !important;
}

[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button) {
  background: var(--aero-btn-bg);
  color: #edf2fa;
  border: 1px solid #4e627d;
  border-radius: 3px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
}
[data-slot=button]:is([data-variant=outline], [data-variant=secondary]):not(.nav-item):not([data-slot=menubar-trigger]):not([data-slot=tabs-trigger]):not(.settings-nav button):not(.chat-sidebar-row > button):hover:not(:disabled) {
  background: var(--aero-btn-hover);
  border-color: #6ab4f5;
  box-shadow: 0 0 8px rgba(72, 192, 255, 0.6);
}
[data-slot=button][data-variant=default]:not(.nav-item) {
  background: linear-gradient(180deg, #4b9ae0 0%, #2f78c8 48%, #2062ad 50%, #2b74c2 100%);
  color: #ffffff;
  border: 1px solid #6ab4f5;
  border-radius: 3px;
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  background: #141922;
  color: #edf2fa;
  border: 1px solid #485d78;
  border-radius: 3px;
}
[data-slot=checkbox] {
  background: #141922;
  border: 1px solid #556d8c;
  border-radius: 2px;
  color: #72c4ff !important;
}
[data-slot=checkbox][data-state=checked],
[data-slot=checkbox][data-state=indeterminate] {
  background: var(--aero-sel-bg) !important;
  border-color: #6ab4f5 !important;
  color: #ffffff !important;
}
[data-slot=checkbox-indicator] {
  color: #ffffff !important;
}
[data-slot=switch] {
  background: #141922;
  border: 1px solid #485d78;
}
[data-slot=switch][data-state=checked] {
  background: var(--aero-orb);
}
[data-slot=switch-thumb] {
  background: var(--aero-btn-bg);
  border: 1px solid #6a82a3;
}
[data-slot=progress] {
  background: #141922;
  border: 1px solid #485d78;
  border-radius: 3px;
}
[data-slot=progress-indicator] {
  background: linear-gradient(180deg, #98f5a8 0%, #3ad455 48%, #189e32 50%, #2ec449 100%);
}
[data-slot=dialog-content] {
  background: #202734 !important;
  border: 1px solid #5a7ba3 !important;
  border-radius: 8px !important;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.58), 0 0 0 4px rgba(58, 102, 152, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.24) !important;
}
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=dropdown-menu-sub-content],
[data-slot=context-menu-content],
[data-slot=context-menu-sub-content],
[data-slot=menubar-content],
[data-slot=menubar-sub-content],
[data-slot=select-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  background: #222a38 !important;
  border: 1px solid #4e6582 !important;
  border-radius: 5px !important;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.16) !important;
}
[data-slot=dropdown-menu-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=dropdown-menu-checkbox-item]:is(:hover, [data-highlighted]),
[data-slot=dropdown-menu-radio-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-item]:is(:hover, [data-highlighted]),
[data-slot=context-menu-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=menubar-item]:is(:hover, [data-highlighted]),
[data-slot=menubar-sub-trigger]:is(:hover, [data-highlighted], [data-state=open]),
[data-slot=command-item]:is(:hover, [data-selected=true], [aria-selected=true]) {
  background: var(--aero-sel-bg) !important;
  color: #ffffff !important;
  box-shadow: inset 0 0 0 1px #6ab4f5 !important;
  border-radius: 3px !important;
}
::-webkit-scrollbar-thumb {
  background: linear-gradient(90deg, #3c4b61 0%, #2d384a 48%, #252f40 50%, #323f54 100%);
  border: 1px solid #4e6380;
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: var(--aero-btn-hover);
  border-color: #6ab4f5;
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# Aero

以通透的冷蓝毛玻璃与镜面高光为核心视觉语言：浅色模式清澈明亮如天光映照，深色模式如深邃暮蓝烟熏玻璃。

## 设计特点

- **斜纹反光玻璃顶栏与光晕标题**：顶部玻璃栏自带斜向高光纹理与上下双段镜面渐变，标题文字伴随柔和白光光晕；窗口控制键与玻璃胶囊按键在悬停时散发天蓝外光晕。
- **双段镜面反射控件体系**：按钮、选项卡、下拉高亮项与侧栏选中胶囊均采用上半高光、下半深泽的双段玻璃质感，搭配精致的白色内描边。
- **通透窗框与清澈细节**：瀑布流卡片配斜纹反光玻璃顶条与轻盈天光画布，底部配半透明玻璃栏与发光蓝宝石主按键，进度条呈现液态翠绿光泽。`,revision:`demo-aero-glass`},{id:`builtin:terminal`,name:`终端`,description:`极客 CLI 与工程仪表盘：全等宽排版、虚线分栏、LED 状态灯与磷光焦点边框。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`style`,modes:[`light`,`dark`],preview:{light:{background:`#f1f5f2`,sidebar:`#e6ede8`,foreground:`#11241c`,primary:`#0e7a4b`,titlebar:`#dce7df`,card:`#f8fbf9`,border:`#88a898`,radius:`2px`,borderWidth:`1px`,style:`terminal`},dark:{background:`#0a0f0d`,sidebar:`#0f1714`,foreground:`#d4f5e4`,primary:`#34f59a`,titlebar:`#080d0b`,card:`#111b17`,border:`#244738`,radius:`2px`,borderWidth:`1px`,shadow:`0 0 10px rgba(52, 245, 154, 0.14)`,style:`terminal`}},codeTheme:{light:`base16/atelier-forest-light`,dark:`ir-black`},lightCss:`/* 终端 Terminal · 浅色模式（工程蓝图纸带） */
:root {
  --font-sans: ui-monospace, "SF Mono", "Cascadia Code", "JetBrains Mono", Menlo, Consolas, "PingFang SC", monospace;
  --font-display: ui-monospace, "SF Mono", "Cascadia Code", "JetBrains Mono", Menlo, Consolas, "PingFang SC", monospace;
  --theme-radius-sm: 1px;
  --theme-radius-md: 2px;
  --theme-radius-lg: 2px;
  --theme-radius-xl: 3px;
  --radius: 2px;
  --card-radius: 2px;
  --nav-radius: 2px;
  --segmented-radius: 2px;
  --segmented-item-radius: 1px;
  --card-shadow: none;

  --background: #f1f5f2;
  --foreground: #11241c;
  --card: #f8fbf9;
  --card-foreground: #11241c;
  --popover: #f4f8f5;
  --popover-foreground: #11241c;
  --muted: #e3ece6;
  --muted-foreground: #456355;
  --border: #9db8aa;
  --input: #7da18e;
  --accent: #d3e7db;
  --accent-foreground: #092016;
  --primary: #0e7a4b;
  --primary-foreground: #f4fbf7;
  --secondary: #dfeae3;
  --secondary-foreground: #11241c;
  --unread-indicator: #0e7a4b;
  --destructive: #c4322d;
  --ring: #0e7a4b;

  --titlebar-bg: #dce7df;
  --titlebar-foreground: #11241c;
  --titlebar-border: 1px dashed #7da18e;
  --sidebar: #e6ede8;
  --sidebar-foreground: #11241c;
  --sidebar-muted-foreground: #456355;
  --sidebar-accent: rgba(14, 122, 75, 0.14);
  --sidebar-accent-foreground: #073822;
  --sidebar-border: #8aa899;
  --sidebar-border-width: 1px;
  --sidebar-border-style: dashed;
  --theme-sidebar-hover: rgba(14, 122, 75, 0.08);
  --theme-sidebar-selection: rgba(14, 122, 75, 0.15);
  --theme-sidebar-press: rgba(14, 122, 75, 0.22);

  --reader-background: #f6faf7;
  --glass-highlight: #ffffff;
  --scrollbar-thumb: rgba(14, 122, 75, 0.42);
}

/* 细工程点阵底纹 */
.reading-workspace,
.article-pane {
  background-color: var(--background);
  background-image: radial-gradient(rgba(14, 122, 75, 0.12) 1px, transparent 1px);
  background-size: 16px 16px;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 1px dashed #7da18e;
  font-size: 12px;
}
.glass-sidebar {
  border-right: 1px dashed var(--sidebar-border);
}
.glass-sidebar .nav-item.sidebar-search {
  border: 1px solid var(--input);
  background: var(--card);
  border-radius: 2px;
}
.sidebar-search kbd,
kbd {
  border: 1px solid var(--primary);
  color: var(--primary);
  background: rgba(14, 122, 75, 0.08);
  border-radius: 1px;
}
.nav-section-heading h2 {
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-size: 11px;
}
.nav-section-heading h2::before {
  content: "// ";
  color: var(--primary);
}
.nav-selected-surface {
  border: 1px solid var(--primary);
  background: rgba(14, 122, 75, 0.13);
}
.nav-item.is-current::after {
  content: "●";
  font-size: 8px;
  color: var(--primary);
  margin-inline-start: 4px;
}
.nav-tree-row:has(.nav-item[aria-current=page]) {
  border: 1px solid var(--primary);
  background: rgba(14, 122, 75, 0.13);
}

.workspace-toolbar {
  border-bottom: 1px dashed var(--border);
  background: rgba(241, 245, 242, 0.92);
}
.article-card {
  border-radius: 2px;
  border: 1px solid var(--border);
  background: var(--card);
  background-image: linear-gradient(135deg, rgba(14, 122, 75, 0.05) 0, transparent 18px);
}
.article-card:hover {
  border-color: var(--primary);
  box-shadow: 0 0 0 1px var(--primary);
}
.article-item:not(.is-read) .article-source::before {
  border-radius: 1px;
  width: 6px;
  height: 6px;
  box-shadow: 0 0 5px rgba(14, 122, 75, 0.55);
}
.article-row {
  border-bottom: 1px dashed var(--border);
}
.article-row.is-selected {
  background: rgba(14, 122, 75, 0.12);
}
.article-row.is-selected::before {
  width: 3px;
  background: var(--primary);
}

.reader-prose {
  --article-link: #0e7a4b;
  --article-code-bg: #e3ece6;
}
.reader-prose blockquote {
  border-inline-start: 2px dashed var(--primary);
  background: rgba(14, 122, 75, 0.06);
  color: var(--foreground);
}
.reader-prose pre,
.reader-code-block {
  border: 1px solid var(--input);
  border-radius: 2px;
}

[data-slot=button] {
  border-radius: 2px;
  letter-spacing: 0.02em;
}
[data-slot=button][data-variant=outline] {
  border: 1px solid var(--input);
  background: var(--card);
}
[data-slot=button][data-variant=outline]:hover {
  border-color: var(--primary);
  color: var(--primary);
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  border-radius: 2px;
  border: 1px solid var(--input);
  background: var(--card);
}
[data-slot=switch] {
  border-radius: 2px;
  border: 1px solid var(--input);
}
[data-slot=switch-thumb] {
  border-radius: 1px;
}
[data-slot=checkbox] {
  border-radius: 1px;
  border: 1px solid var(--input);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  border: 1px dashed var(--input);
  background: var(--muted);
  padding: 2px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: var(--primary);
  color: var(--primary-foreground);
  box-shadow: none;
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  border-radius: 2px;
  border: 1px solid var(--primary);
  box-shadow: 0 8px 24px rgba(17, 36, 28, 0.14);
}
[data-slot=progress] {
  border-radius: 1px;
  border: 1px solid var(--input);
}
[data-slot=progress-indicator] {
  background-image: repeating-linear-gradient(90deg, var(--primary) 0 8px, rgba(255, 255, 255, 0.25) 8px 10px);
}
::-webkit-scrollbar-thumb {
  border-radius: 1px;
}

.workspace-tab-list::before {
  display: none;
}`,darkCss:`/* 终端 Terminal · 深色模式（磷光 CLI 仪表盘） */
:root {
  --font-sans: ui-monospace, "SF Mono", "Cascadia Code", "JetBrains Mono", Menlo, Consolas, "PingFang SC", monospace;
  --font-display: ui-monospace, "SF Mono", "Cascadia Code", "JetBrains Mono", Menlo, Consolas, "PingFang SC", monospace;
  --theme-radius-sm: 1px;
  --theme-radius-md: 2px;
  --theme-radius-lg: 2px;
  --theme-radius-xl: 3px;
  --radius: 2px;
  --card-radius: 2px;
  --nav-radius: 2px;
  --segmented-radius: 2px;
  --segmented-item-radius: 1px;
  --card-shadow: 0 0 14px rgba(52, 245, 154, 0.06);

  --background: #0a0f0d;
  --foreground: #d4f5e4;
  --card: #101915;
  --card-foreground: #d4f5e4;
  --popover: #111d18;
  --popover-foreground: #d4f5e4;
  --muted: #15241e;
  --muted-foreground: #77ab91;
  --border: #234536;
  --input: #2e5d48;
  --accent: #183428;
  --accent-foreground: #58ffb0;
  --primary: #34f59a;
  --primary-foreground: #06150e;
  --secondary: #162a22;
  --secondary-foreground: #d4f5e4;
  --unread-indicator: #f5b841;
  --destructive: #ff6b6b;
  --ring: #34f59a;

  --titlebar-bg: #070b09;
  --titlebar-foreground: #9fe6c3;
  --titlebar-border: 1px dashed #254d3c;
  --sidebar: #0d1512;
  --sidebar-foreground: #c7f0dc;
  --sidebar-muted-foreground: #6ea388;
  --sidebar-accent: rgba(52, 245, 154, 0.14);
  --sidebar-accent-foreground: #58ffb0;
  --sidebar-border: #234536;
  --sidebar-border-width: 1px;
  --sidebar-border-style: dashed;
  --theme-sidebar-hover: rgba(52, 245, 154, 0.08);
  --theme-sidebar-selection: rgba(52, 245, 154, 0.16);
  --theme-sidebar-press: rgba(52, 245, 154, 0.24);

  --reader-background: #0c1310;
  --glass-highlight: #34f59a;
  --scrollbar-thumb: rgba(52, 245, 154, 0.42);
}

.reading-workspace,
.article-pane {
  background-color: var(--background);
  background-image:
    radial-gradient(rgba(52, 245, 154, 0.12) 1px, transparent 1px),
    repeating-linear-gradient(0deg, rgba(52, 245, 154, 0.025) 0 1px, transparent 1px 4px);
  background-size: 18px 18px, 100% 4px;
}

.application-menu {
  background: var(--titlebar-bg);
  color: var(--titlebar-foreground);
  border-bottom: 1px dashed #254d3c;
  font-size: 12px;
}
.glass-sidebar {
  border-right: 1px dashed var(--sidebar-border);
}
.glass-sidebar .nav-item.sidebar-search {
  border: 1px solid var(--input);
  background: #080d0b;
  border-radius: 2px;
}
.sidebar-search kbd,
kbd {
  border: 1px solid var(--primary);
  color: var(--primary);
  background: rgba(52, 245, 154, 0.1);
  border-radius: 1px;
}
.nav-section-heading h2 {
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-size: 11px;
}
.nav-section-heading h2::before {
  content: "// ";
  color: var(--primary);
}
.nav-selected-surface {
  border: 1px solid var(--primary);
  background: rgba(52, 245, 154, 0.14);
  box-shadow: inset 0 0 12px rgba(52, 245, 154, 0.12);
}
.nav-item.is-current::after {
  content: "●";
  font-size: 8px;
  color: var(--primary);
  margin-inline-start: 4px;
}
.nav-tree-row:has(.nav-item[aria-current=page]) {
  border: 1px solid var(--primary);
  background: rgba(52, 245, 154, 0.14);
}

.workspace-toolbar {
  border-bottom: 1px dashed var(--border);
  background: rgba(10, 15, 13, 0.94);
}
.article-card {
  border-radius: 2px;
  border: 1px solid var(--border);
  background: var(--card);
  box-shadow: var(--card-shadow);
}
.article-card:hover {
  border-color: var(--primary);
  box-shadow: 0 0 16px rgba(52, 245, 154, 0.2);
}
.article-item:not(.is-read) .article-source::before {
  border-radius: 1px;
  width: 6px;
  height: 6px;
  box-shadow: 0 0 8px rgba(245, 184, 65, 0.85);
}
.article-row {
  border-bottom: 1px dashed var(--border);
}
.article-row.is-selected {
  background: rgba(52, 245, 154, 0.12);
}
.article-row.is-selected::before {
  width: 3px;
  background: var(--primary);
  box-shadow: 0 0 8px var(--primary);
}

.reader-prose {
  --article-link: #34f59a;
  --article-code-bg: #14211c;
}
.reader-prose blockquote {
  border-inline-start: 2px dashed var(--primary);
  background: rgba(52, 245, 154, 0.06);
  color: var(--foreground);
}
.reader-prose pre,
.reader-code-block {
  border: 1px solid var(--input);
  border-radius: 2px;
}

[data-slot=button] {
  border-radius: 2px;
  letter-spacing: 0.02em;
}
[data-slot=button][data-variant=default] {
  box-shadow: 0 0 12px rgba(52, 245, 154, 0.25);
}
[data-slot=button][data-variant=outline] {
  border: 1px solid var(--input);
  background: #0d1612;
}
[data-slot=button][data-variant=outline]:hover {
  border-color: var(--primary);
  color: var(--primary);
  box-shadow: 0 0 10px rgba(52, 245, 154, 0.16);
}
[data-slot=input],
[data-slot=textarea],
[data-slot=select-trigger] {
  border-radius: 2px;
  border: 1px solid var(--input);
  background: #090f0c;
}
[data-slot=switch] {
  border-radius: 2px;
  border: 1px solid var(--input);
}
[data-slot=switch-thumb] {
  border-radius: 1px;
}
[data-slot=checkbox] {
  border-radius: 1px;
  border: 1px solid var(--input);
}
[data-slot=tabs-list][data-orientation=horizontal] {
  border: 1px dashed var(--input);
  background: #0b1310;
  padding: 2px;
}
[data-slot=tabs-list][data-orientation=horizontal] [data-slot=tabs-trigger][data-state=active] {
  background: var(--primary);
  color: var(--primary-foreground);
  box-shadow: 0 0 10px rgba(52, 245, 154, 0.28);
}
[data-slot=dialog-content],
[data-slot=popover-content],
.inline-chat-floating,
.selection-toolbar,
[data-slot=dropdown-menu-content],
[data-slot=context-menu-content],
[data-slot=menubar-content],
[data-slot=hover-card-content],
[data-slot=toast] {
  border-radius: 2px;
  border: 1px solid var(--primary);
  box-shadow: 0 0 24px rgba(52, 245, 154, 0.16), 0 12px 32px rgba(0, 0, 0, 0.6);
}
[data-slot=progress] {
  border-radius: 1px;
  border: 1px solid var(--input);
  background: #090f0c;
}
[data-slot=progress-indicator] {
  background-image: repeating-linear-gradient(90deg, var(--primary) 0 8px, rgba(0, 0, 0, 0.35) 8px 10px);
}
::-webkit-scrollbar-thumb {
  border-radius: 1px;
}

.workspace-tab-list::before {
  display: none;
}`,readme:`# 终端（Terminal）

为开发者与极客打造的命令行与工程仪表盘美学：浅色如精密工程蓝图，深色如磷光翠绿 CLI 终端。

## 设计亮点

- **全等宽字体体系**：导航、列表、按钮、卡片与元数据统一使用等宽字体，数值与时间自然对齐。
- **工程虚线与微网格底纹**：纯 CSS 点阵/扫描线底纹与虚线分栏，零外部资源依赖。
- **仪表盘交互细节**：侧栏分组带 \`//\` 注释前缀，未读状态呈 LED 指示灯，进度条采用分段格栅样式，深色模式配柔和磷光边框。`,revision:`demo-terminal`}];function L(){return!0}function Ar(){let e=L();if(typeof window>`u`)return{enabled:e,embeddedPreview:!1,embedMode:`full`,widget:``,scene:`today`,todayStyle:`bento`,settingsTab:`appearance`,themeId:`default`,mode:`light`,articleId:`demo-art-1`,categoryId:`cat-arch`};let t=new URLSearchParams(window.location.search),n=new Set([`today`,`articles`,`reader`,`category`,`chat`,`settings`,`notes`]),r=t.get(`widget`)||``,i=n.has(r)?r:``,a=t.get(`scene`)||i||`today`,o=n.has(a)?a:`today`,s=t.get(`todayStyle`)||`bento`,c=new Set([`bento`,`editorial`,`digest`,`focus`]).has(s)?s:`bento`,l=(t.get(`mode`)||t.get(`previewMode`)||`light`)===`dark`?`dark`:`light`;return{enabled:e,embeddedPreview:t.get(`embeddedPreview`)===`1`,embedMode:t.get(`embed`)===`panel`?`panel`:`full`,widget:i,scene:o,todayStyle:c,settingsTab:t.get(`settingsTab`)||`appearance`,themeId:t.get(`theme`)||t.get(`previewTheme`)||`default`,mode:l,articleId:t.get(`article`)||`demo-art-1`,categoryId:t.get(`category`)||`cat-arch`}}var R=Date.now(),z=Math.floor(R/1e3),jr=new Date(R).toISOString(),B=jr.slice(0,10);function Mr(){let e=Ar(),t=e.scene===`category`?`category`:e.scene===`notes`?`notes`:e.scene===`articles`||e.scene===`reader`?`all`:`today`;return{developer_mode:!1,quit_on_window_close:!1,refresh_interval_minutes:30,notification_mode:`toast`,system_notification_mode:`background`,bell_badge_mode:`count`,ai_completion_notifications_enabled:!0,refresh_notifications_enabled:!0,refresh_toast_auto_dismiss:!0,article_share_count:5,article_share_summary_limit:240,web_image_fallback:!0,remote_images:`allow`,media_cache_enabled:!0,theme:e.mode,light_theme_id:e.themeId||`default`,dark_theme_id:e.themeId||`default`,article_view_mode:`masonry`,list_density:`comfortable`,list_thumbnail:`right`,masonry_image_mode:`cropped`,animation:`full`,follow_system_reduce_motion:!0,sidebar_collapsed:!1,settings_sidebar_collapsed:!1,settings_sidebar_width:220,sidebar_width:236,list_width:370,reader_layout:`fill`,reader_pinned:!1,reader_open:e.scene===`reader`,selected_scope_id:e.scene===`category`?e.categoryId:``,selected_scope:t,selected_article_id:e.scene===`reader`?e.articleId:``,scroll_anchors:{},reader_toolbar_pinned:[`favorite`,`translate`,`summary`,`chat`,`share`],settings_open_mode:`fullscreen`,reader_open_mode:`summary`,reader_auto_read:!0,reader_font_family:`theme`,reader_font_size:16,reader_line_height:1.75,reader_width:720,reader_image_wheel:`zoom`,reader_image_backdrop_close:!0,reader_code_theme:`follow-app`,chat_code_theme:`follow-app`,chat_file_preview_code_theme:`follow-app`,chat_toolbar_pinned:[`files`],chat_show_model_provider:!1,chat_generative_ui_enabled:!0,chat_default_workspace_dir:`~/Documents/Fealdhord`,chat_files_panel_width:320,chat_model_id:`demo-gpt-5`,chat_approval_mode:`ask`,chat_approval_presentation:`inline`,chat_busy_send_mode:`queue`,chat_max_retries:2,chat_max_model_rounds:200,chat_max_tool_calls:300,reader_outline:`ticks`,reader_translation_display:`bilingual`,list_show_translated:!0,selection_toolbar_enabled:!0,inline_chat_mode:`floating`,inline_chat_floating_width:440,inline_chat_floating_height:620,inline_chat_docked_width:420,log_retention_days:14,log_dir:`~/Library/Application Support/Fealdhord/logs`,auto_read_enabled:!1,auto_read_days:14,auto_read_basis:`fetched_at`,auto_read_skip_favorites:!0,custom_highlight_colors:[`#fef08a`,`#bbf7d0`,`#bfdbfe`],highlight_hover_note_enabled:!0,article_copy_format:`markdown`,chat_copy_format:`markdown`,clipboard_watch_enabled:!1,window_translucent_material:!0,command_palette_show_tabs:!0,default_theme_radius:`default`,default_theme_accent:`default`,default_theme_surface:`default`,default_theme_nav_style:`default`,default_theme_density:`default`,default_startup_scope:`today`,today_style:e.todayStyle,today_hidden_modules:[],today_briefing_refresh_hours:2,today_excluded_categories:[],today_excluded_feeds:[]}}var Nr=[{id:`cat-arch`,name:`工程与架构`,color:`#2563eb`,icon:`cpu`,unread_count:6,feed_count:2},{id:`cat-design`,name:`设计与排版`,color:`#a94434`,icon:`palette`,unread_count:4,feed_count:2},{id:`cat-ai`,name:`AI 与端侧智能`,color:`#7c3aed`,icon:`sparkles`,unread_count:5,feed_count:2}],V=[{id:`feed-go-weekly`,title:`Go Architecture Notes`,url:`https://go-arch.example/rss.xml`,site_url:`https://go-arch.example`,description:`深入探讨 Go 并发、SQLite 存储与跨平台桌面工程实践。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-arch`]},{id:`feed-local-first`,title:`Local-First Software`,url:`https://localfirst.example/feed.xml`,site_url:`https://localfirst.example`,description:`本地优先架构、离线检索与同步引擎前沿文章。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-arch`]},{id:`feed-type`,title:`Typography & Grid`,url:`https://typegrid.example/rss`,site_url:`https://typegrid.example`,description:`现代数字刊物、字体排版与多主题设计令牌研究。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-design`]},{id:`feed-paper`,title:`东方造物与纸墨`,url:`https://paper-ink.example/atom.xml`,site_url:`https://paper-ink.example`,description:`克制的界面美学、留白比例与阅读体验随笔。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-design`]},{id:`feed-ai-eng`,title:`Agentic Systems Review`,url:`https://agentic.example/feed`,site_url:`https://agentic.example`,description:`工具审批、MCP 协议与离线生成式 UI 工程实践。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-ai`]},{id:`feed-read-later`,title:`稍后读`,url:`fealdhord://read-later`,site_url:``,description:`手动保存的待读网页链接。`,system_kind:`read_later`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[]}];function H(e,t,n,r,i){let a=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${e}"/><stop offset="100%" stop-color="${t}"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><circle cx="650" cy="95" r="170" fill="${n}" fill-opacity="0.16"/><circle cx="150" cy="390" r="140" fill="${n}" fill-opacity="0.12"/><rect x="52" y="52" width="128" height="32" rx="16" fill="${n}" fill-opacity="0.22"/><text x="116" y="73" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="600" fill="${n}">${r}</text><text x="52" y="340" font-family="system-ui,-apple-system,sans-serif" font-size="30" font-weight="700" fill="#111827" fill-opacity="0.88">${i}</text><rect x="52" y="368" width="96" height="5" rx="2.5" fill="${n}"/></svg>`;return`data:image/svg+xml;charset=utf-8,${encodeURIComponent(a)}`}function Pr(){return[{id:`demo-art-1`,feed_id:`feed-local-first`,feed_title:`Local-First Software`,category_id:`cat-arch`,category_name:`工程与架构`,category_color:`#2563eb`,title:`Local-First Reading Engines: SQLite FTS5, WAL Mode, and Zero-Latency Search`,translated_title:`本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索`,url:`https://localfirst.example/articles/sqlite-fts5`,author:`Lin Chen`,summary:`在离线桌面客户端中结合 SQLite WAL 模式、FTS5 分词与增量索引，实现十万篇文章毫秒级检索与零阻塞刷新。`,translated_summary:`在离线桌面客户端中结合 SQLite WAL 模式、FTS5 分词与增量索引，实现十万篇文章毫秒级检索与零阻塞刷新。`,sort_at_sec:z-1800,is_read:!1,is_favorite:!0,read_minutes:6,score:9.5,score_reason:`信息增量高：给出可直接落地的 FTS5 触发器、读写并发策略与实测延迟数据。`,cover:{url:H(`#eff6ff`,`#dbeafe`,`#2563eb`,`LOCAL-FIRST`,`SQLite WAL + FTS5`),width:800,height:450,alt:`SQLite WAL 与 FTS5 架构封面`},html:`
        <p>本地优先（Local-First）软件的核心体验在于<strong>零等待交互</strong>：无论是切换订阅源、按关键词检索三年前的历史文章，还是在断网航班上阅读并批注长文，所有操作都直接命中本地 SQLite 数据库。</p>
        <h2>为什么选择 WAL + FTS5 组合</h2>
        <p>在传统的 RSS 客户端中，后台抓取线程写入新文章时往往会锁住整个数据库，导致前台翻页卡顿。启用 <code>PRAGMA journal_mode=WAL</code> 后，读事务与单写事务完全并发，主界面的文章列表查询可以稳定保持在 2ms 以内。</p>
        <pre><code class="language-sql">CREATE VIRTUAL TABLE articles_fts USING fts5(
  title, summary, content,
  tokenize = 'unicode61 remove_diacritics 2'
);</code></pre>
        <h2>增量索引与零阻塞写入管线</h2>
        <p>在订阅刷新高峰期，单次可能拉取上百篇新文章。通过将抓取解析与数据库写入拆分为有界批量事务（每批 32 篇提交一次），同时将 FTS5 触发器与封面元数据更新放在后台队列中执行，可以彻底消除 UI 主线程掉帧。</p>
        <h3>中文与多语种分词兼容</h3>
        <p>对于中英文混排的技术博客，除了内置的 <code>unicode61</code> 分词器，还可以配合三元组（trigram）索引回退策略，确保检索「双锚点」或「WAL 并发」这类短语时兼具高召回与低延迟。</p>
        <h2>双锚点高亮与离线资源托管</h2>
        <p>为了确保译文更新或版式切换后批注不丢失，推荐采用 W3C <code>TextQuoteSelector</code> 与 <code>TextPositionSelector</code> 双锚点定位，将高亮稳固附着在原文与译文段落两侧。</p>
        <h2>多语种流式翻译与段落对齐</h2>
        <p>翻译引擎按语义段落拆分 DOM 树，在不破坏行内代码、数学公式与超链接的前提下逐段流式返回译文，并把结果持久化到本地缓存表，二次打开同一篇文章时实现瞬时双语对照。</p>
        <h2>性能基准与内存占用实测</h2>
        <p>在十万篇文章样本库下，冷启动加载首屏耗时低于 120ms，全文检索 P99 延迟为 4.8ms，常驻内存稳定在 95MB 左右。</p>
        <blockquote>好的阅读工具应当像一本装帧精良的纸质书：翻开即读，安静克制，数据永远掌握在读者自己手中。</blockquote>
      `,text:`本地优先软件的核心体验在于零等待交互。启用 WAL 模式后读写完全并发，结合 FTS5 与 W3C 双锚点高亮实现毫秒级检索与稳固批注。`,translated_html:`
        <p>本地优先软件的核心体验在于零等待交互：所有文章、全文索引与高亮批注均保存在本地 SQLite 数据库中。</p>
      `},{id:`demo-art-2`,feed_id:`feed-type`,feed_title:`Typography & Grid`,category_id:`cat-design`,category_name:`设计与排版`,category_color:`#a94434`,title:`Multi-Theme Design Tokens: Balancing Contrast Across 18 Aesthetic Systems`,translated_title:`多主题设计令牌：如何在 18 套美学流派间保持对比度与可读性`,url:`https://typegrid.example/articles/design-tokens`,author:`Sora Takahashi`,summary:`从素笺宣纸、电子墨水到新粗野主义，拆解顶栏、侧栏、圆角、阴影与代码高亮联动的一体化主题包架构。`,translated_summary:`从素笺宣纸、电子墨水到新粗野主义，拆解顶栏、侧栏、圆角、阴影与代码高亮联动的一体化主题包架构。`,sort_at_sec:z-5400,is_read:!1,is_favorite:!1,read_minutes:5,score:9.2,score_reason:`系统梳理了多风格主题中语义令牌、表面层次与对比度自动校验的工程规范。`,cover:{url:H(`#fff7ed`,`#ffedd5`,`#a94434`,`DESIGN TOKENS`,`18 套美学流派主题`),width:800,height:450,alt:`多主题设计令牌封面`},html:`
        <p>真正有辨识度的主题体系，远不止替换几个强调色，而是通过<strong>表面层次、圆角、描边宽度、阴影质感与排版字体</strong>共同塑造出完整的空间氛围。</p>
        <h2>隔离预览与离线资产安全</h2>
        <p>主题包内的字体与纸张纹理通过本地离线路由托管，禁止外部网络请求，确保换肤过程毫秒级响应且零隐私泄露。</p>
      `,text:`真正有辨识度的主题体系通过表面层次、圆角、描边、阴影与字体共同塑造阅读空间氛围。`,translated_html:``},{id:`demo-art-3`,feed_id:`feed-ai-eng`,feed_title:`Agentic Systems Review`,category_id:`cat-ai`,category_name:`AI 与端侧智能`,category_color:`#7c3aed`,title:`Offline Generative UI & Tool Approval Boundaries in Personal Knowledge Tools`,translated_title:`个人知识工具中的离线生成式 UI 与工具权限审批边界`,url:`https://agentic.example/articles/generative-ui`,author:`Maya Patel`,summary:`探讨如何在桌面端结合 OpenUI 离线组件库、五维精选评估与按工具审批机制，让 AI 助手既强大又可控。`,translated_summary:`探讨如何在桌面端结合 OpenUI 离线组件库、五维精选评估与按工具审批机制，让 AI 助手既强大又可控。`,sort_at_sec:z-9200,is_read:!1,is_favorite:!0,read_minutes:7,score:9.3,score_reason:`清晰划分只读检索、审批写入与本地沙箱动作边界，具备很强工程参考价值。`,cover:{url:H(`#f5f3ff`,`#ede9fe`,`#7c3aed`,`GENERATIVE UI`,`离线 OpenUI 与审批边界`),width:800,height:450,alt:`离线生成式 UI 封面`},html:`
        <p>相比纯文本堆砌，离线生成式 UI 允许模型在本地安全渲染图表、对比矩阵、文章评分拆解与交互表单，让阅读总结一目了然。</p>
        <h2>审批边界与工作区文件</h2>
        <p>所有修改本地文件或执行命令的工具调用默认受审批卡片保护，产物则直接聚合在回复底部的「已编辑文件」与右侧工作区文件面板中。</p>
      `,text:`离线生成式 UI 允许模型在本地安全渲染图表、对比矩阵、文章评分拆解与交互表单。`,translated_html:``},{id:`demo-art-4`,feed_id:`feed-go-weekly`,feed_title:`Go Architecture Notes`,category_id:`cat-arch`,category_name:`工程与架构`,category_color:`#2563eb`,title:`Wails v3 桌面工程实践：原生窗口材质、跨平台打包与三渠道更新`,translated_title:`Wails v3 桌面工程实践：原生窗口材质、跨平台打包与三渠道更新`,url:`https://go-arch.example/articles/wails-v3-release`,author:`周明`,summary:`结合 GitHub Releases 与 Vercel 静态清单实现无 IP 限流的三渠道检查更新与 SHA-256 完整性校验。`,translated_summary:`结合 GitHub Releases 与 Vercel 静态清单实现无 IP 限流的三渠道检查更新与 SHA-256 完整性校验。`,sort_at_sec:z-14400,is_read:!1,is_favorite:!1,read_minutes:8,score:8.9,score_reason:`覆盖 macOS/Windows/Linux 多格式分发与无证书原地替换策略，实操性强。`,cover:{url:H(`#ecfeff`,`#cffafe`,`#0284c7`,`WAILS V3`,`跨平台桌面打包与更新`),width:800,height:450,alt:`Wails v3 桌面工程实践封面`},html:`
        <p>通过将轻量更新清单 JSON 托管在边缘 CDN，并将大体积安装包保留在 GitHub Releases，可以以极低成本支撑全球桌面客户端的稳定更新。</p>
      `,text:`结合 GitHub Releases 与 Vercel 静态清单实现三渠道检查更新与 SHA-256 校验。`,translated_html:``},{id:`demo-art-5`,feed_id:`feed-paper`,feed_title:`东方造物与纸墨`,category_id:`cat-design`,category_name:`设计与排版`,category_color:`#a94434`,title:`低频宝藏源上新：从宣纸花笺到屏幕留白的阅读节奏`,translated_title:`低频宝藏源上新：从宣纸花笺到屏幕留白的阅读节奏`,url:`https://paper-ink.example/articles/rhythm`,author:`沈砚`,summary:`42 天未更新的独立随笔站回归，讨论行高、字距与自然光下的低疲劳屏幕阅读。`,translated_summary:`42 天未更新的独立随笔站回归，讨论行高、字距与自然光下的低疲劳屏幕阅读。`,sort_at_sec:z-21600,is_read:!0,is_favorite:!1,read_minutes:4,score:8.8,score_reason:`难得的低频高质量原创随笔，视角独特。`,cover:{url:H(`#fafaf9`,`#f5f5f4`,`#78716c`,`RARE GEM`,`宣纸花笺与屏幕留白`),width:800,height:450,alt:`东方造物与纸墨封面`},html:`<p>克制的留白不是浪费空间，而是给读者留出思考和呼吸的停顿。</p>`,text:`克制的留白不是浪费空间，而是给读者留出思考和呼吸的停顿。`,translated_html:``},{id:`demo-art-6`,feed_id:`feed-read-later`,feed_title:`稍后读`,category_id:``,category_name:``,category_color:``,title:`Understanding Content-Security-Policy and Offline Sandboxes in Desktop WebViews`,translated_title:`理解桌面 WebView 中的内容安全策略与离线沙箱`,url:`https://security.example/webview-csp`,author:`Alex Wu`,summary:`收藏自剪贴板的深度技术文章，系统讲解桌面端 WebView 的脚本隔离与安全边界。`,translated_summary:`收藏自剪贴板的深度技术文章，系统讲解桌面端 WebView 的脚本隔离与安全边界。`,sort_at_sec:z-32e3,is_read:!1,is_favorite:!1,read_minutes:9,score:8.6,score_reason:`安全实践全面，适合作为稍后读深度精读。`,cover:{url:H(`#ecfdf5`,`#d1fae5`,`#059669`,`SECURITY`,`WebView CSP 与离线沙箱`),width:800,height:450,alt:`桌面 WebView 安全策略封面`},html:`<p>在桌面 WebView 应用中，严格限制外部脚本与资源加载能显著降低 XSS 与数据泄露风险。</p>`,text:`在桌面 WebView 应用中，严格限制外部脚本与资源加载能显著降低安全风险。`,translated_html:``}]}var Fr=[{id:`hl-1`,article_id:`demo-art-1`,article_title:`本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索`,feed_title:`Local-First Software`,quote:`启用 PRAGMA journal_mode=WAL 后，读事务与单写事务完全并发`,note:`折栈的数据库底座正是基于此实现零阻塞阅读与刷新。`,color:`#fef08a`,side:`original`,prefix:``,suffix:``,start_offset:0,end_offset:36,created_at:jr,updated_at:jr,updated_at_sec:z-1200}],Ir=[{id:`conv-demo-1`,title:`本周高分技术文章五维精选总结`,pinned:!0,createdAt:R-36e5,updatedAt:R-6e5},{id:`conv-demo-2`,title:`帮我设计一套低对比度护眼阅读主题`,pinned:!1,createdAt:R-864e5,updatedAt:R-432e5}],Lr={"conv-demo-1":[{id:`msg-1`,role:`user`,text:`帮我生成今天的订阅深度简报，并用离线生成式 UI 展示五维评分、图表、对比矩阵、时间线和偏好定制表单。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:R-12e5},{id:`msg-2`,role:`assistant`,text:`已为你检索今日订阅库中的 6 篇内容，并调用离线 **OpenUI** 引擎编排了完整的可交互知识工作台（支持在下方 5 个标签页中切换体验全部内置生成式 UI 组件）：

\`\`\`openui
root = Stack([briefing, kpiRow, editorCallout, showcaseTabs], "vertical", "md")

briefing = BriefingCard(
  "今日订阅深度简报 · 折栈 AI 编辑部",
  "${B}",
  "覆盖工程架构、设计系统与端侧 AI 共 6 篇文章，其中 3 篇入选高分精选，平均评分 9.3 分。",
  [
    "本地优先 SQLite WAL + FTS5 实现 2ms 级全文检索与零阻塞刷新",
    "18 套美学流派主题通过统一语义令牌与对比度校验保持一致可读性",
    "离线生成式 UI 与按工具权限审批让个人知识助手兼具交互力与安全性"
  ],
  [
    {label: "高分精选", value: "3 篇"},
    {label: "平均评分", value: "9.3"},
    {label: "专注阅读", value: "38 分钟"},
    {label: "低频宝藏源", value: "1 篇"}
  ]
)

kpiRow = StatsRow([
  {label: "今日收录", value: 6, unit: "篇", icon: "book-open", delta: "+20%"},
  {label: "精选命中率", value: "50%", icon: "sparkles", delta: "+12%"},
  {label: "连续阅读", value: 7, unit: "天", icon: "flame", delta: "新纪录"},
  {label: "工具审批", value: "100%", icon: "shield-check", delta: "可控"}
])

editorCallout = Callout(
  "所有图表、领域卡片与表单均在本地离线渲染",
  "你可以点击下方标签页浏览折栈内置的领域卡、8 类 Recharts 图表、对比矩阵、流程结构与双向绑定表单，点击任意文章卡片可直接跳转阅读器。",
  "tip",
  "sparkles"
)

showcaseTabs = Tabs([tabDomain, tabCharts, tabCompare, tabStructure, tabForm], "domain")

tabDomain = TabItem(
  "domain",
  "领域卡片",
  [domainTopGrid, articleList, digestAndCluster, paceAndGem, highlightAndFile, feedSection],
  "layers",
  "15 组件"
)

domainTopGrid = Grid([scoreCard, kpiMetricGrid], 2, "md")

scoreCard = ScoreBreakdown(
  "《本地优先阅读引擎》五维精选评估",
  9.5,
  10,
  "recommended",
  "信息增量高：给出可直接落地的 FTS5 触发器、WAL 读写并发策略与实测延迟数据。",
  [
    {label: "深度与洞见", score: 9.6, max: 10, reason: "直击离线读写并发核心"},
    {label: "信息增量", score: 9.5, max: 10, reason: "附带完整 SQL 与实测基准"},
    {label: "实用价值", score: 9.4, max: 10, reason: "可直接落地桌面端项目"},
    {label: "表达清晰度", score: 9.3, max: 10, reason: "结构紧凑、代码示例清晰"},
    {label: "长期复读率", score: 9.2, max: 10, reason: "适合作为架构参考手册"}
  ]
)

kpiMetricGrid = Stack([metricLatency, metricThemes], "vertical", "sm")
metricLatency = MetricCard("FTS5 检索 P99", "4.8", "ms", "-62%", "positive", "十万篇文章样本库实测", "zap")
metricThemes = MetricCard("内置美学主题", 18, "套", "双模式", "neutral", "浅/深色独立绑定与实时预览", "palette")

articleList = ArticleList(
  "今日高分精选文章",
  [artCard1, artCard2, artCard3],
  "点击任意卡片即可在折栈阅读器中直接打开",
  "star"
)
artCard1 = ArticleCard("本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索", "demo-art-1", "Local-First Software", "${B}", "结合 WAL 模式、FTS5 分词与增量索引实现十万篇文章毫秒级检索。", 9.5, "https://localfirst.example/articles/sqlite-fts5", true, true, ["SQLite", "架构", "精选"])
artCard2 = ArticleCard("多主题设计令牌：如何在 18 套美学流派间保持对比度与可读性", "demo-art-2", "Typography & Grid", "${B}", "拆解顶栏、侧栏、圆角、阴影与代码高亮联动的一体化主题包架构。", 9.2, "https://typegrid.example/articles/design-tokens", false, true, ["设计系统", "主题"])
artCard3 = ArticleCard("个人知识工具中的离线生成式 UI 与工具权限审批边界", "demo-art-3", "Agentic Systems Review", "${B}", "结合 OpenUI 离线组件库、五维精选评估与按工具审批机制。", 9.3, "https://agentic.example/articles/generative-ui", true, true, ["AI", "OpenUI"])

digestAndCluster = Grid([dailyDigest, topicCluster], 2, "md")
dailyDigest = DailyDigestCard(
  "${B}",
  "今日阅读重心集中在本地优先数据库引擎、多流派主题令牌与端侧 AI 交互范式，整体信息密度显著高于近 7 日均值。",
  ["SQLite WAL 消除后台刷新阻塞", "18 套主题共享统一对比度约束", "生成式 UI 让 AI 回复结构化可读"],
  ["本地优先", "设计令牌", "生成式 UI"],
  "基于今日简报生成一份本周技术复盘提纲"
)
topicCluster = TopicClusterCard(
  "桌面端本地优先工程实践",
  "两篇跨源文章共同指向同一个趋势：将核心索引、离线预览与配置留在本地，仅在边缘 CDN 托管轻量清单。",
  [
    {title: "本地优先阅读引擎：SQLite FTS5 与 WAL", articleId: "demo-art-1", feedName: "Local-First Software"},
    {title: "Wails v3 桌面工程实践：跨平台打包与三渠道更新", articleId: "demo-art-4", feedName: "Go Architecture Notes"}
  ]
)

paceAndGem = Grid([readingPace, gemAndMemory], 2, "md")
readingPace = ReadingPaceCard(
  1,
  6,
  38,
  7,
  [
    {label: "一", minutes: 24, active: true},
    {label: "二", minutes: 35, active: true},
    {label: "三", minutes: 28, active: true},
    {label: "四", minutes: 42, active: true},
    {label: "五", minutes: 31, active: true},
    {label: "六", minutes: 19, active: true},
    {label: "日", minutes: 38, active: true}
  ]
)
gemAndMemory = Stack([rareGem, onThisDay], "vertical", "sm")
rareGem = RareGemCard("低频宝藏源上新：从宣纸花笺到屏幕留白的阅读节奏", "东方造物与纸墨", "时隔 42 天恢复更新", "demo-art-5", "讨论行高、字距与自然光下的低疲劳屏幕阅读。")
onThisDay = OnThisDayCard("历史上的今天", [{periodLabel: "1 年前", title: "为什么极简阅读器需要克制的排版留白", articleId: "demo-art-5", feedName: "东方造物与纸墨", quote: "克制的留白是给读者留出思考的停顿。"}])

highlightAndFile = Grid([highlightCard, workspaceFile], 2, "md")
highlightCard = HighlightCard(
  "启用 PRAGMA journal_mode=WAL 后，读事务与单写事务完全并发",
  "折栈的数据库底座正是基于此实现零阻塞阅读与刷新。",
  "本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索",
  "demo-art-1",
  "yellow",
  "${B}"
)
workspaceFile = WorkspaceFileCard("briefings/${B}-digest.md", "今日订阅简报.md", "AI 自动归档的 Markdown 简报草稿", "Markdown")

feedSection = Stack([feedCard, subscribeList], "vertical", "sm")
feedCard = FeedCard("Local-First Software", "feed-local-first", "工程与架构", "专注离线优先架构、CRDT 与桌面端存储引擎的独立技术刊物。", 3, "cpu")
subscribeList = FeedSubscribeList(
  "推荐拓展订阅源",
  [
    FeedSubscribeCard("Ink & Switch Research", "https://www.inkandswitch.com/index.xml", "本地优先软件实验室的深度研究长文", "工程与架构", "月更", "高质量"),
    FeedSubscribeCard("Typography Notes", "https://typography.example/rss.xml", "关注中西文混排、网格系统与阅读体验", "设计与排版", "周更", "精选")
  ],
  "点击右侧 + 号即可直接打开折栈「添加订阅」弹窗",
  "rss",
  "grid"
)

tabCharts = TabItem(
  "charts",
  "8 类数据图表",
  [chartsGrid1, chartsGrid2, chartsGrid3, chartsGrid4],
  "bar-chart-3",
  "8 图表"
)

chartsGrid1 = Grid([areaChart, barChart], 2, "md")
areaChart = AreaChart(
  [
    {day: "周一", minutes: 24, articles: 4},
    {day: "周二", minutes: 35, articles: 6},
    {day: "周三", minutes: 28, articles: 5},
    {day: "周四", minutes: 42, articles: 7},
    {day: "周五", minutes: 31, articles: 5},
    {day: "周六", minutes: 19, articles: 3},
    {day: "周日", minutes: 38, articles: 6}
  ],
  "day",
  [{key: "minutes", label: "阅读时长(分)", color: "#2563eb"}],
  "近 7 日专注阅读趋势（AreaChart）",
  "累计 217 分钟，连续打卡 7 天",
  {icon: "trending-up", height: 210}
)
barChart = BarChart(
  [
    {cat: "工程架构", count: 14, featured: 6},
    {cat: "设计排版", count: 9, featured: 4},
    {cat: "端侧 AI", count: 12, featured: 5}
  ],
  "cat",
  [
    {key: "count", label: "总收录", color: "#94a3b8"},
    {key: "featured", label: "高分精选", color: "#7c3aed"}
  ],
  "分类收录与精选对比（BarChart）",
  "按近 7 日文章统计",
  {icon: "bar-chart-3", showLegend: true, height: 210}
)

chartsGrid2 = Grid([lineChart, pieChart], 2, "md")
lineChart = LineChart(
  [
    {week: "第 1 周", score: 8.4},
    {week: "第 2 周", score: 8.7},
    {week: "第 3 周", score: 9.0},
    {week: "第 4 周", score: 9.3}
  ],
  "week",
  [{key: "score", label: "精选均分", color: "#059669"}],
  "订阅信噪比演进（LineChart）",
  "启用五维筛选后持续提升",
  {icon: "activity", showDots: true, height: 210}
)
pieChart = PieChart(
  [
    {name: "工程与架构", value: 42, color: "#2563eb"},
    {name: "AI 与端侧智能", value: 33, color: "#7c3aed"},
    {name: "设计与排版", value: 25, color: "#a94434"}
  ],
  "本周阅读领域占比（PieChart）",
  "Donut 环图 + 中心指标",
  {icon: "pie-chart", donut: true, centerValue: "35 篇", centerLabel: "本周合计", showLegend: true, height: 210}
)

chartsGrid3 = Grid([radarChart, radialChart], 2, "md")
radarChart = RadarChart(
  [
    {dim: "深度", art1: 9.6, art2: 9.1},
    {dim: "增量", art1: 9.5, art2: 9.0},
    {dim: "实用", art1: 9.4, art2: 9.3},
    {dim: "清晰", art1: 9.3, art2: 9.5},
    {dim: "复读", art1: 9.2, art2: 8.9}
  ],
  "dim",
  [
    {key: "art1", label: "本地优先引擎", color: "#2563eb"},
    {key: "art2", label: "18 套主题令牌", color: "#a94434"}
  ],
  "五维精选能力雷达（RadarChart）",
  "对比今日 Top 2 精选",
  {icon: "compass", showLegend: true, height: 220}
)
radialChart = RadialBarChart(
  [
    {name: "每日阅读目标", value: 86, color: "#2563eb"},
    {name: "精选消化率", value: 75, color: "#7c3aed"},
    {name: "批注整理率", value: 64, color: "#059669"}
  ],
  "本周习惯完成度（RadialBarChart）",
  "环形进度仪表",
  {icon: "target", showLegend: true, height: 220}
)

chartsGrid4 = Grid([composedChart, scatterChart], 2, "md")
composedChart = ComposedChart(
  [
    {day: "周一", fetched: 18, avgScore: 8.5},
    {day: "周三", fetched: 24, avgScore: 8.9},
    {day: "周五", fetched: 21, avgScore: 9.1},
    {day: "周日", fetched: 15, avgScore: 9.3}
  ],
  "day",
  [
    {key: "fetched", label: "抓取量", type: "bar", color: "#93c5fd"},
    {key: "avgScore", label: "均分", type: "line", color: "#2563eb", rightAxis: true}
  ],
  "抓取量与内容均分联动（ComposedChart）",
  "柱状 + 折线双轴视图",
  {icon: "layers", showLegend: true, height: 210}
)
scatterChart = ScatterChart(
  [
    {
      name: "高分精选",
      color: "#7c3aed",
      points: [
        {x: 6, y: 9.5, z: 120, label: "SQLite FTS5"},
        {x: 5, y: 9.2, z: 100, label: "18 套主题"},
        {x: 7, y: 9.3, z: 110, label: "离线 OpenUI"}
      ]
    },
    {
      name: "常规阅读",
      color: "#0284c7",
      points: [
        {x: 8, y: 8.9, z: 80, label: "Wails v3"},
        {x: 4, y: 8.8, z: 75, label: "宣纸留白"}
      ]
    }
  ],
  "阅读耗时 × AI 评分象限（ScatterChart）",
  "识别高性价比精读文章",
  {xLabel: "耗时(分)", yLabel: "评分", icon: "sparkles", showLegend: true, height: 210}
)

tabCompare = TabItem(
  "compare",
  "对比与表格",
  [compareMatrix, articleTable, kvAndProgress, codeBlock],
  "table",
  "5 组件"
)

compareMatrix = ComparisonMatrix(
  "今日 Top 3 精选文章横向对比",
  [
    {id: "a1", name: "SQLite FTS5 引擎", badge: "9.5 分", recommended: true},
    {id: "a2", name: "18 套主题设计令牌", badge: "9.2 分"},
    {id: "a3", name: "离线生成式 UI 边界", badge: "9.3 分"}
  ],
  [
    {label: "预计阅读时长", values: {a1: "6 分钟", a2: "5 分钟", a3: "7 分钟"}},
    {label: "包含实操代码", values: {a1: true, a2: true, a3: false}},
    {label: "适合即时落地", values: {a1: "高（数据库层）", a2: "高（UI 主题层）", a3: "高（Agent 层）"}}
  ]
)

articleTable = DataTable(
  [
    {key: "title", label: "文章标题", sortable: true},
    {key: "category", label: "分类", sortable: true},
    {key: "score", label: "AI 评分", align: "right", sortable: true},
    {key: "minutes", label: "时长", align: "right", sortable: true}
  ],
  [
    {title: "本地优先阅读引擎：SQLite FTS5 与 WAL", category: "工程与架构", score: 9.5, minutes: "6 分钟"},
    {title: "个人知识工具中的离线生成式 UI", category: "AI 与端侧智能", score: 9.3, minutes: "7 分钟"},
    {title: "多主题设计令牌：18 套美学流派", category: "设计与排版", score: 9.2, minutes: "5 分钟"},
    {title: "Wails v3 桌面工程实践与三渠道更新", category: "工程与架构", score: 8.9, minutes: "8 分钟"},
    {title: "低频宝藏源上新：宣纸花笺与留白", category: "设计与排版", score: 8.8, minutes: "4 分钟"}
  ],
  "今日订阅库明细表（支持搜索与排序）",
  true,
  "没有匹配的文章"
)

kvAndProgress = Grid([kvCard, progressCard], 2, "md")
kvCard = Card([kvList], "当前知识库状态", "本地 SQLite 实时指标", "database", "在线")
kvList = KeyValueList([
  {label: "索引引擎", value: "SQLite FTS5 + WAL", icon: "cpu", copyable: true},
  {label: "当前主题", value: "18 套内置双模式主题", icon: "palette"},
  {label: "更新渠道", value: "Stable / Beta / Alpha", icon: "refresh-cw"}
], 1)

progressCard = Card([prog1, prog2], "今日消化进度", "按分类自动统计", "check-circle-2")
prog1 = ProgressBar("工程与架构", 4, 6, "67%")
prog2 = ProgressBar("设计与排版", 3, 4, "75%")

codeBlock = CodeSnippet(
  "PRAGMA journal_mode = WAL;\\nPRAGMA synchronous = NORMAL;\\nCREATE VIRTUAL TABLE articles_fts USING fts5(title, summary, content);",
  "sql",
  "SQLite 本地优先核心初始化片段"
)

tabStructure = TabItem(
  "structure",
  "流程与结构",
  [stepsCard, timelineCard, accordionBlock, collapsibleBlock, sepLine, miscRow, scrollDemo],
  "git-branch",
  "10 组件"
)

stepsCard = Card([pipelineSteps], "AI 每日简报生成流水线", "自动执行于本地任务队列", "workflow", "已完成")
pipelineSteps = Steps([
  {title: "增量抓取订阅源", description: "并行拉取 6 个订阅源并去重入库", status: "completed"},
  {title: "五维精选评估", description: "按深度、增量、实用、清晰与复读率打分", status: "completed"},
  {title: "生成离线 OpenUI 简报", description: "组装图表、领域卡片与交互表单", status: "current"},
  {title: "推送桌面通知", description: "按免打扰策略提醒高分上新", status: "pending"}
])

timelineCard = Card([feedTimeline], "今日订阅动态时间线", "按发布时间倒序", "clock")
feedTimeline = Timeline([
  {title: "Local-First Software 发布高分长文", time: "30 分钟前", description: "AI 评分 9.5 · 已自动标星推荐", icon: "star", tone: "primary"},
  {title: "Typography & Grid 更新设计令牌指南", time: "1.5 小时前", description: "AI 评分 9.2 · 归入设计与排版", icon: "palette", tone: "success"},
  {title: "东方造物与纸墨恢复更新", time: "6 小时前", description: "时隔 42 天回归 · 识别为低频宝藏源", icon: "sparkles", tone: "warning"}
])

accordionBlock = Accordion([
  AccordionItem("acc-1", "为什么折栈选择离线 OpenUI 而不是 iframe 网页卡片？", [MarkdownText("所有组件均直接复用折栈内置的 **shadcn/ui** 与主题令牌，零外部脚本依赖、毫秒级渲染，且能直接调用 \\\`@OpenArticle\\\`、\\\`@AddFeed\\\` 等本地动作。")], "架构优势", "shield-check"),
  AccordionItem("acc-2", "如何控制 AI 调用工具的权限边界？", [MarkdownText("只读检索默认放行；写入工作区文件或执行终端命令默认弹出审批卡片，支持按会话或按工具粒度精细授权。")], "安全审批", "lock")
], true, ["acc-1"])

collapsibleBlock = Collapsible("展开查看本地检索与翻译缓存说明", [MarkdownText("全文索引与双语段落译文均缓存在本地 SQLite 中，断网状态下依然可以零延迟回看原文、译文与高亮批注。")], "info", false)

sepLine = Separator("组件元素与滚动容器示例")

miscRow = Stack([
  Icon("sparkles", "md", "primary", "AI 精选"),
  Badge("本地优先", "default", "shield-check"),
  Badge("离线 OpenUI", "success", "cpu"),
  Badge("三渠道更新", "outline", "refresh-cw"),
  Button("直接打开 Top 1 文章", @OpenArticle("demo-art-1", "本地优先阅读引擎"), "default", "sm", "book-open"),
  Button("复制今日结论", @CopyText("本地优先 SQLite WAL + FTS5 实现毫秒级检索，配合 18 套主题与离线 OpenUI 打造安静克制的知识工作台。", "今日结论"), "outline", "sm", "copy")
], "horizontal", "sm", "center", "start", true)

scrollDemo = ScrollBox([emptyDemo], 180)
emptyDemo = EmptyState("暂无待审批的高危工具调用", "当前会话仅执行了只读文章检索与评分读取，所有本地文件均保持安全。", "check-circle-2", "向助手追问更多细节", "请展开讲讲 SQLite WAL 模式的并发写入细节")

tabForm = TabItem(
  "form",
  "交互表单",
  [prefForm],
  "sliders-horizontal",
  "12 控件"
)

$briefingTitle = "本周技术与设计精选"
$briefingTone = "editorial"
$briefingTopics = ["arch", "ai"]
$briefingLimit = 8
$briefingAutoPush = true
$briefingRating = 5
$briefingTags = ["SQLite", "OpenUI", "主题系统"]

prefForm = Form(
  "briefing_preferences",
  [fTitle, fMode, fTopics, fStyle, fSources, fLimit, fRating, fTags, fAutoPush, fNotes, fQuickActions],
  "定制下一期 AI 阅读简报",
  "修改下方任意控件后点击提交，折栈会把结构化偏好直接回传给 AI 助手",
  "sliders-horizontal",
  "按此配置生成简报",
  "请按照我提交的偏好配置生成下一期订阅简报",
  "重置默认"
)

fTitle = FormField("简报标题", TextInput("title", "输入自定义简报标题", "text", $briefingTitle, true, "type"), "将显示在简报卡片顶部与导出的 Markdown 中", true)
fMode = FormField("排版语气", SegmentedField("tone", [{value: "editorial", label: "报刊深度"}, {value: "concise", label: "极简速览"}, {value: "academic", label: "研究综述"}], $briefingTone))
fTopics = FormField("重点关注领域", SelectField("topics", [{value: "arch", label: "工程与架构", description: "数据库、桌面端与系统设计"}, {value: "design", label: "设计与排版", description: "字体、色彩与主题系统"}, {value: "ai", label: "AI 与端侧智能", description: "Agent、OpenUI 与 MCP"}], true, "搜索或选择领域", $briefingTopics))
fStyle = FormField("推送频率方案", RadioGroup("cadence", [{value: "daily", label: "每日晨报（08:30）", description: "汇总过去 24 小时高分精选"}, {value: "weekly", label: "每周深读（周日晚）", description: "跨源聚合本周趋势与低频宝藏源"}], "daily", "cards"))
fSources = FormField("包含内容类型", CheckboxGroup("includes", [{value: "featured", label: "五维高分精选"}, {value: "rare", label: "低频宝藏源上新"}, {value: "highlights", label: "历史批注回顾"}], ["featured", "rare"]))
fLimit = FormField("单期收录上限", SliderField("limit", 3, 20, 1, " 篇", $briefingLimit), "建议控制在 6–10 篇以保持高信噪比")
fRating = FormField("最低推荐星级", RatingField("minRating", 5, $briefingRating))
fTags = FormField("关键词标签", TagInput("tags", "输入关键词后回车添加", $briefingTags))
fAutoPush = FormField("自动提醒", SwitchField("autoPush", "生成完成后发送桌面通知", "遵循系统免打扰时段设置", $briefingAutoPush))
fNotes = FormField("补充关注方向", TextArea("notes", "例如：重点关注离线同步、性能基准测试与交互细节…", 3))
fQuickActions = Stack([
  Button("一键切为极简速览", @Set($briefingTone, "concise"), "secondary", "xs", "zap"),
  Button("恢复报刊深度", @Reset($briefingTone), "ghost", "xs", "rotate-ccw")
], "horizontal", "sm")
\`\`\`

你可以点击任意标签页体验完整交互，或直接在下方输入框继续追问。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:R-115e4,details:{durationMs:2480,rounds:2,reasoningEffort:`medium`,thinking:`1. 调用 library.query 检索今日 6 篇文章并筛选 Top 3 高分精选。
2. 调用 article_ai.get_featured_assessment 读取五维评分与历史阅读趋势。
3. 组装离线 OpenUI 卡片、8 类 Recharts 图表、对比矩阵、流程结构与交互表单。`},tools:[{id:`t1`,name:`article.list`,status:`succeeded`,summary:`读取今日文章列表（命中 6 篇）`},{id:`t2`,name:`article_ai.get_featured_assessment`,status:`succeeded`,summary:`读取五维精选评分（3 篇）`}]}],"conv-demo-2":[{id:`msg-3`,role:`user`,text:`我想微调一套适合夜间长文阅读的温润暖纸主题。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:R-432e5},{id:`msg-4`,role:`assistant`,text:`推荐先从内置的 **「素笺（深色）」** 或 **「纸境（深色）」** 起步，也可以在「设置 → 外观与主题」中点击任意主题的预览按钮实时对比所有页面效果。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:R-4315e4}]},U=B,Rr=new Map;function W(e,t){let n=Rr.get(e);if(n)for(let r of n)try{r({name:e,data:t})}catch{}}function zr(e,t){let n=Rr.get(e);return n||(n=new Set,Rr.set(e,n)),n.add(t),()=>{n?.delete(t)}}var G=Mr(),K=1,q=Pr(),J=[...Fr],Br=[...Ir],Vr=structuredClone(Lr),Y=null,Hr={mode:`system`,scheme:`http`,host:``,port:``,username:``,password_set:!1},X={channel:`alpha`,auto_check:!0,auto_download:!0,custom_base_url:``,ignored_version:``,last_checked_at:new Date().toISOString()};function Ur(e){Y=e,e&&(G={...G,theme:e.mode,light_theme_id:e.mode===`light`?e.themeId:G.light_theme_id,dark_theme_id:e.mode===`dark`?e.themeId:G.dark_theme_id},K++,W(`fealdhord:theme-applied`,{lightThemeId:G.light_theme_id,darkThemeId:G.dark_theme_id,appearance:e.mode}))}function Z(e){return{ok:!0,data:e,error:null,request_id:`demo_${Date.now()}`}}function Wr(e){return{revision:1,feed_id:e.feed_id,url:e.url,title_matches:null,id:e.id,title:e.title,translated_title:e.translated_title,feed_title:e.feed_title,summary:e.summary,translated_summary:e.translated_summary,featured:{article_id:e.id,score:e.score,importance:.94,relevance:.92,depth:.95,actionability:.9,information_gain:.96,verdict:`featured`,reason:e.score_reason,summary:e.summary,model_name:`GPT-5`,evaluated_at:new Date(e.sort_at_sec*1e3).toISOString()},sort_at:new Date(e.sort_at_sec*1e3).toISOString(),is_read:e.is_read,is_favorite:e.is_favorite,cover:e.cover}}function Q(e){return{id:e.id,feed_id:e.feed_id,feed_title:e.feed_title,title:e.title,url:e.url,author:e.author,summary:e.summary,category_id:e.category_id,category_name:e.category_name,category_color:e.category_color,sort_at:e.sort_at_sec,published_at:e.sort_at_sec,is_read:e.is_read,is_favorite:e.is_favorite,read_minutes:e.read_minutes,length_bucket:e.read_minutes<=4?`quick`:e.read_minutes<=7?`medium`:`deep`,score:e.score,score_reason:e.score_reason,pick_reason:e.score_reason,translated_title:e.translated_title,translated_summary:e.translated_summary,translation_status:`completed`}}function Gr(e){return kr.find(t=>t.id===e)??kr[0]}function Kr(e){return{manifest:{id:e.id,name:e.name,description:e.description,author:e.author,version:e.version,modes:e.modes,source:e.source,category:e.category,preview:e.preview,codeTheme:e.codeTheme},builtin:!0,source:`builtin`,hasLight:!0,hasDark:!0,hasReadme:!!e.readme,revision:e.revision}}function qr(){let e=q.map(Q),t=q.filter(e=>!e.is_read).length,n=q.length-t,r=Array.from({length:7},(e,t)=>{let n=new Date(Date.now()-(6-t)*864e5);return{date_key:n.toISOString().slice(0,10),label:[`一`,`二`,`三`,`四`,`五`,`六`,`日`][n.getDay()===0?6:n.getDay()-1],reading_seconds:900+t*240,articles_read:3+t%4,active:!0}});return{date_key:U,display_date:U,weekday:`星期三`,is_today:!0,window_mode:`today`,ai_available:!0,stats:{total_articles:q.length,unread_articles:t,read_articles:n,reading_seconds:2280,session_reads:4,streak_days:7,week_days:r},picks:e.slice(0,4),rare_gems:[{article:Q(q[4]),posts_last_30d:1,frequency_note:`42 天未更新的宝藏源今日上新`}],topics:[{id:`topic-local-first`,title:`本地优先架构与桌面性能`,kind:`keyword`,articles:[Q(q[0]),Q(q[3])]},{id:`topic-design`,title:`多主题设计系统与排版美学`,kind:`category`,articles:[Q(q[1]),Q(q[4])]}],read_later:[Q(q[5])],read_later_total:1,on_this_day:[],today_notes:J.map(e=>({id:e.id,article_id:e.article_id,article_title:e.article_title,feed_title:e.feed_title,quote:e.quote,note:e.note,color:e.color,updated_at:e.updated_at_sec})),feed_pulse:{active_feeds:V.slice(0,4).map((e,t)=>({feed_id:e.id,feed_title:e.title,article_count:2-t%2})),failed_feeds:[]},articles:e,active_dates:r.map(e=>({date_key:e.date_key,count:e.articles_read})),briefing:{date_key:U,fingerprint:`demo-fp-1`,model_name:`GPT-5`,generated_at:Math.floor(Date.now()/1e3)-600,stale:!1,sources:q.slice(0,3).map(e=>({id:e.id,title:e.translated_title||e.title,feed:e.feed_title,date:U})),report:{summary:{text:`今日订阅重点集中在「本地优先 SQLite 检索优化」「18 套多流派主题令牌体系」以及「桌面端离线生成式 UI 审批边界」，同时低频宝藏源《东方造物与纸墨》时隔 42 天恢复更新。`,refs:[1,2,3]},highlights:[{text:`SQLite WAL + FTS5 组合可实现十万级文章库 2ms 级检索与零阻塞后台刷新。`,refs:[1]},{text:`多主题系统通过完整设计令牌与离线资产托管保证浅/深色高对比度与零外部泄漏。`,refs:[2]},{text:`离线 OpenUI 卡片配合按工具审批边界，兼顾 AI 洞察表达力与本机操作可控性。`,refs:[3]}],topics:[{text:`本地优先架构演进与跨平台桌面分发实践`,refs:[1]},{text:`设计令牌、排版节奏与低疲劳长文阅读体验`,refs:[2]}],questions:[{text:`对比不同翻译引擎在代码与行内链接保留上的表现？`,refs:[1]}]}},fingerprint:`demo-fp-1`}}async function Jr(e,...t){switch(Or[e]||``){case`app/bootstrapservice.GetInfo`:return Z({name:`折栈`,version:`0.1.0-alpha.57`,wails_version:`3.0.0`,platform:`darwin`,architecture:`arm64`,install_kind:`app_bundle`});case`settings/service.Get`:return Z({preferences:{...G},revision:K});case`settings/service.Update`:{let e=t[0];return e?.preferences&&(G={...G,...e.preferences},K++),Z({preferences:{...G},revision:K})}case`settings/service.ListSystemFonts`:return[{family:`PingFang SC`,displayName:`苹方-简`},{family:`Noto Serif SC`,displayName:`思源宋体`},{family:`LXGW WenKai`,displayName:`霞鹜文楷`},{family:`JetBrains Mono`,displayName:`JetBrains Mono`}];case`theme/api.List`:return kr.map(Kr);case`theme/api.Get`:{let e=String(t[0]||`default`),n=Gr(e);return{summary:Kr(n),lightCss:Y?.themeId===e&&Y.mode===`light`?Y.css:n.lightCss,darkCss:Y?.themeId===e&&Y.mode===`dark`?Y.css:n.darkCss,readmeMarkdown:n.readme}}case`theme/api.ActiveCSS`:{let e=Gr(G.light_theme_id||`default`),t=Gr(G.dark_theme_id||`default`);return{lightThemeId:e.id,darkThemeId:t.id,lightCss:Y?.mode===`light`?Y.css:e.lightCss,darkCss:Y?.mode===`dark`?Y.css:t.darkCss,lightCodeTheme:e.codeTheme?.light||``,darkCodeTheme:t.codeTheme?.dark||``,lightRevision:Y?.mode===`light`?`override-${Date.now()}`:e.revision,darkRevision:Y?.mode===`dark`?`override-${Date.now()}`:t.revision}}case`theme/api.Apply`:{let e=String(t[0]||`default`),n=String(t[1]||`default`);return G={...G,light_theme_id:e,dark_theme_id:n},K++,W(`fealdhord:theme-applied`,{lightThemeId:e,darkThemeId:n}),null}case`theme/api.ResetToDefault`:return G={...G,light_theme_id:`default`,dark_theme_id:`default`},K++,W(`fealdhord:theme-applied`,{lightThemeId:`default`,darkThemeId:`default`}),null;case`theme/api.Dir`:return`~/Library/Application Support/Fealdhord/themes`;case`navigation/service.List`:return Z({totals:{total:q.length,unread:q.filter(e=>!e.is_read).length,favorites:q.filter(e=>e.is_favorite).length},categories:Nr.map((e,t)=>({id:e.id,parent_id:``,name:e.name,icon:e.icon,color:e.color,description:``,sort_position:t,revision:1,total:q.filter(t=>t.category_id===e.id).length,unread:q.filter(t=>t.category_id===e.id&&!t.is_read).length})),feeds:V.map(e=>({id:e.id,title:e.title,total:q.filter(t=>t.feed_id===e.id).length,unread:q.filter(t=>t.feed_id===e.id&&!t.is_read).length}))});case`feed/service.List`:return Z({items:V,categories:Nr});case`feed/service.Get`:{let e=t[0]?.id;return Z(V.find(t=>t.id===e)??V[0])}case`library/service.List`:case`library/service.Query`:{let e=t[0]||{},n=[...q];if(e.scope===`category`&&e.scope_id?n=n.filter(t=>t.category_id===e.scope_id):e.scope===`feed`&&e.scope_id?n=n.filter(t=>t.feed_id===e.scope_id):e.scope===`favorites`?n=n.filter(e=>e.is_favorite):e.scope===`featured`?n=n.filter(e=>e.score>=8.5):e.scope===`read_later`&&(n=n.filter(e=>e.feed_id===`feed-read-later`)),e.filter===`unread`&&(n=n.filter(e=>!e.is_read)),e.search){let t=e.search.toLowerCase();n=n.filter(e=>e.title.toLowerCase().includes(t)||e.translated_title.toLowerCase().includes(t)||e.summary.toLowerCase().includes(t))}return Z({items:n.map(Wr),total:n.length,has_more:!1,next_cursor:``})}case`library/service.Get`:case`library/service.GetArticleMetadata`:{let e=t[0],n=e?.id||e?.article_id||`demo-art-1`;return Z(Wr(q.find(e=>e.id===n)??q[0]))}case`library/service.SetRead`:{let e=t[0],n=q.find(t=>t.id===e?.article_id);return n&&(n.is_read=!!e?.value),Z(n?Wr(n):null)}case`library/service.SetFavorite`:{let e=t[0],n=q.find(t=>t.id===e?.article_id);return n&&(n.is_favorite=!!e?.value),Z(n?Wr(n):null)}case`library/service.ListHighlights`:{let e=t[0],n=e?.article_id?J.filter(t=>t.article_id===e.article_id):J;return Z({items:n,total:n.length})}case`library/service.CreateHighlight`:{let e=t[0]||{},n={id:`hl-${Date.now()}`,article_id:String(e.article_id||`demo-art-1`),article_title:q[0].translated_title,feed_title:q[0].feed_title,quote:String(e.quote||``),note:String(e.note||``),color:String(e.color||`#fef08a`),side:String(e.side||`original`),prefix:``,suffix:``,start_offset:Number(e.start_offset||0),end_offset:Number(e.end_offset||0),created_at:new Date().toISOString(),updated_at:new Date().toISOString(),updated_at_sec:Math.floor(Date.now()/1e3)};return J.unshift(n),Z(n)}case`library/service.ListArchivedArticles`:return Z({items:[],total:0});case`library/service.GetReadingStats`:{let e=new Date,t=Array.from({length:60},(t,n)=>{let r=new Date(e.getTime()-(59-n)*864e5).toISOString().slice(0,10),i=(n*7+3)%5;return{day_key:r,reading_seconds:i===0?420:i*680,articles_read:i+1,articles_added:i+2,ai_calls:i+1}});return Z({range:`30d`,heatmap_year:0,heatmap_start:t[0].day_key,heatmap_end:t[t.length-1].day_key,available_years:[e.getFullYear()],overview:{total_reading_seconds:18420,daily_average_seconds:2631,articles_read:42,total_sessions:56,reread_count:9,reread_articles:6,current_streak_days:7,longest_streak_days:14,active_days:26},heatmap:t,categories:[{category_id:`cat-arch`,name:`工程与架构`,color:`#2563eb`,reading_seconds:8640,articles_read:18,sessions:24},{category_id:`cat-ai`,name:`AI 与端侧智能`,color:`#7c3aed`,reading_seconds:5820,articles_read:14,sessions:19},{category_id:`cat-design`,name:`设计与排版`,color:`#a94434`,reading_seconds:3960,articles_read:10,sessions:13}],feeds:[{feed_id:`feed-local-first`,title:`Local-First Software`,reading_seconds:5120,articles_read:11,sessions:15},{feed_id:`feed-ai-eng`,title:`Agentic Systems Review`,reading_seconds:4680,articles_read:9,sessions:12},{feed_id:`feed-type`,title:`Typography & Grid`,reading_seconds:3420,articles_read:8,sessions:11}],reread_articles:[{article_id:`demo-art-1`,title:`本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索`,feed_title:`Local-First Software`,read_sessions:4,reread_count:3,reading_seconds:1480,last_read_at:Math.floor(Date.now()/1e3)-3600}],hourly_distribution:[120,60,0,0,0,0,180,540,1320,1860,1540,960,720,1140,1480,1260,980,840,660,920,1420,1680,1120,480],ai:{total_calls:128,input_tokens:94200,output_tokens:34200,chat_turns:46,tool_calls:38,translation_count:24,summary_count:32,evaluation_count:26,by_feature:[{feature:`chat`,label:`AI 对话助手`,calls:46,input_tokens:42e3,output_tokens:16800},{feature:`summary`,label:`文章与分类摘要`,calls:32,input_tokens:22400,output_tokens:7600},{feature:`evaluation`,label:`五维精选评估`,calls:26,input_tokens:15800,output_tokens:4200},{feature:`translation`,label:`双语流式翻译`,calls:24,input_tokens:14e3,output_tokens:5600}],by_model:[{model_id:`demo-gpt-5`,model_name:`GPT-5`,provider_name:`OpenAI`,calls:84,input_tokens:68200,output_tokens:24600},{model_id:`demo-claude-sonnet`,model_name:`Claude Sonnet 4`,provider_name:`Anthropic`,calls:44,input_tokens:26e3,output_tokens:9600}]}})}case`library/service.GetReadingDayDetail`:return Z({day_key:t[0]?.day_key||U,reading_seconds:2280,articles_read:4,articles_added:6,ai_calls:8,articles:[{article_id:`demo-art-1`,title:`本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索`,feed_title:`Local-First Software`,reading_seconds:860,sessions:2}]});case`library/service.ScanStorage`:return Z({database_bytes:18874368,media_cache_bytes:44040192,reader_cache_bytes:6291456,translation_cache_bytes:4194304,summary_cache_bytes:2097152,total_articles:q.length});case`reader/service.Get`:case`reader/service.Extract`:{let e=t[0],n=q.find(t=>t.id===e?.article_id)??q[0];return Z({article_id:n.id,html:n.html,text:n.text,mode:e?.mode||`original`,has_cached:!0,has_full_feed_body:!0,has_original:!0,source_version:`v1`,resource_urls:{}})}case`today/service.Snapshot`:return qr();case`today/service.GenerateBriefing`:return qr().briefing;case`today/service.EarlierArticles`:return{items:[],has_more:!1,next_before_sort_at:0};case`articlesummary/service.Get`:case`articlesummary/service.Generate`:return Z({article_id:t[0]?.article_id||`demo-art-1`,summary:`本文探讨了本地优先桌面应用如何借助 SQLite WAL + FTS5 实现毫秒级检索，并通过 W3C 双锚点保障双语高亮批注的稳定性。`,model_name:`GPT-5`,status:`completed`});case`articlesummary/service.Overview`:{let e=(t[0]||{}).category||`cat-arch`,n=e.startsWith(`feed:`)?q.filter(t=>t.feed_id===e.slice(5)):q.filter(t=>t.category_id===e),r=n.length>0?n:q.slice(0,4),i=r.map((e,t)=>({id:e.id,title:e.translated_title||e.title,feed:e.feed_title,date:new Date(e.sort_at_sec*1e3-t*864e5).toISOString().slice(0,10)})),a={};for(let e of r)a[e.id]={excerpt:e.translated_summary||e.summary,read:e.is_read,favorite:e.is_favorite,score:e.score,reason:e.score_reason};let o=i.map((e,t)=>t+1),s=[1],c=i.length>1?[2]:[1],l=e===`cat-design`||e===`feed:feed-type`||e===`feed:feed-paper`,u=e===`cat-ai`||e===`feed:feed-ai-eng`,d=l?`本期「设计与排版」聚焦多风格设计令牌的对比度一致性与自然光留白阅读体验，两篇高分长文共同勾勒出桌面端阅读美学的核心方法论。`:u?`本期「AI 与端侧智能」围绕离线生成式 UI、五维精选评估与按工具粒度权限审批展开，展示个人知识助手如何在高交互力与本地安全之间取得平衡。`:`本期「工程与架构」重点剖析 SQLite WAL + FTS5 本地优先检索引擎与 Wails v3 跨平台打包分发架构，提供从毫秒级查询到三渠道自动更新的完整工程实践。`;return{reading:a,notes:J.filter(e=>r.some(t=>t.id===e.article_id)).map(e=>({id:e.id,article:e.article_id,title:e.article_title,quote:e.quote,note:e.note,color:e.color})),sources:i,more:!1,fingerprint:`demo-overview-${e}-v1`,report:{summary:{text:d,refs:o},topics:l?[{text:`18 套美学流派设计令牌与对比度校验`,refs:s},{text:`宣纸花笺与屏幕低疲劳留白节奏`,refs:c}]:u?[{text:`离线 OpenUI 生成式组件架构`,refs:s},{text:`工具权限审批边界与工作区文件托管`,refs:s}]:[{text:`SQLite WAL 并发写入与 FTS5 毫秒检索`,refs:s},{text:`Wails v3 跨平台打包与三渠道自动更新`,refs:c}],questions:[{text:`如何在离线桌面客户端中兼顾十万级全文检索延迟与后台抓取并发？`,refs:s},{text:`无苹果/Windows 签名证书时，如何实现安全可校验的跨平台更新链路？`,refs:c}],events:[{text:`《${i[0]?.title??`本地优先阅读引擎`}》入选本期高分精选，给出可直接复用的核心架构方案。`,refs:s},...i[1]?[{text:`《${i[1].title}》补充了跨平台工程分发与长期可维护性视角。`,refs:c}]:[]],progress:[{text:`本地优先存储与离线沙箱模式已形成可落地的桌面工程标准，零等待交互成为核心竞争力。`,refs:o}],picks:[{text:`首选精读《${i[0]?.title??`本地优先阅读引擎`}》：信息增量最高，附带完整实现细节与性能实测数据。`,refs:s}]}}}case`translation/api.Get`:return Z({status:`idle`,blocks:[],target_language:`zh-CN`});case`translation/api.Providers`:return[{id:`ai`,name:`AI 模型流式翻译`,free:!1},{id:`edge`,name:`Microsoft Edge 翻译`,free:!0},{id:`google`,name:`Google 翻译`,free:!0},{id:`azure`,name:`Microsoft Azure`,free:!1},{id:`aliyun`,name:`阿里云机器翻译`,free:!1}];case`translation/api.ListProviderConfigs`:return[];case`translation/api.Languages`:return[{code:`zh-CN`,name:`简体中文`},{code:`en`,name:`English`},{code:`ja`,name:`日本語`}];case`chat/api.List`:return Br;case`chat/api.Groups`:return[{id:`grp-demo`,name:`每日知识整理`,icon:`folder`,color:`#2563eb`,folders:[]}];case`chat/api.Messages`:return Vr[String(t[0]||`conv-demo-1`)]??[];case`chat/api.ActiveConversationIDs`:case`chat/api.GroupConversations`:case`chat/api.ArchivedGroups`:case`chat/api.ListScheduledConversations`:return[];case`chat/api.ListContextConversations`:return Br.slice(0,1);case`chat/api.Archived`:return{items:[],hasMore:!1};case`chat/api.ArchivedGroups`:return[];case`chat/api.ListScheduledConversations`:return[];case`chat/api.DefaultWorkspaceDir`:return`~/Documents/Fealdhord`;case`chat/api.WorkspaceInfo`:return{root:`~/Documents/Fealdhord`,exists:!0};case`chat/api.ListWorkspaceDir`:return{entries:[],hasMore:!1};case`chat/api.ContextStatus`:return{budget:{context:128e3,inputLimit:119808,outputReserve:8192,estimated:!1},history:2,used:3420,contextAfter:3420,summary:``,pins:[],lastInput:1840,autoCompact:!0,lastModel:`GPT-5`};case`chat/api.Send`:{let e=t[0]||{},n=e.conversationId||`conv-demo-1`,r=Vr[n]=Vr[n]||[];return r.push({id:`msg-u-${Date.now()}`,role:`user`,text:e.text||``,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:Date.now()}),r.push({id:`msg-a-${Date.now()+1}`,role:`assistant`,text:`当前运行在纯前端演示沙箱中。下载并安装折栈桌面端后，配置任意兼容 OpenAI / Anthropic / Gemini 的模型即可开启完整本地工具调用与实时流式对话。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:Date.now()+100}),W(`fealdhord:chat-update`,{conversationId:n}),{accepted:!0}}case`aiconfig/api.List`:return{providers:[{id:`prov-openai`,name:`OpenAI (示例)`,protocol:`openai`,baseUrl:`https://api.openai.com/v1`,enabled:!0,hasCredential:!0,revision:1}],models:[{id:`demo-gpt-5`,providerId:`prov-openai`,name:`gpt-5`,displayName:`GPT-5`,enabled:!0,revision:1,reasoningLevels:[{label:`低`,value:`low`},{label:`中`,value:`medium`},{label:`高`,value:`high`}]}],assignments:[{task:`chat`,modelId:`demo-gpt-5`},{task:`summary`,modelId:`demo-gpt-5`},{task:`translation`,modelId:`demo-gpt-5`},{task:`assessment`,modelId:`demo-gpt-5`},{task:`overview`,modelId:`demo-gpt-5`}]};case`articleai/api.Settings`:return{auto_summary_on_open:!0,auto_translate_on_open:!1,translation_method:`ai`,target_language:`zh-CN`,summary_language:`zh-CN`,scoring_preset:`balanced`};case`articleai/api.AssessmentOverview`:return{status:`idle`,evaluated:6,pending:0,featured:4};case`articleai/api.AssessmentRules`:return[];case`appagent/api.PendingActions`:case`appagent/api.PendingPlans`:case`appagent/api.PendingQuestions`:case`appagent/api.MCPClients`:case`appagent/api.Skills`:case`appagent/api.ToolPermissions`:case`appagent/api.Grants`:case`appagent/api.RecentAudit`:return[];case`appagent/api.ToolList`:return[{name:`article.list`,title:`列出文章`,description:`按分类、订阅或已读状态检索本地文章库`,category:`阅读库`,risk:`read`},{name:`article.get`,title:`读取正文`,description:`获取指定文章的完整正文与元数据`,category:`阅读库`,risk:`read`},{name:`article.search`,title:`全文检索`,description:`基于 SQLite FTS5 毫秒级检索本地文章`,category:`阅读库`,risk:`read`},{name:`feed.list`,title:`列出订阅源`,description:`读取所有已订阅源及未读计数`,category:`订阅`,risk:`read`}];case`appagent/api.MCPServer`:return{config:{enabled:!0,external:!1,address:`127.0.0.1`,port:19320,tls:!1,certificate:``,privateKey:``,tools:[`article.list`,`article.get`,`article.search`,`feed.list`]},url:`http://127.0.0.1:19320/mcp`};case`appagent/api.ShellSettings`:return{defaultShell:`zsh`,options:[{id:`zsh`,label:`Zsh`,path:`/bin/zsh`},{id:`bash`,label:`Bash`,path:`/bin/bash`}],customPath:``,customAvailable:!0};case`netproxy/service.Get`:return{...Hr};case`netproxy/service.Save`:{let e=t[0]||{};return Hr={...Hr,...e},{...Hr}}case`updater/service.GetConfig`:return{...X};case`updater/service.SaveConfig`:{let e=t[0]||{};return X={...X,...e},{...X}}case`updater/service.GetStatus`:return{current_version:`0.1.0-alpha.57`,install_kind:`app_bundle`,default_base_url:`https://fealdhord.vercel.app`,platform:`darwin`,arch:`arm64`,can_self_replace:!0,config:{...X},last_check:null,progress:{phase:`idle`,downloaded_bytes:0,total_bytes:0,percent:0,can_self_replace:!0}};case`updater/service.Check`:return{has_update:!1,current_version:`0.1.0-alpha.57`,latest_version:`0.1.0-alpha.57`,tag:`v0.1.0-alpha.57`,channel:X.channel,release_channel:`alpha`,install_kind:`app_bundle`,can_self_replace:!0,published_at:new Date().toISOString(),release_url:`https://github.com/coolerks/Fealdhord/releases`,notes:`当前已是最新演示版本。`,source_url:`https://fealdhord.vercel.app/updates/alpha.json`,fallback_used:!1,ignored:!1,checked_at:new Date().toISOString()};case`refresh/api.Current`:case`refresh/api.Get`:return Z({status:`idle`,total:0,completed:0,failed:0});case`notification/api.ListChannels`:case`notification/api.ListRules`:case`notification/api.ListTasks`:case`notification/api.ListLocalNotices`:case`notification/api.ListDeliveries`:case`notification/api.ListRuns`:return[];case`applog/api.Recent`:case`applog/api.QueryRange`:case`applog/api.AvailableDates`:return[];case`applog/api.StorageStatus`:return{healthy:!0,dir:`~/Library/Application Support/Fealdhord/logs`};case`media/api.CacheSize`:return Z({bytes:44040192});default:return Z(null)}}function $(e){let t=e;return t.cancel=()=>{},t}var Yr={...Bt,ByID(e,...t){return L()?$(Jr(e,...t)):Jt(e,...t)},ByName(e,...t){return L()?$(Promise.resolve(null)):qt(e,...t)}},Xr={...on,On(e,t){return L()?zr(e,t):fn(e,t)},Emit(e,t){return L()?(W(e,t),$(Promise.resolve())):gn(e,t)}},Zr={...ot,OpenURL(e){return L()?(typeof window<`u`&&/^https?:\/\//i.test(e)&&window.open(e,`_blank`,`noopener,noreferrer`),$(Promise.resolve())):lt(e)}},Qr={...Yt,SetText(e){return L()?(typeof navigator<`u`&&navigator.clipboard&&navigator.clipboard.writeText(e).catch(()=>{}),$(Promise.resolve())):$t(e)}},$r={...p,IsMac(){return L()?!0:ce()},IsWindows(){return!L()&&g()},IsLinux(){return!L()&&_()}};export{$r as a,Ar as c,u as d,s as f,Xr as i,Tr as l,Yr as n,Ur as o,Qr as r,L as s,Zr as t,tn as u};