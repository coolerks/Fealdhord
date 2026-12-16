import{i as e,n as t}from"./rolldown-runtime-COiEfhsA.js";import{t as n}from"./react-BP46yLMB.js";import{t as r}from"./react-dom-BEKrT875.js";import{t as i}from"./jsx-runtime-DePvh3-m.js";var a=e(n(),1),o=e(r(),1),s=i();function c(e){var t,n,r=``;if(typeof e==`string`||typeof e==`number`)r+=e;else if(typeof e==`object`){if(Array.isArray(e)){var i=e.length;for(t=0;t<i;t++)e[t]&&(n=c(e[t]))&&(r&&(r+=` `),r+=n)}else for(n in e)e[n]&&(r&&(r+=` `),r+=n)}return r}function l(){for(var e,t,n=0,r=``,i=arguments.length;n<i;n++)(e=arguments[n])&&(t=c(e))&&(r&&(r+=` `),r+=t);return r}var u=e=>typeof e==`boolean`?`${e}`:e===0?`0`:e,d=l,f=(e,t)=>n=>{if(t?.variants==null)return d(e,n?.class,n?.className);let{variants:r,defaultVariants:i}=t,a=Object.keys(r).map(e=>{let t=n?.[e],a=i?.[e];if(t===null)return null;let o=u(t)||u(a);return r[e][o]}),o=n&&Object.entries(n).reduce((e,t)=>{let[n,r]=t;return r===void 0||(e[n]=r),e},{});return d(e,a,t?.compoundVariants?.reduce((e,t)=>{let{class:n,className:r,...a}=t;return Object.entries(a).every(e=>{let[t,n]=e;return Array.isArray(n)?n.includes({...i,...o}[t]):{...i,...o}[t]===n})?[...e,n,r]:e},[]),n?.class,n?.className)},p=48,m=(e,t=0)=>{let n=new Int32Array(e.length);for(let r=0;r<e.length;r++)n[r]=e.charCodeAt(r)-p-t;return n},h=e=>{let t=new Int32Array(e.length+1);for(let n=0;n<e.length;n++)t[n+1]=t[n]+e[n];return t},g=e=>{let t=new Int32Array(e.length),n=0;for(let r=0;r<e.length;r++){let i=e.charCodeAt(r)-p;n+=i>>>1^-(i&1),t[r]=n}return t},_=384,v=[],y=h(m(`E0500002005282000000002000150000020021820000011200000003022202000300004200120000200420001200021200301200010400162000010000220021010:2192001200220012000220012000200200200400010200040000000000400200108200110100000022010313000162002000020020012020080213000228200000000082000000000120002000120020020040101020300130001001010`)),b=h(m(`:11111111211111119311546544411119731869:671397415686432441111111111161114151214313433415:78311132233313187211117221449443411141111151152226611131111112212518142224214215421421542142424242516171151615616347111111111197911327451111111111111111111113134714133513411111311111111111111111111112444411111342312715245411117:3`)),ee=`@containerabcdefghinlmoprstunderlineviawzccentlignnimatespectuto-colsrowsaglorightnessckdrop-sisbcontrastfiltergrayscalehue-rotateinvertopacityslurrightnessaturateepia-coniclinearpositionradialsizeockurrderttom-belrstxyespacing-xyaretoursorlnt-umnsendspantartainentrasteividerop-shadowurationcorationlay-xyasendillexontromlter-featuresstretchapr-xyayscaleidow-colsrowsue-rotatedentlinesetvert-beringsxyeshadoweiadingftnest-clamp-imageabein-lrstxyskx--b-coniclpositionrsizet-x-y-fromto-fromto-inearfromto-fromto-adialfromto-fromtofromtofromtofromtoblockhinlinew-screenesblockhinlinewbjectpacityrutlinederigin-offsetbelrstxyesrspective-originaceholderioghtng-offsettateundedw-xyz-belrstlreseslr-endspantartaturatecepiahizekewpace-taleroll-xyz-barmpbelrstxyesbelrstxyes-thumbrackadowrink-xyxyartrokeabextora-shadowpckingnsformitionlate-xyz-offsetill-changeoom`,te=(()=>{let e=y.length-1,t=new Int32Array(e);for(let n=e-1;n>=0;n--){let e=1,r=n+1;for(let i=y[n];i<y[n+1];i++)e+=t[r],r+=t[r];t[n]=e}let n=new Int32Array(y[e]),r=0;for(let i=0;i<e;i++){let e=i+1;for(let a=y[i];a<y[i+1];a++)n[r++]=e,e+=t[e]}return n})(),x=m(`02000000000000900<=0?000B000F00F00ŏI0J0LNPRTVX0000]_a00000000000000000000000rst0000000zŏ00000000000ŏ0000000ŏ00000000000000000000000000000000000000000000000000000000000000Ë000000000000000000000Þ000000000000000000ð0000000ø0ùúûüýþÿĀāĂăĄąĆ000000000000000000000000000000000000000000ħ0ĨĪ00000000000000000000ļĽ00000Ŭ000000`,1),ne=h(m(`123333359346463635126536711576`)),re=m(`93203242332583253248325D>E?F@03263243255B:032523853:0325B:8GA032542H<C=12727B:0328432553;D>E?3257D>032585:0325B:;0328B:032`),S=m(`012113445661666666789111:5;;;;;;;;444;;;:62999<1161=62>>?61:21@ABCD4446996:64E:::;:?::64:F114GHHIHHHHIHH1HH1HH1HHHHHH::EEJ4444::EE4444441691;644444114244444:;K6666555555555555555999666664444444444444444444444226?6:66644L9M?D:111::::6DE199`),C=g(`020200202020020020020020020020200200200200200200200002020202001003040106000200200200200200200200200200200200200200200200200200200200200200200200200200200200020020020020020020002020200202002002002002002002002002002020002002020020200220200200200200200200200200200200020020020000200020002000200200200020020020002000200200200020020202002020202000200200020022000200200020020002002000200220002002000200W0Z00020020002002020002002000200g0j0002002000200200020020002002000200200020020002000200002000002002002002002000200020000200002002002002002002002020020020200200200200200200200200202020020020020020020020020002002002020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020020002002002002002002000200200200200200200200200200020202020002000200020002002002002000020200200`),w=(()=>{let e=new Int32Array(319).fill(-1),t=g(`02422242:222222242224222242442222222422222244442242226224222426222422442462222422622222222626222462242622422622422424242422222222422222222242422222222222222222622442224222222222222224424442262222222222222222222226224222424242422224422422422222`),n=g(`02222222222222222222202222222222222222222222221422222222222222222222222222222222222Y\\222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222222221422222222222222222222222222222222222222Ŀł222222222222222222`);for(let r=0;r<t.length;r++)e[t[r]]=n[r];return e})(),ie=`container |break-after- all auto avoid avoid-page column left page right|break-before- all auto avoid avoid-page column left page right|break-inside-a uto void void-column void-page|box-decoration- clone slice|box- border content| contents flow-root hidden table table-caption table-cell table-column table-column-group table-footer-group table-header-group table-row table-row-group| not-sr-only sr-only|float- end left none right start|clear- both end left none right start|isolat e ion-auto|overflow- auto clip hidden scroll visible|overflow-x- auto clip hidden scroll visible|overflow-y- auto clip hidden scroll visible|overscroll- auto contain none|overscroll-x- auto contain none|overscroll-y- auto contain none| absolute fixed relative static sticky| collapse invisible visible|justify- around baseline between center center-safe end end-safe evenly normal start stretch|justify-items- center center-safe end end-safe normal start stretch|justify-self- auto center center-safe end end-safe start stretch|items- baseline baseline-last center center-safe end end-safe start stretch|self- auto baseline baseline-last center center-safe end end-safe start stretch|place-content- around baseline between center center-safe end end-safe evenly start stretch|place-items- baseline center center-safe end end-safe start stretch|place-self- auto center center-safe end end-safe start stretch| antialiased subpixel-antialiased| italic not-italic|normal-nums |ordinal |slashed-zero | lining-nums oldstyle-nums| proportional-nums tabular-nums| diagonal-fractions stacked-fractions| no-underline overline| capitalize lowercase normal-case uppercase|truncate |whitespace- break-spaces normal nowrap pre pre-line pre-wrap|break- all keep normal words|wrap- anywhere break-word normal|hyphens- auto manual none|mix-blend- color color-burn color-dodge darken difference exclusion hard-light hue lighten luminosity multiply normal overlay plus-darker plus-lighter saturation screen soft-light|table- auto fixed|caption- bottom top|backface- hidden visible|appearance- auto none|scheme- dark light light-dark normal only-dark only-light|field-sizing- content fixed|pointer-events- auto none|resize  -none -x -y|snap- align-none center end start|snap- always normal|snap- both none x y|snap- mandatory proximity|touch- auto manipulation none|touch-pan- left right x|touch-pan- down up y|touch-pinch-zoom |select- all auto none text|forced-color-adjust- auto none| normal size| baseline bottom middle sub super text-bottom text-top top| bounce none ping pulse spin| auto square video| auto fr max min px|none | auto full px| fixed local scroll|clip- border content padding text|origin- border content padding| bottom bottom-left bottom-right center left left-bottom left-top right right-bottom right-top top top-left top-right| no-repeat repeat repeat-round repeat-space repeat-x repeat-y| auto contain cover|blend- color color-burn color-dodge darken difference exclusion hard-light hue lighten luminosity multiply normal overlay saturation screen soft-light|to- b bl br l r t tl tr| auto dvh fit full lh lvh max min px screen svh| dashed dotted double hidden none solid| collapse separate|px |auto |full | content none strict| inline-size size|layout |paint |style | around baseline between center center-safe end end-safe evenly normal start stretch| alias all-scroll auto cell col-resize context-menu copy crosshair default e-resize ew-resize grab grabbing help move n-resize ne-resize nesw-resize no-drop none not-allowed ns-resize nw-resize nwse-resize pointer progress row-resize s-resize se-resize sw-resize text vertical-text w-resize wait zoom-in zoom-out| dashed dotted double solid wavy| auto from-font|reverse |initial | in in-out initial linear out| col col-reverse row row-reverse| nowrap wrap wrap-reverse| auto initial none| black bold extrabold extralight light medium normal semibold thin| condensed expanded extra-condensed extra-expanded normal semi-condensed semi-expanded ultra-condensed ultra-expanded|flow- col col-dense dense row row-dense| none subgrid| auto dvh dvw fit full lh lvh lvw max min px screen svh svw| block flex grid table| auto dvw fit full lvw max min px screen svw| loose none normal px relaxed snug tight|through |item | inside outside| decimal disc none| auto px| clip-border clip-content clip-fill clip-padding clip-stroke clip-view no-clip| add exclude intersect subtract| alpha luminance match|origin- border content fill padding stroke view|type- alpha luminance| circle ellipse| closest-corner closest-side farthest-corner farthest-side|at- bottom bottom-left bottom-right center left left-bottom left-top right right-bottom right-top top top-left top-right| dvh fit full lh lvh max min none px screen svh| auto dvh dvw fit full lh lvh lvw max min none px screen svh svw| dvw fit full lvw max min none px screen svw| auto dvh dvw fit full lvh lvw max min none prose px svh svw| auto dvh dvw fit full lvh lvw max min none px screen svh svw| contain cover fill none scale-down| first last none| distant dramatic midrange near none normal|inset | full none|3d | auto smooth|gutter- auto both stable| auto none thin| inner none| auto dvh dvw fit full lvh lvw max min px svh svw|base | center end justify left right start| clip ellipsis| balance nowrap pretty wrap| normal tight tighter wide wider widest| cpu gpu none| 3d flat| all colors none opacity shadow transform| discrete normal| full px| auto dvh dvw fit full lvh lvw max min px screen svh svw| auto contents scroll transform`.split(`|`).map(e=>{let t=e.split(` `),n=t.shift();for(let e=0;e<t.length;e++)t[e]=n+t[e];return t}),T=g(`0000000000000000000000000000000000000000000000000000000000000262242:6@200000006:240B428:4422400002046044222426220026642642462026224222824220022400000000\\00N222422242222222224062242222222422226264222422222222222222442804222422222222222222222222220<4<0204260002444020204224422`),ae=g(`ɠ222222222222222222222222222222222222222222222222222222222222˕4222226>6ʰ22ʷʺʷʺʷ42ʴ2ʓ22>621422ɶ222ɹɼɷɺɷɺ22ɱ42222ɨ2ɧ26622ɘɓ244ƸƵ222]d24242ǖǓƚÄȫ2263ȨȥȨ2222222ǣ222222222222222222ǂƽ2ƾƵ2222222422222ƜƑ22222222222222222222144Ŧţ22Ţş222222222222222222222ĸ2ı68ĦģĦɡŰ4Ġ«®ĝ822ĔđĔ2ē2222622`),oe=g(`02222222222222222222222222222222222222222222222222222222222222222202021422222222CF2200GJ021042222WZ222IL0ad2c10h2222U00X202[^2w0000120zy|}22:22z22222222222G000qOVI00000{2<40000@00000G¦§000ª00000000000000021K¬«00®000000000000000000000222HGH_1¸222½2¾2222ÇÊ000­°2±`),se=new Int32Array(987),E=new Int32Array(987),D=new Int32Array(987),O=``,ce=new Int32Array(1022);{let e=new Map,t=0,n=0;for(let r=0;r<T.length;r++)for(let i of ie[oe[r]]){let a=e.get(i);a===void 0&&(a=t++,e.set(i,a),ce[a*2]=O.length,ce[a*2+1]=i.length,O+=i),se[n]=T[r],E[n]=ae[r],D[n]=a,n++}}var k=g(`0b2N:222@R>F@286¦2@H2D266226FB22B2>BD\\6N22222Z222D222p`),le=h(m(`1::24444432:442:44:44>222222:44:4421322511111311111114`)),ue=g(`24A;33N=C@H4A;33N=C@<27;83:;8393NQ:3NQʰ222ˉºŴŽ2R2=18cƴÅŇ=cĞÛC1ƈǝȈ:ħ25=11D3A@4=<1;1DEr25;11B3?<6;:371BCn9@7=<8192>2E121@9@EHE@9>2T25511<398454131<=V25511<398454131<=ƧNž2Đå242L222290000f22500ɛ000ǘ222`),de=m(`ĳ`),fe=m(``),pe=m(`1`),A={GROUP_COUNT:_,customValidatorNames:v,edgeStart:y,labelStart:b,labelText:ee,edgeTarget:te,nodeGroup:x,nodeVlist:w,vlistPat:ne,vlistOps:re,vlistRef:S,vlistGroup:C,litAnchor:se,litGroup:E,litPool:D,poolOffsets:ce,poolText:O,adjGid:k,adjStart:le,adjTgt:ue,patGid:de,patTgt:fe,postfixLookupGroups:pe,orderSensitiveModifiers:`* ** after backdrop before details-content file first-letter first-line marker placeholder selection`},me=`line`in Error(),j=-1,he=-1,ge=(e,t,n)=>{let r=2166136261;for(let i=t;i<n;i++)r=Math.imul(r^e.charCodeAt(i),16777619);return r},_e=(e,t,n)=>{let r=n-t,i=Math.imul(r,2654435761)^e.charCodeAt(t);if(r>3){let a=r>>2,o=r>>1;i=Math.imul(i^e.charCodeAt(t+1)<<8^e.charCodeAt(t+2)<<16^e.charCodeAt(t+a),2246822507),i=Math.imul(i^e.charCodeAt(t+o)<<8^e.charCodeAt(t+o+a)<<16^e.charCodeAt(n-3),3266489909),i^=e.charCodeAt(n-2)<<8^e.charCodeAt(n-1)<<16;for(let r=t+3,a=n-4;r<t+8&&r<a;r++,a--)i=Math.imul(i^e.charCodeAt(r)^e.charCodeAt(a)<<8,16777619)}return i^i>>>15},ve=(e,t,n={})=>{let{GROUP_COUNT:r,edgeStart:i,labelStart:a,labelText:o,edgeTarget:s,nodeGroup:c,nodeVlist:l,vlistPat:u,vlistOps:d,vlistRef:f,vlistGroup:p,litAnchor:m,litGroup:h,litPool:g,poolOffsets:_,poolText:v,adjGid:y,adjStart:b,adjTgt:ee,patGid:te,patTgt:x,postfixLookupGroups:ne,customValidatorNames:re,orderSensitiveModifiers:S}=e,C=new Int32Array(r).fill(-1);for(let e=0;e<y.length;e++)C[y[e]]=e;let w=0;for(let e=0;e+1<b.length;e++){let t=b[e+1]-b[e];t>w&&(w=t)}let ie=32;for(;ie<2*(1+w+te.length);)ie<<=1;let T=new Int32Array(f.length+1);for(let e=0;e<f.length;e++)T[e+1]=T[e]+u[f[e]+1]-u[f[e]];let ae=new Uint8Array(r);for(let e=0;e<ne.length;e++)ae[ne[e]]=1;let oe=i.length-1,se=new Uint8Array(oe),E=0,D=!0;for(let e=0;e<m.length;e++){se[m[e]]=1;let t=_[g[e]*2+1];t>E&&(E=t);let n=v.charCodeAt(_[g[e]*2]);(n===91||n===40)&&(D=!1)}let O=1;for(;O<m.length*2;)O<<=1;let ce=new Int32Array(O).fill(-1);for(let e=0;e<m.length;e++){let t=_[g[e]*2],n=(ge(v,t,t+_[g[e]*2+1])^Math.imul(m[e],2654435761)|0)&O-1;for(;ce[n]!==-1;)n=n+1&O-1;ce[n]=e}let k=(e,t,n,r)=>{let i=(ge(t,n,r)^Math.imul(e,2654435761)|0)&O-1,a=r-n;for(;;){let r=ce[i];if(r===-1)return-1;if(m[r]===e&&_[g[r]*2+1]===a){let e=_[g[r]*2],i=!0;for(let r=0;r<a;r++)if(v.charCodeAt(e+r)!==t.charCodeAt(n+r)){i=!1;break}if(i)return h[r]}i=i+1&O-1}},le=n.cacheSize??8192,ue=n.prefix??e.prefix??``,de=ue===``?``:ue+`:`,fe=de.length,pe=(re??[]).map(e=>{let n=t&&t[e];if(!n)throw Error(`cn: missing validator `+e);return n}),A=/\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/,ve=/^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix)\(.+\)$/,ye=/^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/,be=/^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/,Se=0,Ce=-1,we=-1,Te=-1,Ee=-1,De=e=>e>=97&&e<=122||e>=65&&e<=90||e>=48&&e<=57||e===95,Oe=e=>/\s/.test(String.fromCharCode(e)),ke=(e,t,n)=>{if(Se=0,Ce=-1,n-t<3)return;let r=e.charCodeAt(t),i=e.charCodeAt(n-1);if(r===91&&i===93)Se=1;else if(r===40&&i===41)Se=2;else return;Te=t+1,Ee=n-1;let a=t+1;if(De(e.charCodeAt(a))){for(a++;a<n-1;){let t=e.charCodeAt(a);if(!De(t)&&t!==45)break;a++}a<n-2&&e.charCodeAt(a)===58&&(Ce=t+1,we=a,Te=a+1)}},Ae=(e,t,n,r)=>{if(n-t!==r.length)return!1;for(let n=0;n<r.length;n++)if(e.charCodeAt(t+n)!==r.charCodeAt(n))return!1;return!0},je=/^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/,Me=/^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/,Ne=e=>!!e&&!Number.isNaN(Number(e)),Pe=(e,t,n)=>{if(n-t<11||!Ae(e,t,t+10,`@container`))return!1;if(e.charCodeAt(t+10)===47)return n-t>=12;let r=e.charCodeAt(t+11);return r===115&&n-t>=17&&Ae(e,t+10,t+16,`-size/`)||r===110&&n-t>=19&&Ae(e,t+10,t+18,`-normal/`)},M=[1,1,1,1,1,1,1,1,2,2,2,2,2,2,2],Fe=`length|number|number weight|family-name|position percentage|length size bg-size|image url|shadow|length|family-name|position percentage|length size bg-size|image url|shadow|number weight`.split(`|`).map(e=>e.split(` `)),Ie=[2,3,1,0,0,0,4,5,0,0,0,0,0,1,1],Le=(e,t,n,r)=>{if(e>=10){if(e>=25)return pe[e-25](t.slice(n,r));let i=e-10;if(Se!==M[i])return!1;if(Ce>=0){for(let e of Fe[i])if(Ae(t,Ce,we,e))return!0;return!1}switch(Ie[i]){case 0:return!1;case 1:return!0;case 2:{let e=t.slice(Te,Ee);return A.test(e)&&!ve.test(e)}case 3:return Ne(t.slice(Te,Ee));case 4:return be.test(t.slice(Te,Ee));default:return ye.test(t.slice(Te,Ee))}}switch(e){case 0:return!0;case 1:return Se===0;case 2:return Se===1;case 3:return Se===2;case 4:return je.test(t.slice(n,r));case 5:return Ne(t.slice(n,r));case 6:{let e=t.slice(n,r);return!!e&&Number.isInteger(Number(e))}case 7:return r>n&&t.charCodeAt(r-1)===37&&Ne(t.slice(n,r-1));case 8:return Me.test(t.slice(n,r));default:return Pe(t,n,r)}},Re=new Set(typeof S==`string`?S.split(` `):S),ze=(e,t,n,r,i,a)=>{let o=ge(t,n,r)^(i?2654435769:0),s=e.get(o);if(s!==void 0)outer:for(let e=0;e<s.length;e++){let a=s[e];if(a.imp===i&&a.k.length===r-n){for(let e=0;e<a.k.length;e++)if(a.k.charCodeAt(e)!==t.charCodeAt(n+e))continue outer;return a.id}}else e.set(o,s=[]);let c=t.slice(n,r),l=a(c);return s.push({k:c,imp:i,id:l}),l},Be=new Map,Ve=new Map,He=2,Ue=4096,We=(e,t)=>{let n=[],r=0,i=0,a=0;for(let t=0;t<e.length;t++){let o=e.charCodeAt(t);r===0&&i===0&&o===58?(n.push(e.slice(a,t)),a=t+1):o===91?r++:o===93?r--:o===40?i++:o===41&&i--}n.push(e.slice(a));let o=n[0];if(n.length>1){let e=[],t=[];for(let r of n)r.charCodeAt(0)===91||Re.has(r)?(t.length&&(e.push(...t.sort()),t=[]),e.push(r)):t.push(r);t.length&&e.push(...t.sort()),o=e.join(`:`)}let s=t?o+` !`:o,c=Ve.get(s);return c===void 0&&Ve.set(s,c=He++),c},Ge=new Map,Ke=r,qe=r+4096,Je=()=>Ke++,Ye=2097152,Xe=8192,Ze=new Int32Array(Xe),N=Array(Xe).fill(null),Qe=new Int32Array(Xe),$e=new Int32Array(Xe),et=new Uint8Array(Xe),P=0,tt=(e,t,n,r,i,a,o,s)=>{let c=e;if(N[e]!==null){if(N[e|1]===null)c=e|1;else if(!(P++&3))c=e|P>>2&1;else return}N[c]=t.slice(n,r),Ze[c]=i,Qe[c]=a,$e[c]=o,et[c]=s},nt=()=>N.fill(null),F=256,I=[new Int32Array(F),new Int32Array(F),new Int32Array(F),new Int32Array(F)],[rt,L,it,at]=I,ot=new Uint8Array(F),st=new Uint8Array(F),ct=()=>{F*=2,I=I.map(e=>{let t=new Int32Array(F);return t.set(e),t}),[rt,L,it,at]=I;let e=new Uint8Array(F);e.set(ot),ot=e,st=new Uint8Array(F)},lt=64,ut=new Int32Array(lt),dt=new Int32Array(lt),ft=new Int32Array(r),pt=2048,mt=21,ht=new Float64Array(pt),gt=new Int32Array(pt),_t=0,vt=(e,t)=>{if(e===0&&t<r)return ft[t]===_t?1:(ft[t]=_t,0);let n=e*2097152+t+1,i=Math.imul(n,2654435761)>>>mt;for(;gt[i]===_t;){if(ht[i]===n)return 1;i=i+1&pt-1}return ht[i]=n,gt[i]=_t,0},yt=(e,t,n,r,i)=>{if(n-t>=2&&e.charCodeAt(t)===91&&e.charCodeAt(n-1)===93){let r=-1;for(let i=t+1;i<n-1;i++)if(e.charCodeAt(i)===58){r=i;break}return r===-1||r===t+1?j:ze(Ge,e,t+1,r,0,Je)}if(r>=0&&c[r]>=0)return c[r];for(let t=i-1;t>=0;t--){let r=dt[t];if(r>n)continue;let i=ut[t],a=n-r;if(se[i]===1&&a>0&&a<=E){let t=e.charCodeAt(r);if(D===!1||t!==91&&t!==40){let t=k(i,e,r,n);if(t>=0)return t}}let o=l[i];if(o<0)continue;let s=f[o],c=u[s],m=u[s+1];if(c===m)continue;ke(e,r,n);let h=T[o]-c;for(let t=c;t<m;t++)if(Le(d[t],e,r,n))return p[h+t]}return j},bt=e=>{let t=e.length,n=0,c=0,u=!1;(He>Ue||Be.size>Ue)&&(Be=new Map,Ve=new Map,He=2,nt()),Ke>qe&&(Ge=new Map,Ke=r,nt());let d=0;for(;d<t;){let f=e.charCodeAt(d);if(f===32||f>=9&&f<=13||f>=160&&Oe(f)){f!==32&&(u=!0),d++;continue}let p=d,m=0;for(;d<t;){if(f=e.charCodeAt(d),f<=32){if(f===32)break;if(f>=9&&f<=13){u=!0;break}}else if(f>=160&&Oe(f)){u=!0;break}m=Math.imul(m^f,16777619),d++}let h=d,g=h-p;n===F&&ct();let _=n++;rt[_]=p,L[_]=h,c+=g,m^=Math.imul(g,2654435761);let v=m^m>>>15,y=v&8190;{let t=-1;if(Ze[y]===v&&N[y]!==null&&N[y].length===g?t=y:Ze[y|1]===v&&N[y|1]!==null&&N[y|1].length===g&&(t=y|1),t>=0){let n=N[t],r=!0;for(let t=0;t<g;t++)if(n.charCodeAt(t)!==e.charCodeAt(p+t)){r=!1;break}if(r){it[_]=Qe[t],at[_]=$e[t],ot[_]=et[t];continue}}}let b=p;if(fe!==0){if(h-p<=fe||!e.startsWith(de,p)){it[_]=j,tt(y,e,p,h,v,j,0,0);continue}b=p+fe}let ee=0,te=0,x=-1,ne=-1;for(let t=b;t<h;t++){let n=e.charCodeAt(t);if(ee===0&&te===0){if(n===58){x=t;continue}if(n===47){ne=t;continue}}n===91?ee++:n===93?ee--:n===40?te++:n===41&&te--}let re=x>=b?x+1:b,S=re,C=h,w=!1,ie=0;C>S&&e.charCodeAt(C-1)===33?(w=!0,C--):C>S&&e.charCodeAt(S)===33&&(w=!0,S++,ie=1);let T=-1;ne>re&&(T=ne+ie,T>=C&&(T=-1));let oe=S;C-S>1&&e.charCodeAt(S)===45&&(oe=S+1);let E=0,D=0,O=0,ce=-1,k=0;(l[0]>=0||se[0]===1)&&(ut[0]=0,dt[0]=oe,k=1);let le=he,ue=0;for(let t=oe;t<C;t++)if(t===T&&(le=D<O?he:E,ue=k),E!==he){let n=e.charCodeAt(t),r=-1;if(D<O)o.charCodeAt(D)===n?(D++,D===O&&(r=E=ce)):E=he;else{let e=i[E],t=i[E+1],c=he;for(let i=e;i<t;i++){let e=a[i];if(o.charCodeAt(e)===n){a[i+1]-e===1?r=c=s[i]:(D=e+1,O=a[i+1],ce=s[i],c=E);break}}E=c}if(r>=0&&(l[r]>=0||se[r]===1)&&t+1<C&&e.charCodeAt(t+1)===45){if(k===lt){lt*=2;let e=new Int32Array(lt);e.set(ut),ut=e;let t=new Int32Array(lt);t.set(dt),dt=t}ut[k]=r,dt[k]=t+2,k++}}T===C&&(le=D<O?he:E,ue=k);let pe=D<O?he:E,A,me=!1;if(T>=0){if(me=!0,A=yt(e,S,T,le,ue),A!==j&&A<r&&ae[A]){let t=yt(e,S,C,pe,k);t!==j&&t!==A&&(A=t,me=!1)}else A===j&&(A=yt(e,S,C,pe,k),me=!1)}else A=yt(e,S,C,pe,k);let ge=0,_e=0;A===j?it[_]=j:(_e=+!!me,ge=b>=x?+!!w:ze(Be,e,b,x,+!!w,e=>We(e,w)),it[_]=A,ot[_]=_e,at[_]=ge),tt(y,e,p,h,v,A,ge,_e)}if(n===0)return``;if(n===1)return rt[0]===0&&L[0]===t?e:e.slice(rt[0],L[0]);if(n*ie>pt){for(;n*ie>pt;)pt<<=1,mt--;ht=new Float64Array(pt),gt=new Int32Array(pt)}if(He>=Ye||Ke>=Ye)throw Error(`cn: too many distinct classes in one merge`);_t=_t+1|0,_t===0&&(ft.fill(0),gt.fill(0),_t=1);let f=!1;for(let e=n-1;e>=0;e--){let t=it[e];if(t===j){st[e]=1;continue}let n=at[e];if(vt(n,t)===1)st[e]=0,f=!0;else if(st[e]=1,t<r){let r=C[t];if(r>=0)for(let e=b[r];e<b[r+1];e++)vt(n,ee[e]);if(ot[e]&1)for(let e=0;e<te.length;e++)te[e]===t&&vt(n,x[e])}}if(!f&&!u&&t===c+n-1)return e;let p=``,m=0;for(;m<n;){if(!st[m]){m++;continue}let t=rt[m],r=L[m],i=m+1;for(;i<n&&st[i]&&rt[i]===r+1&&e.charCodeAt(r)===32;)r=L[i],i++;p.length>0&&(p+=` `),p+=e.slice(t,r),m=i}return p},xt=16384,R=new Int32Array(xt*2),St=0,z=1,Ct=Object.create(null),wt=Object.create(null),Tt=new Map,Et=new Map,Dt=0,B=0,Ot=()=>{St^=xt,z=z+1|0,B=0},kt=e=>{let t=Ct[e];if(t!==void 0)return t;let n=_e(e,0,e.length),r=(n&16383)+St,i=R[r]===(n^z)||R[r^xt]===(n^z-1);return i&&(t=wt[e],t!==void 0)?(Ct[e]=t,t):(t=bt(e),i?(Ct[e]=t,++Dt>le&&(Dt=0,wt=Ct,Ct=Object.create(null),Ot())):(R[r]=n^z,++B>xt&&Ot()),t)},At=e=>{let t=Tt.get(e);if(t!==void 0)return t;let n=_e(e,0,e.length),r=(n&16383)+St,i=R[r]===(n^z)||R[r^xt]===(n^z-1);return i&&(t=Et.get(e),t!==void 0)?(Tt.set(e,t),t):(t=bt(e),i?(Tt.set(e,t),++Dt>le&&(Dt=0,Et=Tt,Tt=new Map,Ot())):(R[r]=n^z,++B>xt&&Ot()),t)},jt=e=>{let t=_e(e,0,e.length),n=(t&16383)+St;return R[n]===(t^z)||R[n^xt]===(t^z-1)||(R[n]=t^z,++B>xt&&Ot(),!1)},Mt=le===0?bt:me?e=>{let t=Tt.get(e);return t===void 0?At(e):t}:kt;return{merge:function(){return arguments.length===1&&typeof arguments[0]==`string`?Mt(arguments[0]):Mt(xe.apply(null,arguments))},mergeString:Mt,seenBefore:le===0?()=>!1:jt,mergeUncached:bt}},ye=(e,t)=>{if(!e)return``;if(typeof e==`string`)return e;let n=``;if(typeof e.length==`number`&&(!t||Array.isArray(e))){let r=e;for(let e=0;e<r.length;e++){let i=r[e];if(!i)continue;let a=typeof i==`string`?i:ye(i,t);a&&(n&&(n+=` `),n+=a)}return n}if(t){if(typeof e==`number`)return``+e;if(typeof e==`object`)for(let t in e)e[t]&&(n&&(n+=` `),n+=t)}return n},be=(e,t)=>{let n=``;for(let r=0;r<e.length;r++){let i=e[r];if(!i)continue;let a=typeof i==`string`?i:ye(i,t);a&&(n&&(n+=` `),n+=a)}return n},xe=function(){return be(arguments,!1)},Se=256,Ce=16,we=1024,Te=4096,Ee=(e,t)=>{let n=t===void 0?()=>!0:t.seenBefore,r=t===void 0?e:t.mergeUncached,i=new Map,a=new Map,o=0,s=null,c=null,l=[],u=[],d=0,f=(t,n,r)=>{c===null&&(c=Array(Te).fill(``),l=Array(Te).fill(``),u=Array(Te).fill(``));let i=_e(t,0,t.length)&4094;if(c[i]===t&&l[i]===n)return u[i];if(c[i|1]===t&&l[i|1]===n)return u[i|1];let a=e(r?n+` `+t:t),o=c[i]===``?i:i|(c[i|1]===``?1:d++&1);return c[o]=t,l[o]=n,u[o]=a,a},p=(e,t,n,r)=>{let i=0;if(t){if(t!==e.a0)return!1;i=1}if(n){if(n!==(i===0?e.a0:e.a1))return!1;i++}if(r){if(r!==(i===0?e.a0:i===1?e.a1:e.a2))return!1;i++}return i===e.t},m=(e,t)=>{let n=e.a,r=0;for(let e=0;e<t.length;e++){let i=t[e];if(i){if(i!==n[r])return!1;r++}}return r===e.t},h=(t,c)=>{let l=t.length,u=s===null?null:s.n;if(!c){if(u!==null&&m(u,t))return s=u,u.r;if(s!==null&&s!==u&&m(s,t))return s.r}let d=``,p=-1,h=0,g=!1;for(let e=0;e<l;e++){let n=t[e];if(n){if(typeof n!=`string`){if(n=t[e]=ye(n,!0),!n)continue;g=!0}p<0&&(d=n,p=e),h++}}if(h===0)return``;if(h===1)return e(d);if(g){if(u!==null&&m(u,t))return s=u,u.r;if(s!==null&&s!==u&&m(s,t))return s.r}let _=i.get(d);_===void 0&&(_=a.get(d),_!==void 0&&i.set(d,_));let v=null;if(_!==void 0){if(_.skip>0){_.skip--,s=null;let e=d;for(let n=p+1;n<l;n++){let r=t[n];r&&(e+=` `+r)}return f(e,``,!1)}let e=_.e;outer:for(let n=0;n<e.length;n++){let r=e[n];if(r.t!==h)continue;let i=r.a,a=1;for(let e=p+1;e<l;e++){let n=t[e];if(n&&n!==i[a++])continue outer}v=r;break}v!==null&&(_.miss=0)}if(v===null){let s=d,c=[d];for(let e=p+1;e<l;e++){let n=t[e];n&&(s+=` `+n,c.push(n))}if(!n(s))return r(s);v={r:e(s),t:c.length,a0:c[0],a1:c[1],a2:c[2]??``,a:c,n:null},_===void 0?i.set(d,_={e:[],miss:0,skip:0,at:0}):++_.miss>Ce&&(_.miss=Ce,_.skip=we,_.e.length=0,_.at=0);let u=_.e;u.length<Se?u.push(v):(u[_.at]=v,_.at=_.at+1&255),++o>1e3&&(o=0,a=i,i=new Map)}return s!==null&&s!==v&&(s.n=v),s=v,v.r},g=t=>Array.isArray(t)?h(t.slice(),!1):e(ye(t,!0));return function(t,n,r){let a=arguments.length;if((a|1)==3){let e=s;if(e!==null){let i=e.n;if(i!==null&&p(i,t,n,r))return s=i,i.r;if(e!==i&&p(e,t,n,r))return e.r}if(a===2&&typeof n==`string`&&n!==``){let e=i.get(t);if(e!==void 0&&e.skip>0)return e.skip--,s=null,f(n,t,!0)}return h([t,n,r],!0)}if(a===1)return typeof t==`string`?e(t):g(t);let o=s;if(o!==null){let e=o.n;if(e!==null){let t=e.a,n=0,r=!0;for(let e=0;e<a;e++){let i=arguments[e];if(i){if(i!==t[n]){r=!1;break}n++}}if(r&&n===e.t)return s=e,e.r}if(o!==e){let e=o.a,t=0,n=!0;for(let r=0;r<a;r++){let i=arguments[r];if(i){if(i!==e[t]){n=!1;break}t++}}if(n&&t===o.t)return o.r}}let c=[];for(let e=0;e<a;e++)c.push(arguments[e]);return h(c,!0)}},De=ve(A),Oe=Ee(De.mergeString,De);De.merge;var ke=Object.defineProperty,Ae=(e,t)=>ke(e,`name`,{value:t,configurable:!0});function je(e,t){if(typeof e==`function`)return e(t);e!=null&&(e.current=t)}Ae(je,`setRef`);function Me(...e){return t=>{let n=!1,r=e.map(e=>{let r=je(e,t);return!n&&typeof r==`function`&&(n=!0),r});if(n)return()=>{for(let t=0;t<r.length;t++){let n=r[t];typeof n==`function`?n():je(e[t],null)}}}}Ae(Me,`composeRefs`);function Ne(...e){return a.useCallback(Me(...e),e)}Ae(Ne,`useComposedRefs`);var Pe=Object.defineProperty,M=(e,t)=>Pe(e,`name`,{value:t,configurable:!0});function Fe(e){let t=a.forwardRef((t,n)=>{let{children:r,...i}=t,o=null,s=!1,c=[];r=Ke(r),a.Children.forEach(r,e=>{if(He(e)){s=!0;let t=e,n=`child`in t.props?t.props.child:t.props.children;for(;We(n)&&typeof Xe==`function`;)n=Xe(n._payload);o=ze(t,n),c.push(o?.props?.children)}else c.push(e)}),o?o=a.cloneElement(o,void 0,c):!s&&a.Children.count(r)===1&&a.isValidElement(r)&&(o=r);let l=o?Ve(o):void 0,u=Ne(n,l);if(!o){if(r||r===0)throw Error(s?Ye(e):Je(e));return r}let d=Be(i,o.props??{});return o.type!==a.Fragment&&(d.ref=n?u:l),a.cloneElement(o,d)});return t.displayName=`${e}.Slot`,t}M(Fe,`createSlot`);var Ie=Fe(`Slot`),Le=Symbol.for(`radix.slottable`);function Re(e){let t=M(e=>`child`in e?e.children(e.child):e.children,`Slottable`);return t.displayName=`${e}.Slottable`,t.__radixId=Le,t}M(Re,`createSlottable`);var ze=M((e,t)=>`child`in e.props?a.isValidElement(t)?a.cloneElement(t,void 0,e.props.children(t.props.children)):null:a.isValidElement(t)?t:null,`getSlottableElementFromSlottable`);function Be(e,t){let n={...t};for(let r in t){let i=e[r],a=t[r];/^on[A-Z]/.test(r)?i&&a?n[r]=(...e)=>{let t=a(...e);return i(...e),t}:i&&(n[r]=i):r===`style`?n[r]={...i,...a}:r===`className`?n[r]=[i,a].filter(Boolean).join(` `):r===`aria-describedby`&&(n[r]=qe(a,i))}return{...e,...n}}M(Be,`mergeProps`);function Ve(e){let t=Object.getOwnPropertyDescriptor(e.props,`ref`)?.get,n=t&&`isReactWarning`in t&&t.isReactWarning;return n?e.ref:(t=Object.getOwnPropertyDescriptor(e,`ref`)?.get,n=t&&`isReactWarning`in t&&t.isReactWarning,n?e.props.ref:e.props.ref||e.ref)}M(Ve,`getElementRef`);function He(e){return a.isValidElement(e)&&typeof e.type==`function`&&`__radixId`in e.type&&e.type.__radixId===Le}M(He,`isSlottable`);var Ue=Symbol.for(`react.lazy`);function We(e){return typeof e==`object`&&!!e&&`$$typeof`in e&&e.$$typeof===Ue&&`_payload`in e&&Ge(e._payload)}M(We,`isLazyComponent`);function Ge(e){return typeof e==`object`&&!!e&&`then`in e}M(Ge,`isPromiseLike`);function Ke(e){let t=e;for(;We(t)&&typeof Xe==`function`;)t=Xe(t._payload);return t}M(Ke,`useUnwrappedLazy`);function qe(...e){let t=new Set;for(let n of e)if(typeof n==`string`)for(let e of String(n).trim().split(/\s+/))e&&t.add(e);return t.size>0?Array.from(t).join(` `):void 0}M(qe,`concatAriaDescribedby`);var Je=M(e=>`${e} failed to slot onto its children. Expected a single React element child or \`Slottable\`.`,`createSlotError`),Ye=M(e=>`${e} failed to slot onto its \`Slottable\`. Expected \`Slottable\` to receive a single React element child.`,`createSlottableError`),Xe=a.use,Ze=Object.defineProperty,N=(e,t)=>Ze(e,`name`,{value:t,configurable:!0}),Qe=[`a`,`button`,`div`,`form`,`h2`,`h3`,`img`,`input`,`label`,`li`,`nav`,`ol`,`p`,`select`,`span`,`svg`,`ul`].reduce((e,t)=>{let n=Fe(`Primitive.${t}`),r=a.forwardRef((e,r)=>{let{asChild:i,...a}=e,o=i?n:t;return typeof window<`u`&&(window[Symbol.for(`radix-ui`)]=!0),(0,s.jsx)(o,{...a,ref:r})});return r.displayName=`Primitive.${t}`,{...e,[t]:r}},{});function $e(e,t){e&&o.flushSync(()=>e.dispatchEvent(t))}N($e,`dispatchDiscreteCustomEvent`);var et=Object.defineProperty,P=(e,t)=>et(e,`name`,{value:t,configurable:!0});function tt(e,t){let n=a.createContext(t);n.displayName=e+`Context`;let r=P(e=>{let{children:t,...r}=e,i=a.useMemo(()=>r,Object.values(r));return(0,s.jsx)(n.Provider,{value:i,children:t})},`Provider`);r.displayName=e+`Provider`;function i(r,i={}){let{optional:o=!1}=i,s=a.useContext(n);if(s)return s;if(t!==void 0)return t;if(!o)throw Error(`\`${r}\` must be used within \`${e}\``)}return P(i,`useContext`),[r,i]}P(tt,`createContext`);function nt(e,t=[]){let n=[];function r(t,r){let i=a.createContext(r);i.displayName=t+`Context`;let o=n.length;n=[...n,r];let c=P(t=>{let{scope:n,children:r,...c}=t,l=n?.[e]?.[o]||i,u=a.useMemo(()=>c,Object.values(c));return(0,s.jsx)(l.Provider,{value:u,children:r})},`Provider`);c.displayName=t+`Provider`;function l(n,s,c={}){let{optional:l=!1}=c,u=s?.[e]?.[o]||i,d=a.useContext(u);if(d)return d;if(r!==void 0)return r;if(!l)throw Error(`\`${n}\` must be used within \`${t}\``)}return P(l,`useContext`),[c,l]}P(r,`createContext`);let i=P(()=>{let t=n.map(e=>a.createContext(e));return P(function(n){let r=n?.[e]||t;return a.useMemo(()=>({[`__scope${e}`]:{...n,[e]:r}}),[n,r])},`useScope`)},`createScope`);return i.scopeName=e,[r,F(i,...t)]}P(nt,`createContextScope`);function F(...e){let t=e[0];if(e.length===1)return t;let n=P(()=>{let n=e.map(e=>({useScope:e(),scopeName:e.scopeName}));return P(function(e){let r=n.reduce((t,{useScope:n,scopeName:r})=>{let i=n(e)[`__scope${r}`];return{...t,...i}},{});return a.useMemo(()=>({[`__scope${t.scopeName}`]:r}),[r])},`useComposedScopes`)},`createScope`);return n.scopeName=t.scopeName,n}P(F,`composeContextScopes`);var I=globalThis?.document?a.useLayoutEffect:()=>{},rt=Object.defineProperty,L=(e,t)=>rt(e,`name`,{value:t,configurable:!0}),it=!!(typeof window<`u`&&window.document&&window.document.createElement);function at(e,t,{checkForDefaultPrevented:n=!0}={}){return L(function(r){if(e?.(r),n===!1||!r||!r.defaultPrevented)return t?.(r)},`handleEvent`)}L(at,`composeEventHandlers`);function ot(e){if(!it)throw Error(`Cannot access window outside of the DOM`);return e?.ownerDocument?.defaultView??window}L(ot,`getOwnerWindow`);function st(e){if(!it)throw Error(`Cannot access document outside of the DOM`);return e?.ownerDocument??document}L(st,`getOwnerDocument`);function ct(e,t=!1){let{activeElement:n}=st(e);if(!n?.nodeName)return null;if(lt(n)&&n.contentDocument)return ct(n.contentDocument.body,t);if(t){let e=n.getAttribute(`aria-activedescendant`);if(e){let t=st(n).getElementById(e);if(t)return t}}return n}L(ct,`getActiveElement`);function lt(e){return e.tagName===`IFRAME`}L(lt,`isFrame`);var ut=Object.defineProperty,dt=(e,t)=>ut(e,`name`,{value:t,configurable:!0}),ft=a.useEffectEvent,pt=a.useInsertionEffect;function mt(e){if(typeof ft==`function`)return ft(e);let t=a.useRef(()=>{throw Error(`Cannot call an event handler while rendering.`)});return typeof pt==`function`?pt(()=>{t.current=e}):I(()=>{t.current=e}),a.useMemo(()=>((...e)=>t.current?.(...e)),[])}dt(mt,`useEffectEvent`);var ht=Object.defineProperty,gt=(e,t)=>ht(e,`name`,{value:t,configurable:!0}),_t=a.useInsertionEffect||I;function vt({prop:e,defaultProp:t,onChange:n=gt(()=>{},`onChange`),caller:r}){let[i,o,s]=yt({defaultProp:t,onChange:n}),c=e!==void 0;return[c?e:i,a.useCallback(t=>{if(c){let n=bt(t)?t(e):t;n!==e&&s.current?.(n)}else o(t)},[c,e,o,s])]}gt(vt,`useControllableState`);function yt({defaultProp:e,onChange:t}){let[n,r]=a.useState(e),i=a.useRef(n),o=a.useRef(t);return _t(()=>{o.current=t},[t]),a.useEffect(()=>{i.current!==n&&(o.current?.(n),i.current=n)},[n,i]),[n,r,o]}gt(yt,`useUncontrolledState`);function bt(e){return typeof e==`function`}gt(bt,`isFunction`);var xt=Symbol(`RADIX:SYNC_STATE`);function R(e,t,n,r){let{prop:i,defaultProp:o,onChange:s,caller:c}=t,l=i!==void 0,u=mt(s),d=[{...n,state:o}];r&&d.push(r);let[f,p]=a.useReducer((t,n)=>{if(n.type===xt)return{...t,state:n.state};let r=e(t,n);return l&&!Object.is(r.state,t.state)&&u(r.state),r},...d),m=f.state,h=a.useRef(m);a.useEffect(()=>{h.current!==m&&(h.current=m,l||u(m))},[m,h,l]);let g=a.useMemo(()=>i===void 0?f:{...f,state:i},[f,i]);return a.useEffect(()=>{l&&!Object.is(i,f.state)&&p({type:xt,state:i})},[i,f.state,l]),[g,p]}gt(R,`useControllableStateReducer`);var St=Object.defineProperty,z=(e,t)=>St(e,`name`,{value:t,configurable:!0});function Ct(e,t){return a.useReducer((e,n)=>t[e][n]??e,e)}z(Ct,`useStateMachine`);var wt=z(e=>{let{present:t,children:n}=e,r=Tt(t),i=typeof n==`function`?n({present:r.isPresent}):a.Children.only(n),o=Dt(r.ref,Ot(i));return typeof n==`function`||r.isPresent?a.cloneElement(i,{ref:o}):null},`Presence`);function Tt(e){let[t,n]=a.useState(),r=a.useRef(null),i=a.useRef(e),o=a.useRef(`none`),s=a.useRef(void 0),[c,l]=Ct(e?`mounted`:`unmounted`,{mounted:{UNMOUNT:`unmounted`,ANIMATION_OUT:`unmountSuspended`},unmountSuspended:{MOUNT:`mounted`,ANIMATION_END:`unmounted`},unmounted:{MOUNT:`mounted`}});return a.useEffect(()=>{c===`mounted`?(o.current=s.current??B(r.current),s.current=void 0):o.current=`none`},[c]),I(()=>{let t=r.current,n=i.current;if(n!==e){let r=o.current,a=B(t);e?(s.current=a,l(`MOUNT`)):a===`none`||t?.display===`none`?l(`UNMOUNT`):l(n&&r!==a?`ANIMATION_OUT`:`UNMOUNT`),i.current=e}},[e,l]),I(()=>{if(t){let e,n=t.ownerDocument.defaultView??window,a=z(a=>{let o=B(r.current).includes(CSS.escape(a.animationName));if(a.target===t&&o&&(l(`ANIMATION_END`),!i.current)){let r=t.style.animationFillMode;t.style.animationFillMode=`forwards`,e=n.setTimeout(()=>{t.style.animationFillMode===`forwards`&&(t.style.animationFillMode=r)})}},`handleAnimationEnd`),s=z(e=>{e.target===t&&(o.current=B(r.current))},`handleAnimationStart`);return t.addEventListener(`animationstart`,s),t.addEventListener(`animationcancel`,a),t.addEventListener(`animationend`,a),()=>{n.clearTimeout(e),t.removeEventListener(`animationstart`,s),t.removeEventListener(`animationcancel`,a),t.removeEventListener(`animationend`,a)}}l(`ANIMATION_END`)},[t,l]),{isPresent:[`mounted`,`unmountSuspended`].includes(c),ref:a.useCallback(e=>{if(e){let t=getComputedStyle(e);r.current=t,s.current=B(t)}else r.current=null;n(e)},[])}}z(Tt,`usePresence`);function Et(e,t){if(typeof e==`function`)return e(t);e!=null&&(e.current=t)}z(Et,`setRef`);function Dt(...e){let t=a.useRef(e);return t.current=e,a.useCallback(e=>{let n=t.current,r=!1,i=n.map(t=>{let n=Et(t,e);return!r&&typeof n==`function`&&(r=!0),n});if(r)return()=>{for(let e=0;e<i.length;e++){let t=i[e];typeof t==`function`?t():Et(n[e],null)}}},[])}z(Dt,`useStableComposedRefs`);function B(e){return e?.animationName||`none`}z(B,`getAnimationName`);function Ot(e){let t=Object.getOwnPropertyDescriptor(e.props,`ref`)?.get,n=t&&`isReactWarning`in t&&t.isReactWarning;return n?e.ref:(t=Object.getOwnPropertyDescriptor(e,`ref`)?.get,n=t&&`isReactWarning`in t&&t.isReactWarning,n?e.props.ref:e.props.ref||e.ref)}z(Ot,`getElementRef`);var kt=Object.defineProperty,At=(e,t)=>kt(e,`name`,{value:t,configurable:!0}),jt=a.useId||(()=>void 0),Mt=0;function Nt(e){let[t,n]=a.useState(jt());return I(()=>{e||n(e=>e??String(Mt++))},[e]),e||(t?`radix-${t}`:``)}At(Nt,`useId`);var Pt=Object.defineProperty,Ft=(e,t)=>Pt(e,`name`,{value:t,configurable:!0}),It=a.useInsertionEffect;function Lt(e){let t=a.useRef(e);return typeof It==`function`?It(()=>{t.current=e}):I(()=>{t.current=e}),a.useMemo(()=>((...e)=>t.current?.(...e)),[])}Ft(Lt,`useCallbackRef`);var Rt=Object.defineProperty,V=(e,t)=>Rt(e,`name`,{value:t,configurable:!0}),zt=`dismissableLayer.update`,Bt=`dismissableLayer.pointerDownOutside`,Vt=`dismissableLayer.focusOutside`,Ht,Ut=a.createContext({layers:new Set,layersWithOutsidePointerEventsDisabled:new Set,branches:new Set,dismissableSurfaces:new Set}),Wt=a.forwardRef(V(function(e,t){let{disableOutsidePointerEvents:n=!1,deferPointerDownOutside:r=!1,onEscapeKeyDown:i,onPointerDownOutside:o,onFocusOutside:c,onInteractOutside:l,onDismiss:u,...d}=e,f=a.useContext(Ut),[p,m]=a.useState(null),h=p?.ownerDocument??globalThis?.document,[,g]=a.useState({}),_=Ne(t,m),v=Array.from(f.layers),[y]=[...f.layersWithOutsidePointerEventsDisabled].slice(-1),b=y?v.indexOf(y):-1,ee=p?v.indexOf(p):-1,te=f.layersWithOutsidePointerEventsDisabled.size>0,x=ee>=b,ne=a.useRef(!1),re=qt(e=>{o?.(e),l?.(e),e.defaultPrevented||u?.()},{ownerDocument:h,deferPointerDownOutside:r,isDeferredPointerDownOutsideRef:ne,dismissableSurfaces:f.dismissableSurfaces,shouldHandlePointerDownOutside:a.useCallback(e=>{if(!(e instanceof Node))return!1;let t=[...f.branches].some(t=>t.contains(e));return x&&!t},[f.branches,x])}),S=Jt(e=>{if(r&&ne.current)return;let t=e.target;[...f.branches].some(e=>e.contains(t))||(c?.(e),l?.(e),e.defaultPrevented||u?.())},h),C=p?ee===v.length-1:!1,w=Lt(e=>{e.key===`Escape`&&(i?.(e),!e.defaultPrevented&&u&&(e.preventDefault(),u()))});return a.useEffect(()=>{if(C)return h.addEventListener(`keydown`,w,{capture:!0}),()=>h.removeEventListener(`keydown`,w,{capture:!0})},[h,C,w]),a.useEffect(()=>{if(p)return n&&(f.layersWithOutsidePointerEventsDisabled.size===0&&(Ht=h.body.style.pointerEvents,h.body.style.pointerEvents=`none`),f.layersWithOutsidePointerEventsDisabled.add(p)),f.layers.add(p),Yt(),()=>{n&&(f.layersWithOutsidePointerEventsDisabled.delete(p),f.layersWithOutsidePointerEventsDisabled.size===0&&(h.body.style.pointerEvents=Ht))}},[p,h,n,f]),a.useEffect(()=>()=>{p&&(f.layers.delete(p),f.layersWithOutsidePointerEventsDisabled.delete(p),Yt())},[p,f]),a.useEffect(()=>{let e=V(()=>g({}),`handleUpdate`);return document.addEventListener(zt,e),()=>document.removeEventListener(zt,e)},[]),(0,s.jsx)(Qe.div,{...d,ref:_,style:{pointerEvents:te?x?`auto`:`none`:void 0,...e.style},onFocusCapture:at(e.onFocusCapture,S.onFocusCapture),onBlurCapture:at(e.onBlurCapture,S.onBlurCapture),onPointerDownCapture:at(e.onPointerDownCapture,re.onPointerDownCapture)})},`DismissableLayer`));function Gt(){let e=a.useContext(Ut),[t,n]=a.useState(null);return a.useEffect(()=>{if(t)return e.dismissableSurfaces.add(t),()=>{e.dismissableSurfaces.delete(t)}},[t,e.dismissableSurfaces]),n}V(Gt,`useDismissableLayerSurface`);var Kt=V(()=>!0,`IS_TRUE`);function qt(e,t){let{ownerDocument:n=globalThis?.document,deferPointerDownOutside:r=!1,isDeferredPointerDownOutsideRef:i,dismissableSurfaces:o,shouldHandlePointerDownOutside:s=Kt}=t,c=Lt(e),l=a.useRef(!1),u=a.useRef(!1),d=a.useRef(new Map),f=a.useRef(()=>{});return a.useEffect(()=>{function e(){u.current=!1,i.current=!1,d.current.clear()}V(e,`resetOutsideInteraction`);function t(){return Array.from(d.current.values()).some(Boolean)}V(t,`isOutsideInteractionIntercepted`);function a(e){if(!u.current)return;let t=e.target;t instanceof Node&&[...o].some(e=>e.contains(t))||d.current.set(e.type,!0),e.type===`click`&&window.setTimeout(()=>{u.current&&f.current()},0)}V(a,`handleInteractionCapture`);function p(e){u.current&&d.current.set(e.type,!1)}V(p,`handleInteractionBubble`);let m=V(a=>{if(a.target&&!l.current){let o=function(){n.removeEventListener(`click`,f.current);let r=t();e(),r||Xt(Bt,c,p,{discrete:!0})};if(V(o,`handleAndDispatchPointerDownOutsideEvent`),!s(a.target)){n.removeEventListener(`click`,f.current),e(),l.current=!1;return}let p={originalEvent:a};u.current=!0,i.current=r&&a.button===0,d.current.clear(),!r||a.button!==0?o():(n.removeEventListener(`click`,f.current),f.current=o,n.addEventListener(`click`,f.current,{once:!0}))}else n.removeEventListener(`click`,f.current),e();l.current=!1},`handlePointerDown`),h=[`pointerup`,`mousedown`,`mouseup`,`touchstart`,`touchend`,`click`];for(let e of h)n.addEventListener(e,a,!0),n.addEventListener(e,p);let g=window.setTimeout(()=>{n.addEventListener(`pointerdown`,m)},0);return()=>{window.clearTimeout(g),n.removeEventListener(`pointerdown`,m),n.removeEventListener(`click`,f.current);for(let e of h)n.removeEventListener(e,a,!0),n.removeEventListener(e,p)}},[n,c,r,i,o,s]),{onPointerDownCapture:V(()=>l.current=!0,`onPointerDownCapture`)}}V(qt,`usePointerDownOutside`);function Jt(e,t=globalThis?.document){let n=Lt(e),r=a.useRef(!1);return a.useEffect(()=>{let e=V(e=>{e.target&&!r.current&&Xt(Vt,n,{originalEvent:e},{discrete:!1})},`handleFocus`);return t.addEventListener(`focusin`,e),()=>t.removeEventListener(`focusin`,e)},[t,n]),{onFocusCapture:V(()=>r.current=!0,`onFocusCapture`),onBlurCapture:V(()=>r.current=!1,`onBlurCapture`)}}V(Jt,`useFocusOutside`);function Yt(){let e=new CustomEvent(zt);document.dispatchEvent(e)}V(Yt,`dispatchUpdate`);function Xt(e,t,n,{discrete:r}){let i=n.originalEvent.target,a=new CustomEvent(e,{bubbles:!1,cancelable:!0,detail:n});t&&i.addEventListener(e,t,{once:!0}),r?$e(i,a):i.dispatchEvent(a)}V(Xt,`handleAndDispatchCustomEvent`);var Zt=Object.defineProperty,H=(e,t)=>Zt(e,`name`,{value:t,configurable:!0}),Qt=`focusScope.autoFocusOnMount`,$t=`focusScope.autoFocusOnUnmount`,en={bubbles:!1,cancelable:!0},tn=a.forwardRef(H(function(e,t){let{loop:n=!1,trapped:r=!1,branches:i,onMountAutoFocus:o,onUnmountAutoFocus:c,...l}=e,[u,d]=a.useState(null),f=Lt(o),p=Lt(c),m=a.useRef(null),h=Ne(t,d),g=a.useRef(i);a.useEffect(()=>{g.current=i});let _=a.useCallback(e=>e?u?.contains(e)?!0:!!g.current?.some(t=>t.contains(e)):!1,[u]),v=a.useRef({paused:!1,pause(){this.paused=!0},resume(){this.paused=!1}}).current;a.useEffect(()=>{if(r){let e=function(e){if(v.paused||!u)return;let t=e.target;_(t)?m.current=t:pn(m.current,{select:!0})},t=function(e){if(v.paused||!u)return;let t=e.relatedTarget;t!==null&&(_(t)||pn(m.current,{select:!0}))},n=function(e){if(document.activeElement===document.body)for(let t of e)t.removedNodes.length>0&&pn(u)};H(e,`handleFocusIn`),H(t,`handleFocusOut`),H(n,`handleMutations`),document.addEventListener(`focusin`,e),document.addEventListener(`focusout`,t);let r=new MutationObserver(n);return u&&r.observe(u,{childList:!0,subtree:!0}),()=>{document.removeEventListener(`focusin`,e),document.removeEventListener(`focusout`,t),r.disconnect()}}},[r,u,v.paused,_]),a.useEffect(()=>{if(u){mn.add(v);let e=document.activeElement;if(!u.contains(e)){let t=new CustomEvent(Qt,en);u.addEventListener(Qt,f),u.dispatchEvent(t),t.defaultPrevented||(sn(_n(ln(u)),{select:!0}),document.activeElement===e&&pn(u))}return()=>{u.removeEventListener(Qt,f);let t=u.ownerDocument,n=CustomEvent;setTimeout(()=>{let r=new n($t,en);u.addEventListener($t,p),u.dispatchEvent(r),r.defaultPrevented||pn(e??t.body,{select:!0}),u.removeEventListener($t,p),mn.remove(v)},0)}}},[u,f,p,v]);let y=a.useCallback(e=>{if(!n&&!r||v.paused)return;let t=e.key===`Tab`&&!e.altKey&&!e.ctrlKey&&!e.metaKey,i=document.activeElement;if(t&&i){let t=e.currentTarget,[r,a]=cn(t);r&&a?!e.shiftKey&&i===a?(e.preventDefault(),n&&pn(r,{select:!0})):e.shiftKey&&i===r&&(e.preventDefault(),n&&pn(a,{select:!0})):i===t&&e.preventDefault()}},[n,r,v.paused]);return(0,s.jsx)(Qe.div,{tabIndex:-1,...l,ref:h,onKeyDown:y})},`FocusScope`)),nn=a.createContext(null);function rn({registry:e,children:t}){return e?(0,s.jsx)(nn.Provider,{value:e,children:t}):t}H(rn,`FocusScopeBranchProvider`);function an(){let[e,t]=a.useState([]);return{nodes:e,registry:a.useMemo(()=>({add:H(e=>t(t=>t.includes(e)?t:[...t,e]),`add`),remove:H(e=>t(t=>t.filter(t=>t!==e)),`remove`)}),[])}}H(an,`useFocusScopeBranchRegistry`);function on(e){let t=a.useContext(nn);a.useEffect(()=>{if(e&&t)return t.add(e),()=>t.remove(e)},[e,t])}H(on,`useFocusScopeBranch`);function sn(e,{select:t=!1}={}){let n=document.activeElement;for(let r of e)if(pn(r,{select:t}),document.activeElement!==n)return}H(sn,`focusFirst`);function cn(e){let t=ln(e);return[un(t,e),un(t.reverse(),e)]}H(cn,`getTabbableEdges`);function ln(e){let t=[],n=e.ownerDocument.createTreeWalker(e,NodeFilter.SHOW_ELEMENT,{acceptNode:H(e=>{let t=e.tagName===`INPUT`&&e.type===`hidden`;return e.disabled||e.hidden||t?NodeFilter.FILTER_SKIP:e.tabIndex>=0?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP},`acceptNode`)});for(;n.nextNode();)t.push(n.currentNode);return t}H(ln,`getTabbableCandidates`);function un(e,t){let n=typeof t.checkVisibility==`function`&&t.checkVisibility({checkVisibilityCSS:!0});for(let r of e)if(!(n?!r.checkVisibility({checkVisibilityCSS:!0}):dn(r,{upTo:t})))return r}H(un,`findVisible`);function dn(e,{upTo:t}){if(getComputedStyle(e).visibility===`hidden`)return!0;for(;e;){if(t!==void 0&&e===t)return!1;if(getComputedStyle(e).display===`none`)return!0;e=e.parentElement}return!1}H(dn,`isHidden`);function fn(e){return e.tagName===`INPUT`&&typeof e.select==`function`}H(fn,`isSelectableInput`);function pn(e,{select:t=!1}={}){if(e&&e.focus){let n=(e.ownerDocument??document).activeElement;e.focus({preventScroll:!0}),e!==n&&fn(e)&&t&&e.select()}}H(pn,`focus`);var mn=hn();function hn(){let e=[];return{add(t){let n=e[0];t!==n&&n?.pause(),e=gn(e,t),e.unshift(t)},remove(t){e=gn(e,t),e[0]?.resume()}}}H(hn,`createFocusScopesStack`);function gn(e,t){let n=[...e],r=n.indexOf(t);return r!==-1&&n.splice(r,1),n}H(gn,`arrayRemove`);function _n(e){return e.filter(e=>e.tagName!==`A`)}H(_n,`removeLinks`);var vn=Object.defineProperty,yn=a.forwardRef(((e,t)=>vn(e,`name`,{value:t,configurable:!0}))(function(e,t){let{container:n,...r}=e,[i,c]=a.useState(!1);I(()=>c(!0),[]);let l=n||i&&globalThis?.document?.body;return l?o.createPortal((0,s.jsx)(Qe.div,{...r,ref:t}),l):null},`Portal`)),bn=Object.defineProperty,xn=(e,t)=>bn(e,`name`,{value:t,configurable:!0}),Sn=0,Cn=null;function wn(e){return Tn(),e.children}xn(wn,`FocusGuards`);function Tn(){a.useEffect(()=>{Cn||={start:En(),end:En()};let{start:e,end:t}=Cn;return document.body.firstElementChild!==e&&document.body.insertAdjacentElement(`afterbegin`,e),document.body.lastElementChild!==t&&document.body.insertAdjacentElement(`beforeend`,t),Sn++,()=>{Sn===1&&(Cn?.start.remove(),Cn?.end.remove(),Cn=null),Sn=Math.max(0,Sn-1)}},[])}xn(Tn,`useFocusGuards`);function En(){let e=document.createElement(`span`);return e.setAttribute(`data-radix-focus-guard`,``),e.tabIndex=0,e.style.outline=`none`,e.style.opacity=`0`,e.style.position=`fixed`,e.style.pointerEvents=`none`,e}xn(En,`createFocusGuard`);var U=function(){return U=Object.assign||function(e){for(var t,n=1,r=arguments.length;n<r;n++)for(var i in t=arguments[n],t)Object.prototype.hasOwnProperty.call(t,i)&&(e[i]=t[i]);return e},U.apply(this,arguments)};function Dn(e,t){var n={};for(var r in e)Object.prototype.hasOwnProperty.call(e,r)&&t.indexOf(r)<0&&(n[r]=e[r]);if(e!=null&&typeof Object.getOwnPropertySymbols==`function`)for(var i=0,r=Object.getOwnPropertySymbols(e);i<r.length;i++)t.indexOf(r[i])<0&&Object.prototype.propertyIsEnumerable.call(e,r[i])&&(n[r[i]]=e[r[i]]);return n}function On(e,t,n){if(n||arguments.length===2)for(var r=0,i=t.length,a;r<i;r++)(a||!(r in t))&&(a||=Array.prototype.slice.call(t,0,r),a[r]=t[r]);return e.concat(a||Array.prototype.slice.call(t))}var kn=`right-scroll-bar-position`,An=`width-before-scroll-bar`,jn=`with-scroll-bars-hidden`,Mn=`--removed-body-scroll-bar-size`;function Nn(e,t){return typeof e==`function`?e(t):e&&(e.current=t),e}function Pn(e,t){var n=(0,a.useState)(function(){return{value:e,callback:t,facade:{get current(){return n.value},set current(e){var t=n.value;t!==e&&(n.value=e,n.callback(e,t))}}}})[0];return n.callback=t,n.facade}var Fn=typeof window<`u`?a.useLayoutEffect:a.useEffect,In=new WeakMap;function Ln(e,t){var n=Pn(t||null,function(t){return e.forEach(function(e){return Nn(e,t)})});return Fn(function(){var t=In.get(n);if(t){var r=new Set(t),i=new Set(e),a=n.current;r.forEach(function(e){i.has(e)||Nn(e,null)}),i.forEach(function(e){r.has(e)||Nn(e,a)})}In.set(n,e)},[e]),n}function Rn(e){return e}function zn(e,t){t===void 0&&(t=Rn);var n=[],r=!1;return{read:function(){if(r)throw Error("Sidecar: could not `read` from an `assigned` medium. `read` could be used only with `useMedium`.");return n.length?n[n.length-1]:e},useMedium:function(e){var i=t(e,r);return n.push(i),function(){n=n.filter(function(e){return e!==i})}},assignSyncMedium:function(e){for(r=!0;n.length;){var t=n;n=[],t.forEach(e)}n={push:function(t){return e(t)},filter:function(){return n}}},assignMedium:function(e){r=!0;var t=[];if(n.length){var i=n;n=[],i.forEach(e),t=n}var a=function(){var n=t;t=[],n.forEach(e)},o=function(){return Promise.resolve().then(a)};o(),n={push:function(e){t.push(e),o()},filter:function(e){return t=t.filter(e),n}}}}}function Bn(e){e===void 0&&(e={});var t=zn(null);return t.options=U({async:!0,ssr:!1},e),t}var Vn=function(e){var t=e.sideCar,n=Dn(e,[`sideCar`]);if(!t)throw Error("Sidecar: please provide `sideCar` property to import the right car");var r=t.read();if(!r)throw Error(`Sidecar medium not found`);return a.createElement(r,U({},n))};Vn.isSideCarExport=!0;function Hn(e,t){return e.useMedium(t),Vn}var Un=Bn(),Wn=function(){},Gn=a.forwardRef(function(e,t){var n=a.useRef(null),r=a.useState({onScrollCapture:Wn,onWheelCapture:Wn,onTouchMoveCapture:Wn}),i=r[0],o=r[1],s=e.forwardProps,c=e.children,l=e.className,u=e.removeScrollBar,d=e.enabled,f=e.shards,p=e.sideCar,m=e.noRelative,h=e.noIsolation,g=e.inert,_=e.allowPinchZoom,v=e.as,y=v===void 0?`div`:v,b=e.gapMode,ee=Dn(e,[`forwardProps`,`children`,`className`,`removeScrollBar`,`enabled`,`shards`,`sideCar`,`noRelative`,`noIsolation`,`inert`,`allowPinchZoom`,`as`,`gapMode`]),te=p,x=Ln([n,t]),ne=U(U({},ee),i);return a.createElement(a.Fragment,null,d&&a.createElement(te,{sideCar:Un,removeScrollBar:u,shards:f,noRelative:m,noIsolation:h,inert:g,setCallbacks:o,allowPinchZoom:!!_,lockRef:n,gapMode:b}),s?a.cloneElement(a.Children.only(c),U(U({},ne),{ref:x})):a.createElement(y,U({},ne,{className:l,ref:x}),c))});Gn.defaultProps={enabled:!0,removeScrollBar:!0,inert:!1},Gn.classNames={fullWidth:An,zeroRight:kn};var Kn=function(){if(typeof __webpack_nonce__<`u`)return __webpack_nonce__};function qn(){if(!document)return null;var e=document.createElement(`style`);e.type=`text/css`;var t=Kn();return t&&e.setAttribute(`nonce`,t),e}function Jn(e,t){e.styleSheet?e.styleSheet.cssText=t:e.appendChild(document.createTextNode(t))}function Yn(e){(document.head||document.getElementsByTagName(`head`)[0]).appendChild(e)}var Xn=function(){var e=0,t=null;return{add:function(n){e==0&&(t=qn())&&(Jn(t,n),Yn(t)),e++},remove:function(){e--,!e&&t&&(t.parentNode&&t.parentNode.removeChild(t),t=null)}}},Zn=function(){var e=Xn();return function(t,n){a.useEffect(function(){return e.add(t),function(){e.remove()}},[t&&n])}},Qn=function(){var e=Zn();return function(t){var n=t.styles,r=t.dynamic;return e(n,r),null}},$n={left:0,top:0,right:0,gap:0},er=function(e){return parseInt(e||``,10)||0},tr=function(e){var t=window.getComputedStyle(document.body),n=t[e===`padding`?`paddingLeft`:`marginLeft`],r=t[e===`padding`?`paddingTop`:`marginTop`],i=t[e===`padding`?`paddingRight`:`marginRight`];return[er(n),er(r),er(i)]},nr=function(e){if(e===void 0&&(e=`margin`),typeof window>`u`)return $n;var t=tr(e),n=document.documentElement.clientWidth,r=window.innerWidth;return{left:t[0],top:t[1],right:t[2],gap:Math.max(0,r-n+t[2]-t[0])}},rr=Qn(),ir=`data-scroll-locked`,ar=function(e,t,n,r){var i=e.left,a=e.top,o=e.right,s=e.gap;return n===void 0&&(n=`margin`),`
  .${jn} {
   overflow: hidden ${r};
   padding-right: ${s}px ${r};
  }
  body[${ir}] {
    overflow: hidden ${r};
    overscroll-behavior: contain;
    ${[t&&`position: relative ${r};`,n===`margin`&&`
    padding-left: ${i}px;
    padding-top: ${a}px;
    padding-right: ${o}px;
    margin-left:0;
    margin-top:0;
    margin-right: ${s}px ${r};
    `,n===`padding`&&`padding-right: ${s}px ${r};`].filter(Boolean).join(``)}
  }
  
  .${kn} {
    right: ${s}px ${r};
  }
  
  .${An} {
    margin-right: ${s}px ${r};
  }
  
  .${kn} .${kn} {
    right: 0 ${r};
  }
  
  .${An} .${An} {
    margin-right: 0 ${r};
  }
  
  body[${ir}] {
    ${Mn}: ${s}px;
  }
`},or=function(){var e=parseInt(document.body.getAttribute(`data-scroll-locked`)||`0`,10);return isFinite(e)?e:0},sr=function(){a.useEffect(function(){return document.body.setAttribute(ir,(or()+1).toString()),function(){var e=or()-1;e<=0?document.body.removeAttribute(ir):document.body.setAttribute(ir,e.toString())}},[])},cr=function(e){var t=e.noRelative,n=e.noImportant,r=e.gapMode,i=r===void 0?`margin`:r;sr();var o=a.useMemo(function(){return nr(i)},[i]);return a.createElement(rr,{styles:ar(o,!t,i,n?``:`!important`)})},lr=!1;if(typeof window<`u`)try{var ur=Object.defineProperty({},"passive",{get:function(){return lr=!0,!0}});window.addEventListener(`test`,ur,ur),window.removeEventListener(`test`,ur,ur)}catch{lr=!1}var dr=lr?{passive:!1}:!1,fr=function(e){return e.tagName===`TEXTAREA`},pr=function(e,t){if(!(e instanceof Element))return!1;var n=window.getComputedStyle(e);return n[t]!==`hidden`&&!(n.overflowY===n.overflowX&&!fr(e)&&n[t]===`visible`)},mr=function(e){return pr(e,`overflowY`)},hr=function(e){return pr(e,`overflowX`)},gr=function(e,t){var n=t.ownerDocument,r=t;do{if(typeof ShadowRoot<`u`&&r instanceof ShadowRoot&&(r=r.host),yr(e,r)){var i=br(e,r);if(i[1]>i[2])return!0}r=r.parentNode}while(r&&r!==n.body);return!1},_r=function(e){return[e.scrollTop,e.scrollHeight,e.clientHeight]},vr=function(e){return[e.scrollLeft,e.scrollWidth,e.clientWidth]},yr=function(e,t){return e===`v`?mr(t):hr(t)},br=function(e,t){return e===`v`?_r(t):vr(t)},xr=function(e,t){return e===`h`&&t===`rtl`?-1:1},Sr=function(e,t,n,r,i){var a=xr(e,window.getComputedStyle(t).direction),o=a*r,s=n.target,c=t.contains(s),l=!1,u=o>0,d=0,f=0;do{if(!s)break;var p=br(e,s),m=p[0],h=p[1]-p[2]-a*m;(m||h)&&yr(e,s)&&(d+=h,f+=m);var g=s.parentNode;s=g&&g.nodeType===Node.DOCUMENT_FRAGMENT_NODE?g.host:g}while(!c&&s!==document.body||c&&(t.contains(s)||t===s));return(u&&(i&&Math.abs(d)<1||!i&&o>d)||!u&&(i&&Math.abs(f)<1||!i&&-o>f))&&(l=!0),l},Cr=function(e){return`changedTouches`in e?[e.changedTouches[0].clientX,e.changedTouches[0].clientY]:[0,0]},wr=function(e){return[e.deltaX,e.deltaY]},Tr=function(e){return e&&`current`in e?e.current:e},Er=function(e,t){return e[0]===t[0]&&e[1]===t[1]},Dr=function(e){return`
  .block-interactivity-${e} {pointer-events: none;}
  .allow-interactivity-${e} {pointer-events: all;}
`},Or=0,kr=[];function Ar(e){var t=a.useRef([]),n=a.useRef([0,0]),r=a.useRef(),i=a.useState(Or++)[0],o=a.useState(Qn)[0],s=a.useRef(e);a.useEffect(function(){s.current=e},[e]),a.useEffect(function(){if(e.inert){document.body.classList.add(`block-interactivity-${i}`);var t=On([e.lockRef.current],(e.shards||[]).map(Tr),!0).filter(Boolean);return t.forEach(function(e){return e.classList.add(`allow-interactivity-${i}`)}),function(){document.body.classList.remove(`block-interactivity-${i}`),t.forEach(function(e){return e.classList.remove(`allow-interactivity-${i}`)})}}},[e.inert,e.lockRef.current,e.shards]);var c=a.useCallback(function(e,t){if(`touches`in e&&e.touches.length===2||e.type===`wheel`&&e.ctrlKey)return!s.current.allowPinchZoom;var i=Cr(e),a=n.current,o=`deltaX`in e?e.deltaX:a[0]-i[0],c=`deltaY`in e?e.deltaY:a[1]-i[1],l,u=e.target,d=Math.abs(o)>Math.abs(c)?`h`:`v`;if(`touches`in e&&d===`h`&&u.type===`range`)return!1;var f=window.getSelection(),p=f&&f.anchorNode;if(p&&(p===u||p.contains(u)))return!1;var m=gr(d,u);if(!m)return!0;if(m?l=d:(l=d===`v`?`h`:`v`,m=gr(d,u)),!m)return!1;if(!r.current&&`changedTouches`in e&&(o||c)&&(r.current=l),!l)return!0;var h=r.current||l;return Sr(h,t,e,h===`h`?o:c,!0)},[]),l=a.useCallback(function(e){var n=e;if(kr.length&&kr[kr.length-1]===o){var r=`deltaY`in n?wr(n):Cr(n),i=t.current.filter(function(e){return e.name===n.type&&(e.target===n.target||n.target===e.shadowParent)&&Er(e.delta,r)})[0];if(i&&i.should)n.cancelable&&n.preventDefault();else if(!i){var a=(s.current.shards||[]).map(Tr).filter(Boolean).filter(function(e){return e.contains(n.target)});(a.length>0?c(n,a[0]):!s.current.noIsolation)&&n.cancelable&&n.preventDefault()}}},[]),u=a.useCallback(function(e,n,r,i){var a={name:e,delta:n,target:r,should:i,shadowParent:jr(r)};t.current.push(a),setTimeout(function(){t.current=t.current.filter(function(e){return e!==a})},1)},[]),d=a.useCallback(function(e){n.current=Cr(e),r.current=void 0},[]),f=a.useCallback(function(t){u(t.type,wr(t),t.target,c(t,e.lockRef.current))},[]),p=a.useCallback(function(t){u(t.type,Cr(t),t.target,c(t,e.lockRef.current))},[]);a.useEffect(function(){return kr.push(o),e.setCallbacks({onScrollCapture:f,onWheelCapture:f,onTouchMoveCapture:p}),document.addEventListener(`wheel`,l,dr),document.addEventListener(`touchmove`,l,dr),document.addEventListener(`touchstart`,d,dr),function(){kr=kr.filter(function(e){return e!==o}),document.removeEventListener(`wheel`,l,dr),document.removeEventListener(`touchmove`,l,dr),document.removeEventListener(`touchstart`,d,dr)}},[]);var m=e.removeScrollBar,h=e.inert;return a.createElement(a.Fragment,null,h?a.createElement(o,{styles:Dr(i)}):null,m?a.createElement(cr,{noRelative:e.noRelative,gapMode:e.gapMode}):null)}function jr(e){for(var t=null;e!==null;)e instanceof ShadowRoot&&(t=e.host,e=e.host),e=e.parentNode;return t}var Mr=Hn(Un,Ar),Nr=a.forwardRef(function(e,t){return a.createElement(Gn,U({},e,{ref:t,sideCar:Mr}))});Nr.classNames=Gn.classNames;var Pr=function(e){return typeof document>`u`?null:(Array.isArray(e)?e[0]:e).ownerDocument.body},Fr=new WeakMap,Ir=new WeakMap,Lr={},Rr=0,zr=function(e){return e&&(e.host||zr(e.parentNode))},Br=function(e,t){return t.map(function(t){if(e.contains(t))return t;var n=zr(t);return n&&e.contains(n)?n:(console.error(`aria-hidden`,t,`in not contained inside`,e,`. Doing nothing`),null)}).filter(function(e){return!!e})},Vr=function(e,t,n,r){var i=Br(t,Array.isArray(e)?e:[e]);Lr[n]||(Lr[n]=new WeakMap);var a=Lr[n],o=[],s=new Set,c=new Set(i),l=function(e){e&&!s.has(e)&&(s.add(e),l(e.parentNode))};i.forEach(l);var u=function(e){e&&!c.has(e)&&Array.prototype.forEach.call(e.children,function(e){if(s.has(e))u(e);else try{var t=e.getAttribute(r),i=t!==null&&t!==`false`,c=(Fr.get(e)||0)+1,l=(a.get(e)||0)+1;Fr.set(e,c),a.set(e,l),o.push(e),c===1&&i&&Ir.set(e,!0),l===1&&e.setAttribute(n,`true`),i||e.setAttribute(r,`true`)}catch(t){console.error(`aria-hidden: cannot operate on `,e,t)}})};return u(t),s.clear(),Rr++,function(){o.forEach(function(e){var t=Fr.get(e)-1,i=a.get(e)-1;Fr.set(e,t),a.set(e,i),t||(Ir.has(e)||e.removeAttribute(r),Ir.delete(e)),i||e.removeAttribute(n)}),Rr--,Rr||(Fr=new WeakMap,Fr=new WeakMap,Ir=new WeakMap,Lr={})}},Hr=function(e,t,n){n===void 0&&(n=`data-aria-hidden`);var r=Array.from(Array.isArray(e)?e:[e]),i=t||Pr(e);return i?(r.push.apply(r,Array.from(i.querySelectorAll(`[aria-live], script`))),Vr(r,i,n,`aria-hidden`)):function(){return null}},Ur=f(`group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-(--duration-fast) ease-(--ease-standard) outline-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,{variants:{variant:{default:`bg-primary text-primary-foreground hover:bg-primary/80`,outline:`border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50`,secondary:`bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground`,ghost:`hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50`,destructive:`bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:outline-destructive/70 dark:bg-destructive/20 dark:hover:bg-destructive/30`,link:`text-primary underline-offset-4 hover:underline`},size:{default:`h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2`,xs:`h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3`,sm:`h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5`,lg:`h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2`,icon:`size-8`,"icon-xs":`size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3`,"icon-sm":`size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg`,"icon-lg":`size-9`}},defaultVariants:{variant:`default`,size:`default`}});function Wr({className:e,variant:t=`default`,size:n=`default`,asChild:r=!1,...i}){let a=r?Ie:`button`;return(0,s.jsx)(a,{"data-slot":`button`,"data-variant":t,"data-size":n,className:Oe(Ur({variant:t,size:n,className:e})),...i})}var W=typeof window<`u`&&typeof document<`u`,Gr=`useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict`;function Kr(e=21){let t=typeof crypto<`u`&&typeof crypto.getRandomValues==`function`?crypto:null;if(t){let n=new Uint8Array(e);t.getRandomValues(n);let r=``;for(let t=0;t<e;t++)r+=Gr[n[t]&63];return r}let n=``,r=e|0;for(;r--;)n+=Gr[Math.random()*64|0];return n}function qr(){return window.location.origin+`/wails/runtime`}var Jr=524288,Yr=class extends Error{constructor(e,t){super(e,t),this.name=`RuntimeError`}},Xr=Object.freeze({Call:0,Clipboard:1,Application:2,Events:3,ContextMenu:4,Dialog:5,Window:6,Screens:7,System:8,Browser:9,CancelCall:10,IOS:11,Android:12}),Zr=Kr(),Qr=null;function $r(e,t=``){return function(n,r=null){return ei(e,n,t,r)}}async function ei(e,t,n,r){if(Qr)return Qr.call(e,t,n,r);let i=new URL(qr()),a={object:e,method:t};r!=null&&(a.args=r);let o={"x-wails-client-id":Zr,"Content-Type":`application/json`};n&&(o[`x-wails-window-name`]=n);let s=JSON.stringify(a),c;if(c=s.length>Jr?await ti(i,o,s):await fetch(i,{method:`POST`,headers:o,body:s}),!c.ok){if(c.headers.get(`Content-Type`)?.includes(`application/json`)){let e=await c.json(),t;switch(e.kind){case`ReferenceError`:t=ReferenceError(e.message);break;case`TypeError`:t=TypeError(e.message);break;case`RuntimeError`:t=new Yr(e.message);break;default:t=Error(e.message)}throw t.cause=e.cause,t}throw Error(await c.text())}return(c.headers.get(`Content-Type`)?.indexOf(`application/json`)??-1)===-1?c.text():c.json()}async function ti(e,t,n){let r=Kr(),i=new TextEncoder().encode(n),a=Math.ceil(i.length/Jr);for(let n=0;n<a-1;n++){let o=i.subarray(n*Jr,(n+1)*Jr),s=await fetch(e,{method:`POST`,headers:Object.assign(Object.assign({},t),{"x-wails-chunk-id":r,"x-wails-chunk-index":String(n),"x-wails-chunk-total":String(a)}),body:o});if(!s.ok)throw Error(await s.text())}return fetch(e,{method:`POST`,headers:Object.assign(Object.assign({},t),{"x-wails-chunk-id":r,"x-wails-chunk-index":String(a-1),"x-wails-chunk-total":String(a)}),body:i.subarray((a-1)*Jr)})}var ni=W&&typeof window.wails?.invokeAsync==`function`?window.wails:null;if(ni){let e=new Map;window._wailsAndroidCallback=(t,n,r)=>{let i=e.get(t);if(i){if(e.delete(t),r)i.reject(Error(r));else try{let e=JSON.parse(n??`{}`);if(!e.ok){i.reject(Error(e.error??`unknown runtime call error`));return}i.resolve(`text`in e?e.text:e.data)}catch(e){i.reject(e)}}},Qr={call(t,n,r,i){return new Promise((a,o)=>{let s=Kr();e.set(s,{resolve:a,reject:o});try{ni.invokeAsync(s,JSON.stringify({object:t,method:n,windowName:r,args:i??null,clientId:Zr}))}catch(t){e.delete(s),o(t)}})}}}var ri=t({Capabilities:()=>di,Environment:()=>fi,IsAMD64:()=>bi,IsARM:()=>xi,IsARM64:()=>Si,IsAndroid:()=>_i,IsDarkMode:()=>ui,IsDebug:()=>Ci,IsDesktop:()=>yi,IsIOS:()=>gi,IsLinux:()=>mi,IsMac:()=>hi,IsMobile:()=>vi,IsWindows:()=>pi,invoke:()=>li}),ii=$r(Xr.System),ai=0,oi=1,si=2,ci=(function(){try{if(window.chrome?.webview?.postMessage)return window.chrome.webview.postMessage.bind(window.chrome.webview);if(window.webkit?.messageHandlers?.external?.postMessage)return window.webkit.messageHandlers.external.postMessage.bind(window.webkit.messageHandlers.external);if(window.wails?.invoke)return e=>window.wails.invoke(typeof e==`string`?e:JSON.stringify(e))}catch{}return console.warn(`
%c⚠️ Browser Environment Detected %c

%cOnly UI previews are available in the browser. For full functionality, please run the application in desktop mode.
More information at: https://v3.wails.io/learn/build/#using-a-browser-for-development
`,`background: #ffffff; color: #000000; font-weight: bold; padding: 4px 8px; border-radius: 4px; border: 2px solid #000000;`,`background: transparent;`,`color: #ffffff; font-style: italic; font-weight: bold;`),null})();function li(e){ci?.(e)}function ui(){return ii(ai)}async function di(){return ii(si)}function fi(){return ii(oi)}function pi(){return window._wails?.environment?.OS===`windows`}function mi(){return window._wails?.environment?.OS===`linux`}function hi(){return window._wails?.environment?.OS===`darwin`}function gi(){return window._wails?.environment?.OS===`ios`}function _i(){return window._wails?.environment?.OS===`android`}function vi(){return gi()||_i()}function yi(){return hi()||pi()||mi()}function bi(){return window._wails?.environment?.Arch===`amd64`}function xi(){return window._wails?.environment?.Arch===`arm`}function Si(){return window._wails?.environment?.Arch===`arm64`}function Ci(){return!!window._wails?.environment?.Debug}function wi(){return new MouseEvent(`mousedown`).buttons===0}function Ti(e){return e.target instanceof HTMLElement?e.target:!(e.target instanceof HTMLElement)&&e.target instanceof Node?e.target.parentElement??document.body:document.body}var Ei=!1;W&&document.addEventListener(`DOMContentLoaded`,()=>{Ei=!0});function Di(e){Ei||document.readyState===`complete`?e():document.addEventListener(`DOMContentLoaded`,e)}W&&window.addEventListener(`contextmenu`,ji);var Oi=$r(Xr.ContextMenu),ki=0;function Ai(e,t,n,r){Oi(ki,{id:e,x:t,y:n,data:r})}function ji(e){let t=Ti(e),n=window.getComputedStyle(t).getPropertyValue(`--custom-contextmenu`).trim();if(n){e.preventDefault();let r=window.getComputedStyle(t).getPropertyValue(`--custom-contextmenu-data`);Ai(n,e.clientX,e.clientY,r)}else Mi(e,t)}function Mi(e,t){if(Ci())return;switch(window.getComputedStyle(t).getPropertyValue(`--default-contextmenu`).trim()){case`show`:return;case`hide`:e.preventDefault();return}if(t.isContentEditable)return;let n=window.getSelection(),r=n&&n.toString().length>0;if(r)for(let e=0;e<n.rangeCount;e++){let r=n.getRangeAt(e).getClientRects();for(let e=0;e<r.length;e++){let n=r[e];if(document.elementFromPoint(n.left,n.top)===t)return}}(t instanceof HTMLInputElement||t instanceof HTMLTextAreaElement)&&(r||!t.readOnly&&!t.disabled)||e.preventDefault()}function Ni(e){try{return window._wails.flags[e]}catch(t){throw Error(`Unable to retrieve flag '`+e+`': `+t,{cause:t})}}var Pi=!1,Fi=!1,Ii=!1,Li=!1,Ri=!1,zi=``,Bi=`auto`,Vi=0,Hi=!1;W&&(Hi=wi(),window._wails=window._wails||{},window._wails.setResizable=e=>{Ii=e,Ii||(Li=Ri=!1,G())});var Ui=!1;function Wi(){let e=window._wails?.environment?.OS;if(e===`ios`||e===`android`)return!0;let t=navigator.userAgent||navigator.vendor||window.opera||``;return/android|iphone|ipad|ipod|iemobile|wpdesktop/i.test(t)}function Gi(){if(!Ui&&!Wi()){window.addEventListener(`mousedown`,Zi,{capture:!0}),window.addEventListener(`mousemove`,Zi,{capture:!0}),window.addEventListener(`mouseup`,Zi,{capture:!0});for(let e of[`click`,`contextmenu`,`dblclick`])window.addEventListener(e,Ki,{capture:!0});Ui=!0}}if(W){Gi(),document.addEventListener(`DOMContentLoaded`,Gi,{once:!0});let e=0,t=window.setInterval(()=>{Ui?window.clearInterval(t):(Gi(),++e>100&&window.clearInterval(t))},50)}function Ki(e){e.type===`dblclick`&&hi()&&window===window.top&&qi(e)?(e.stopImmediatePropagation(),e.stopPropagation(),e.preventDefault(),li(`wails:drag:doubleclick`)):(Fi||Ri)&&(e.stopImmediatePropagation(),e.stopPropagation(),e.preventDefault())}function qi(e){let t=Ti(e);return window.getComputedStyle(t).getPropertyValue(`--wails-draggable`).trim()===`drag`&&e.offsetX>=0&&e.offsetX<t.clientWidth&&e.offsetY>=0&&e.offsetY<t.clientHeight}var Ji=0,Yi=1,Xi=2;function Zi(e){let t,n=e.buttons;switch(e.type){case`mousedown`:t=Ji,Hi||(n=Vi|1<<e.button);break;case`mouseup`:t=Yi,Hi||(n=Vi&~(1<<e.button));break;default:t=Xi,Hi||(n=Vi)}let r=Vi&~n,i=n&~Vi;Vi=n,t===Ji&&!(i&e.button)&&(r|=1<<e.button,i|=1<<e.button),(t!==Xi&&Ri||Fi&&(t===Ji||e.button!==0))&&(e.stopImmediatePropagation(),e.stopPropagation(),e.preventDefault()),r&1&&$i(e),i&1&&Qi(e),t===Xi&&ta(e)}function Qi(e){if(Pi=!1,Li=!1,pi()||e.type!==`mousedown`||e.button!==0||e.detail===1){if(zi){if(e.type!==`mousedown`)return;Li=!0}else Pi=qi(e)}}function $i(e){Pi=!1,Fi=!1,Li=!1,Ri=!1}var ea=Object.freeze({"se-resize":`nwse-resize`,"sw-resize":`nesw-resize`,"nw-resize":`nwse-resize`,"ne-resize":`nesw-resize`,"w-resize":`ew-resize`,"n-resize":`ns-resize`,"s-resize":`ns-resize`,"e-resize":`ew-resize`});function G(e){e?(zi||(Bi=document.body.style.cursor),document.body.style.cursor=ea[e]):!e&&zi&&(document.body.style.cursor=Bi),zi=e||``}function ta(e){if(Li&&zi?(Ri=!0,li(`wails:resize:`+zi)):Pi&&(Fi=!0,li(`wails:drag`)),Fi||Ri){Pi=Li=!1;return}if(!Ii||!pi()&&!(mi()&&Ni(`frameless`))){zi&&G();return}let t=Ni(`system.resizeHandleHeight`)||5,n=Ni(`system.resizeHandleWidth`)||5,r=Ni(`resizeCornerExtra`)||10,i=Math.max(0,window.innerWidth-document.documentElement.clientWidth),a=Math.max(0,window.innerHeight-document.documentElement.clientHeight),o=window.innerWidth-i,s=window.innerHeight-a,c=e.clientX<o&&o-e.clientX<n,l=e.clientX<n,u=e.clientY<t,d=e.clientY<s&&s-e.clientY<t,f=e.clientX<o&&o-e.clientX<n+r,p=e.clientX<n+r,m=e.clientY<t+r,h=e.clientY<s&&s-e.clientY<t+r;!p&&!m&&!h&&!f?G():f&&h?G(`se-resize`):p&&h?G(`sw-resize`):p&&m?G(`nw-resize`):m&&f?G(`ne-resize`):l?G(`w-resize`):u?G(`n-resize`):d?G(`s-resize`):c?G(`e-resize`):G()}var na=`--wails-non-client-region`,ra=`wails:runtime-config-ready`,ia=new Set([`caption`,`minimize`,`maximize`,`close`]);W&&(window._wails=window._wails||{});var aa=!1,oa=``,sa=new Set,ca,la=!1;function ua(e){let t=e.trim().toLowerCase();if(ia.has(t))return t}function da(e){if(!(e instanceof HTMLElement))return;let t=ua(window.getComputedStyle(e).getPropertyValue(na));if(!t)return;let n=e.parentElement;if(!(n&&ua(window.getComputedStyle(n).getPropertyValue(na))===t))return t}function fa(e){let t=window.getComputedStyle(e);return t.display!==`none`&&t.visibility!==`hidden`&&t.contentVisibility!==`hidden`}function pa(e){if(!(e instanceof HTMLElement))return;let t=da(e);if(!t||!fa(e))return;let n=e.getBoundingClientRect();if(n.width<=0||n.height<=0)return;let r=window.devicePixelRatio||1,i=Math.floor(n.left*r),a=Math.floor(n.top*r),o=Math.ceil(n.right*r),s=Math.ceil(n.bottom*r);if(!(o<=i||s<=a))return{kind:t,left:i,top:a,right:o,bottom:s}}function ma(){let e=[];if(document.documentElement&&e.push(document.documentElement),document.body){e.push(document.body);for(let t of document.body.querySelectorAll(`*`))e.push(t)}return e}function ha(e){if(typeof ResizeObserver>`u`)return;ca??=new ResizeObserver(_a);let t=new Set(e);for(let e of sa)t.has(e)||ca.unobserve(e);for(let e of t)sa.has(e)||ca.observe(e);sa=t}function ga(){aa=!1;let e=ma(),t=[],n=[];for(let r of e){let e=pa(r);e&&(t.push(e),n.push(r))}ha(n);let r=JSON.stringify({version:1,regions:t});r!==oa&&(oa=r,li(`wails:non-client-region:`+r))}function _a(){aa||(aa=!0,window.requestAnimationFrame(ga))}function va(){var e,t;la||(la=!0,_a(),new MutationObserver(_a).observe(document.documentElement,{attributes:!0,childList:!0,subtree:!0}),window.addEventListener(`resize`,_a),window.addEventListener(`scroll`,_a,!0),(e=window.visualViewport)==null||e.addEventListener(`resize`,_a),(t=window.visualViewport)==null||t.addEventListener(`scroll`,_a))}function ya(){let e=window._wails.environment?.OS;if(e===void 0)return!1;let t=window._wails.flags?.nonClientRegionTracking;return e===`windows`&&t===!0&&Di(va),!0}W&&!ya()&&window.addEventListener(ra,ya,{once:!0});var ba=t({OpenURL:()=>Ca}),xa=$r(Xr.Browser),Sa=0;function Ca(e){return xa(Sa,{url:e.toString()})}var wa=Function.prototype.toString,Ta=typeof Reflect==`object`&&Reflect!==null&&Reflect.apply,Ea,Da;if(typeof Ta==`function`&&typeof Object.defineProperty==`function`)try{Ea=Object.defineProperty({},"length",{get:function(){throw Da}}),Da={},Ta(function(){throw 42},null,Ea)}catch(e){e!==Da&&(Ta=null)}else Ta=null;var Oa=/^\s*class\b/,ka=function(e){try{var t=wa.call(e);return Oa.test(t)}catch{return!1}},Aa=function(e){try{return!ka(e)&&(wa.call(e),!0)}catch{return!1}},ja=Object.prototype.toString,Ma=`[object Object]`,Na=`[object Function]`,Pa=`[object GeneratorFunction]`,Fa=`[object HTMLAllCollection]`,Ia=`[object HTML document.all class]`,La=`[object HTMLCollection]`,Ra=typeof Symbol==`function`&&!!Symbol.toStringTag,za=!(0 in[,]),Ba=function(){return!1};if(typeof document==`object`){var Va=document.all;ja.call(Va)===ja.call(document.all)&&(Ba=function(e){if((za||!e)&&(e===void 0||typeof e==`object`))try{var t=ja.call(e);return(t===Fa||t===Ia||t===La||t===Ma)&&e(``)==null}catch{}return!1})}function Ha(e){if(Ba(e))return!0;if(!e||typeof e!=`function`&&typeof e!=`object`)return!1;try{Ta(e,null,Ea)}catch(e){if(e!==Da)return!1}return!ka(e)&&Aa(e)}function Ua(e){if(Ba(e))return!0;if(!e||typeof e!=`function`&&typeof e!=`object`)return!1;if(Ra)return Aa(e);if(ka(e))return!1;var t=ja.call(e);return t!==Na&&t!==Pa&&!/^\[object HTML/.test(t)?!1:Aa(e)}var Wa=Ta?Ha:Ua,Ga=class extends Error{constructor(e,t){super(e,t),this.name=`CancelError`}},Ka=class extends Error{constructor(e,t,n){super((n??`Unhandled rejection in cancelled promise.`)+` Reason: `+ro(t),{cause:t}),this.promise=e,this.name=`CancelledRejectionError`}},qa=Symbol(`barrier`),Ja=Symbol(`cancelImpl`),Ya=Symbol.species??Symbol(`speciesPolyfill`),Xa=class e extends Promise{constructor(e,t){let n,r;if(super((e,t)=>{n=e,r=t}),this.constructor[Ya]!==Promise)throw TypeError(`CancellablePromise does not support transparent subclassing. Please refrain from overriding the [Symbol.species] static property.`);let i={promise:this,resolve:n,reject:r,get oncancelled(){return t??null},set oncancelled(e){t=e??void 0}},a={get root(){return a},resolving:!1,settled:!1};Object.defineProperties(this,{[qa]:{configurable:!1,enumerable:!1,writable:!0,value:null},[Ja]:{configurable:!1,enumerable:!1,writable:!1,value:Za(i,a)}});let o=$a(i,a);try{e(Qa(i,a),o)}catch(e){a.resolving?console.log(`Unhandled exception in CancellablePromise executor.`,e):o(e)}}cancel(t){return new e(e=>{Promise.all([this[Ja](new Ga(`Promise cancelled.`,{cause:t})),io(this)]).then(()=>e(),()=>e())})}cancelOn(e){return e.aborted?this.cancel(e.reason):e.addEventListener(`abort`,()=>void this.cancel(e.reason),{capture:!0}),this}then(t,n,r){if(!(this instanceof e))throw TypeError(`CancellablePromise.prototype.then called on an invalid object.`);if(Wa(t)||(t=to),Wa(n)||(n=no),t===to&&n==no)return new e(e=>e(this));let i={};return this[qa]=i,new e((e,r)=>{super.then(n=>{var a;this[qa]===i&&(this[qa]=null),(a=i.resolve)==null||a.call(i);try{e(t(n))}catch(e){r(e)}},t=>{var a;this[qa]===i&&(this[qa]=null),(a=i.resolve)==null||a.call(i);try{e(n(t))}catch(e){r(e)}})},async e=>{try{return r?.(e)}finally{await this.cancel(e)}})}catch(e,t){return this.then(void 0,e,t)}finally(t,n){if(!(this instanceof e))throw TypeError(`CancellablePromise.prototype.finally called on an invalid object.`);return Wa(t)?this.then(n=>e.resolve(t()).then(()=>n),n=>e.resolve(t()).then(()=>{throw n}),n):this.then(t,t,n)}static get[Ya](){return Promise}static all(t){let n=Array.from(t),r=n.length===0?e.resolve(n):new e((e,t)=>{Promise.all(n).then(e,t)},e=>eo(r,n,e));return r}static allSettled(t){let n=Array.from(t),r=n.length===0?e.resolve(n):new e((e,t)=>{Promise.allSettled(n).then(e,t)},e=>eo(r,n,e));return r}static any(t){let n=Array.from(t),r=n.length===0?e.resolve(n):new e((e,t)=>{Promise.any(n).then(e,t)},e=>eo(r,n,e));return r}static race(t){let n=Array.from(t),r=new e((e,t)=>{Promise.race(n).then(e,t)},e=>eo(r,n,e));return r}static cancel(t){let n=new e(()=>{});return n.cancel(t),n}static timeout(t,n){let r=new e(()=>{});return AbortSignal&&typeof AbortSignal==`function`&&AbortSignal.timeout&&typeof AbortSignal.timeout==`function`?AbortSignal.timeout(t).addEventListener(`abort`,()=>void r.cancel(n)):setTimeout(()=>void r.cancel(n),t),r}static sleep(t,n){return new e(e=>{setTimeout(()=>e(n),t)})}static reject(t){return new e((e,n)=>n(t))}static resolve(t){return t instanceof e?t:new e(e=>e(t))}static withResolvers(){let t={oncancelled:null};return t.promise=new e((e,n)=>{t.resolve=e,t.reject=n},e=>{var n;(n=t.oncancelled)==null||n.call(t,e)}),t}};function Za(e,t){let n;return r=>{if(t.settled||(t.settled=!0,t.reason=r,e.reject(r),Promise.prototype.then.call(e.promise,void 0,e=>{if(e!==r)throw e})),t.reason&&e.oncancelled)return n=new Promise(n=>{try{n(e.oncancelled(t.reason.cause))}catch(t){Promise.reject(new Ka(e.promise,t,`Unhandled exception in oncancelled callback.`))}}).catch(t=>{Promise.reject(new Ka(e.promise,t,`Unhandled rejection in oncancelled callback.`))}),e.oncancelled=null,n}}function Qa(e,t){return n=>{if(!t.resolving){if(t.resolving=!0,n===e.promise){if(t.settled)return;t.settled=!0,e.reject(TypeError(`A promise cannot be resolved with itself.`))}else{if(n!=null&&(typeof n==`object`||typeof n==`function`)){let r;try{r=n.then}catch(n){t.settled=!0,e.reject(n);return}if(Wa(r)){try{let r=n.cancel;if(Wa(r)){let i=e=>{Reflect.apply(r,n,[e])};t.reason?Za(Object.assign(Object.assign({},e),{oncancelled:i}),t)(t.reason):e.oncancelled=i}}catch{}let i={root:t.root,resolving:!1,get settled(){return this.root.settled},set settled(e){this.root.settled=e},get reason(){return this.root.reason}},a=$a(e,i);try{Reflect.apply(r,n,[Qa(e,i),a])}catch(e){a(e)}return}}t.settled||(t.settled=!0,e.resolve(n))}}}}function $a(e,t){return n=>{if(!t.resolving){if(t.resolving=!0,t.settled){try{if(n instanceof Ga&&t.reason instanceof Ga&&Object.is(n.cause,t.reason.cause))return}catch{}Promise.reject(new Ka(e.promise,n))}else t.settled=!0,e.reject(n)}}}function eo(e,t,n){let r=[];for(let i of t){let t;try{if(!Wa(i.then)||(t=i.cancel,!Wa(t)))continue}catch{continue}let a;try{a=Reflect.apply(t,i,[n])}catch(t){Promise.reject(new Ka(e,t,`Unhandled exception in cancel method.`));continue}a&&r.push((a instanceof Promise?a:Promise.resolve(a)).catch(t=>{Promise.reject(new Ka(e,t,`Unhandled rejection in cancel method.`))}))}return Promise.all(r)}function to(e){return e}function no(e){throw e}function ro(e){try{if(e instanceof Error||typeof e!=`object`||e.toString!==Object.prototype.toString)return``+e}catch{}try{return JSON.stringify(e)}catch{}try{return Object.prototype.toString.call(e)}catch{}return`<could not convert error to string>`}function io(e){let t=e[qa]??{};return`promise`in t||Object.assign(t,ao()),e[qa]??(t.resolve(),e[qa]=t),t.promise}var ao=Promise.withResolvers;ao=ao&&typeof ao==`function`?ao.bind(Promise):function(){let e,t;return{promise:new Promise((n,r)=>{e=n,t=r}),resolve:e,reject:t}};var oo=t({ByID:()=>go,ByName:()=>ho,Call:()=>mo,RuntimeError:()=>Yr});W&&(window._wails=window._wails||{});var so=$r(Xr.Call),co=$r(Xr.CancelCall),lo=new Map,uo=0,fo=0;function po(){let e;do e=Kr();while(lo.has(e));return e}function mo(e){let t=po(),n=Xa.withResolvers();lo.set(t,{resolve:n.resolve,reject:n.reject});let r=so(uo,Object.assign({"call-id":t},e)),i=!0;r.then(e=>{i=!1,lo.delete(t),n.resolve(e)},e=>{i=!1,lo.delete(t),n.reject(e)});let a=()=>(lo.delete(t),co(fo,{"call-id":t}).catch(e=>{console.error(`Error while requesting binding call cancellation:`,e)}));return n.oncancelled=()=>i?a():r.then(a),n.promise}function ho(e,...t){return mo({methodName:e,args:t})}function go(e,...t){return mo({methodID:e,args:t})}var _o=t({SetText:()=>xo,Text:()=>So}),vo=$r(Xr.Clipboard),yo=0,bo=1;function xo(e){return vo(yo,{text:e})}function So(){return vo(bo)}var Co={},K=new Map,wo=class{constructor(e,t,n){this.eventName=e,this.callback=t,this.maxCallbacks=n||-1}dispatch(e){try{this.callback(e)}catch(e){console.error(e)}return this.maxCallbacks!==-1&&(--this.maxCallbacks,this.maxCallbacks===0)}};function To(e){let t=K.get(e.eventName);t&&(t=t.filter(t=>t!==e),t.length===0?K.delete(e.eventName):K.set(e.eventName,t))}var Eo=Object.freeze({Windows:Object.freeze({APMPowerSettingChange:`windows:APMPowerSettingChange`,APMPowerStatusChange:`windows:APMPowerStatusChange`,APMResumeAutomatic:`windows:APMResumeAutomatic`,APMResumeSuspend:`windows:APMResumeSuspend`,APMSuspend:`windows:APMSuspend`,ApplicationStarted:`windows:ApplicationStarted`,SystemThemeChanged:`windows:SystemThemeChanged`,WebViewNavigationCompleted:`windows:WebViewNavigationCompleted`,WindowActive:`windows:WindowActive`,WindowBackgroundErase:`windows:WindowBackgroundErase`,WindowClickActive:`windows:WindowClickActive`,WindowClosing:`windows:WindowClosing`,WindowDidMove:`windows:WindowDidMove`,WindowDidResize:`windows:WindowDidResize`,WindowDPIChanged:`windows:WindowDPIChanged`,WindowDragDrop:`windows:WindowDragDrop`,WindowDragEnter:`windows:WindowDragEnter`,WindowDragLeave:`windows:WindowDragLeave`,WindowDragOver:`windows:WindowDragOver`,WindowEndMove:`windows:WindowEndMove`,WindowEndResize:`windows:WindowEndResize`,WindowFullscreen:`windows:WindowFullscreen`,WindowHide:`windows:WindowHide`,WindowInactive:`windows:WindowInactive`,WindowKeyDown:`windows:WindowKeyDown`,WindowKeyUp:`windows:WindowKeyUp`,WindowKillFocus:`windows:WindowKillFocus`,WindowNonClientHit:`windows:WindowNonClientHit`,WindowNonClientMouseDown:`windows:WindowNonClientMouseDown`,WindowNonClientMouseLeave:`windows:WindowNonClientMouseLeave`,WindowNonClientMouseMove:`windows:WindowNonClientMouseMove`,WindowNonClientMouseUp:`windows:WindowNonClientMouseUp`,WindowPaint:`windows:WindowPaint`,WindowRestore:`windows:WindowRestore`,WindowSetFocus:`windows:WindowSetFocus`,WindowShow:`windows:WindowShow`,WindowStartMove:`windows:WindowStartMove`,WindowStartResize:`windows:WindowStartResize`,WindowUnFullscreen:`windows:WindowUnFullscreen`,WindowZOrderChanged:`windows:WindowZOrderChanged`,WindowMinimise:`windows:WindowMinimise`,WindowUnMinimise:`windows:WindowUnMinimise`,WindowMaximise:`windows:WindowMaximise`,WindowUnMaximise:`windows:WindowUnMaximise`}),Mac:Object.freeze({ApplicationDidBecomeActive:`mac:ApplicationDidBecomeActive`,ApplicationDidChangeBackingProperties:`mac:ApplicationDidChangeBackingProperties`,ApplicationDidChangeEffectiveAppearance:`mac:ApplicationDidChangeEffectiveAppearance`,ApplicationDidChangeIcon:`mac:ApplicationDidChangeIcon`,ApplicationDidChangeOcclusionState:`mac:ApplicationDidChangeOcclusionState`,ApplicationDidChangeScreenParameters:`mac:ApplicationDidChangeScreenParameters`,ApplicationDidChangeStatusBarFrame:`mac:ApplicationDidChangeStatusBarFrame`,ApplicationDidChangeStatusBarOrientation:`mac:ApplicationDidChangeStatusBarOrientation`,ApplicationDidChangeTheme:`mac:ApplicationDidChangeTheme`,ApplicationDidFinishLaunching:`mac:ApplicationDidFinishLaunching`,ApplicationDidHide:`mac:ApplicationDidHide`,ApplicationDidResignActive:`mac:ApplicationDidResignActive`,ApplicationDidUnhide:`mac:ApplicationDidUnhide`,ApplicationDidUpdate:`mac:ApplicationDidUpdate`,ApplicationDidWake:`mac:ApplicationDidWake`,ApplicationScreensDidSleep:`mac:ApplicationScreensDidSleep`,ApplicationScreensDidWake:`mac:ApplicationScreensDidWake`,ApplicationShouldHandleReopen:`mac:ApplicationShouldHandleReopen`,ApplicationWillBecomeActive:`mac:ApplicationWillBecomeActive`,ApplicationWillFinishLaunching:`mac:ApplicationWillFinishLaunching`,ApplicationWillHide:`mac:ApplicationWillHide`,ApplicationWillResignActive:`mac:ApplicationWillResignActive`,ApplicationWillSleep:`mac:ApplicationWillSleep`,ApplicationWillTerminate:`mac:ApplicationWillTerminate`,ApplicationWillUnhide:`mac:ApplicationWillUnhide`,ApplicationWillUpdate:`mac:ApplicationWillUpdate`,MenuDidAddItem:`mac:MenuDidAddItem`,MenuDidBeginTracking:`mac:MenuDidBeginTracking`,MenuDidClose:`mac:MenuDidClose`,MenuDidDisplayItem:`mac:MenuDidDisplayItem`,MenuDidEndTracking:`mac:MenuDidEndTracking`,MenuDidHighlightItem:`mac:MenuDidHighlightItem`,MenuDidOpen:`mac:MenuDidOpen`,MenuDidPopUp:`mac:MenuDidPopUp`,MenuDidRemoveItem:`mac:MenuDidRemoveItem`,MenuDidSendAction:`mac:MenuDidSendAction`,MenuDidSendActionToItem:`mac:MenuDidSendActionToItem`,MenuDidUpdate:`mac:MenuDidUpdate`,MenuWillAddItem:`mac:MenuWillAddItem`,MenuWillBeginTracking:`mac:MenuWillBeginTracking`,MenuWillDisplayItem:`mac:MenuWillDisplayItem`,MenuWillEndTracking:`mac:MenuWillEndTracking`,MenuWillHighlightItem:`mac:MenuWillHighlightItem`,MenuWillOpen:`mac:MenuWillOpen`,MenuWillPopUp:`mac:MenuWillPopUp`,MenuWillRemoveItem:`mac:MenuWillRemoveItem`,MenuWillSendAction:`mac:MenuWillSendAction`,MenuWillSendActionToItem:`mac:MenuWillSendActionToItem`,MenuWillUpdate:`mac:MenuWillUpdate`,WebViewDidCommitNavigation:`mac:WebViewDidCommitNavigation`,WebViewDidFinishNavigation:`mac:WebViewDidFinishNavigation`,WebViewDidReceiveServerRedirectForProvisionalNavigation:`mac:WebViewDidReceiveServerRedirectForProvisionalNavigation`,WebViewDidStartProvisionalNavigation:`mac:WebViewDidStartProvisionalNavigation`,WindowDidBecomeKey:`mac:WindowDidBecomeKey`,WindowDidBecomeMain:`mac:WindowDidBecomeMain`,WindowDidBeginSheet:`mac:WindowDidBeginSheet`,WindowDidChangeAlpha:`mac:WindowDidChangeAlpha`,WindowDidChangeBackingLocation:`mac:WindowDidChangeBackingLocation`,WindowDidChangeBackingProperties:`mac:WindowDidChangeBackingProperties`,WindowDidChangeCollectionBehavior:`mac:WindowDidChangeCollectionBehavior`,WindowDidChangeEffectiveAppearance:`mac:WindowDidChangeEffectiveAppearance`,WindowDidChangeOcclusionState:`mac:WindowDidChangeOcclusionState`,WindowDidChangeOrderingMode:`mac:WindowDidChangeOrderingMode`,WindowDidChangeScreen:`mac:WindowDidChangeScreen`,WindowDidChangeScreenParameters:`mac:WindowDidChangeScreenParameters`,WindowDidChangeScreenProfile:`mac:WindowDidChangeScreenProfile`,WindowDidChangeScreenSpace:`mac:WindowDidChangeScreenSpace`,WindowDidChangeScreenSpaceProperties:`mac:WindowDidChangeScreenSpaceProperties`,WindowDidChangeSharingType:`mac:WindowDidChangeSharingType`,WindowDidChangeSpace:`mac:WindowDidChangeSpace`,WindowDidChangeSpaceOrderingMode:`mac:WindowDidChangeSpaceOrderingMode`,WindowDidChangeTitle:`mac:WindowDidChangeTitle`,WindowDidChangeToolbar:`mac:WindowDidChangeToolbar`,WindowDidDeminiaturize:`mac:WindowDidDeminiaturize`,WindowDidEndSheet:`mac:WindowDidEndSheet`,WindowDidEnterFullScreen:`mac:WindowDidEnterFullScreen`,WindowDidEnterVersionBrowser:`mac:WindowDidEnterVersionBrowser`,WindowDidExitFullScreen:`mac:WindowDidExitFullScreen`,WindowDidExitVersionBrowser:`mac:WindowDidExitVersionBrowser`,WindowDidExpose:`mac:WindowDidExpose`,WindowDidFocus:`mac:WindowDidFocus`,WindowDidMiniaturize:`mac:WindowDidMiniaturize`,WindowDidMove:`mac:WindowDidMove`,WindowDidOrderOffScreen:`mac:WindowDidOrderOffScreen`,WindowDidOrderOnScreen:`mac:WindowDidOrderOnScreen`,WindowDidResignKey:`mac:WindowDidResignKey`,WindowDidResignMain:`mac:WindowDidResignMain`,WindowDidResize:`mac:WindowDidResize`,WindowDidUpdate:`mac:WindowDidUpdate`,WindowDidUpdateAlpha:`mac:WindowDidUpdateAlpha`,WindowDidUpdateCollectionBehavior:`mac:WindowDidUpdateCollectionBehavior`,WindowDidUpdateCollectionProperties:`mac:WindowDidUpdateCollectionProperties`,WindowDidUpdateShadow:`mac:WindowDidUpdateShadow`,WindowDidUpdateTitle:`mac:WindowDidUpdateTitle`,WindowDidUpdateToolbar:`mac:WindowDidUpdateToolbar`,WindowDidZoom:`mac:WindowDidZoom`,WindowFileDraggingEntered:`mac:WindowFileDraggingEntered`,WindowFileDraggingExited:`mac:WindowFileDraggingExited`,WindowFileDraggingPerformed:`mac:WindowFileDraggingPerformed`,WindowHide:`mac:WindowHide`,WindowMaximise:`mac:WindowMaximise`,WindowUnMaximise:`mac:WindowUnMaximise`,WindowMinimise:`mac:WindowMinimise`,WindowUnMinimise:`mac:WindowUnMinimise`,WindowShouldClose:`mac:WindowShouldClose`,WindowShow:`mac:WindowShow`,WindowWillBecomeKey:`mac:WindowWillBecomeKey`,WindowWillBecomeMain:`mac:WindowWillBecomeMain`,WindowWillBeginSheet:`mac:WindowWillBeginSheet`,WindowWillChangeOrderingMode:`mac:WindowWillChangeOrderingMode`,WindowWillClose:`mac:WindowWillClose`,WindowWillDeminiaturize:`mac:WindowWillDeminiaturize`,WindowWillEnterFullScreen:`mac:WindowWillEnterFullScreen`,WindowWillEnterVersionBrowser:`mac:WindowWillEnterVersionBrowser`,WindowWillExitFullScreen:`mac:WindowWillExitFullScreen`,WindowWillExitVersionBrowser:`mac:WindowWillExitVersionBrowser`,WindowWillFocus:`mac:WindowWillFocus`,WindowWillMiniaturize:`mac:WindowWillMiniaturize`,WindowWillMove:`mac:WindowWillMove`,WindowWillOrderOffScreen:`mac:WindowWillOrderOffScreen`,WindowWillOrderOnScreen:`mac:WindowWillOrderOnScreen`,WindowWillResignMain:`mac:WindowWillResignMain`,WindowWillResize:`mac:WindowWillResize`,WindowWillUnfocus:`mac:WindowWillUnfocus`,WindowWillUpdate:`mac:WindowWillUpdate`,WindowWillUpdateAlpha:`mac:WindowWillUpdateAlpha`,WindowWillUpdateCollectionBehavior:`mac:WindowWillUpdateCollectionBehavior`,WindowWillUpdateCollectionProperties:`mac:WindowWillUpdateCollectionProperties`,WindowWillUpdateShadow:`mac:WindowWillUpdateShadow`,WindowWillUpdateTitle:`mac:WindowWillUpdateTitle`,WindowWillUpdateToolbar:`mac:WindowWillUpdateToolbar`,WindowWillUpdateVisibility:`mac:WindowWillUpdateVisibility`,WindowWillUseStandardFrame:`mac:WindowWillUseStandardFrame`,WindowZoomIn:`mac:WindowZoomIn`,WindowZoomOut:`mac:WindowZoomOut`,WindowZoomReset:`mac:WindowZoomReset`,WebViewWebContentProcessDidTerminate:`mac:WebViewWebContentProcessDidTerminate`}),Linux:Object.freeze({ApplicationStartup:`linux:ApplicationStartup`,SystemDidWake:`linux:SystemDidWake`,SystemThemeChanged:`linux:SystemThemeChanged`,SystemWillSleep:`linux:SystemWillSleep`,WindowDeleteEvent:`linux:WindowDeleteEvent`,WindowDidMove:`linux:WindowDidMove`,WindowDidResize:`linux:WindowDidResize`,WindowFocusIn:`linux:WindowFocusIn`,WindowFocusOut:`linux:WindowFocusOut`,WindowLoadStarted:`linux:WindowLoadStarted`,WindowLoadRedirected:`linux:WindowLoadRedirected`,WindowLoadCommitted:`linux:WindowLoadCommitted`,WindowLoadFinished:`linux:WindowLoadFinished`}),iOS:Object.freeze({ApplicationDidBecomeActive:`ios:ApplicationDidBecomeActive`,ApplicationDidEnterBackground:`ios:ApplicationDidEnterBackground`,ApplicationDidFinishLaunching:`ios:ApplicationDidFinishLaunching`,ApplicationDidReceiveMemoryWarning:`ios:ApplicationDidReceiveMemoryWarning`,ApplicationWillEnterForeground:`ios:ApplicationWillEnterForeground`,ApplicationWillResignActive:`ios:ApplicationWillResignActive`,ApplicationWillTerminate:`ios:ApplicationWillTerminate`,WindowDidLoad:`ios:WindowDidLoad`,WindowWillAppear:`ios:WindowWillAppear`,WindowDidAppear:`ios:WindowDidAppear`,WindowWillDisappear:`ios:WindowWillDisappear`,WindowDidDisappear:`ios:WindowDidDisappear`,WindowSafeAreaInsetsChanged:`ios:WindowSafeAreaInsetsChanged`,WindowOrientationChanged:`ios:WindowOrientationChanged`,WindowTouchBegan:`ios:WindowTouchBegan`,WindowTouchMoved:`ios:WindowTouchMoved`,WindowTouchEnded:`ios:WindowTouchEnded`,WindowTouchCancelled:`ios:WindowTouchCancelled`,WebViewDidStartNavigation:`ios:WebViewDidStartNavigation`,WebViewDidFinishNavigation:`ios:WebViewDidFinishNavigation`,WebViewDidFailNavigation:`ios:WebViewDidFailNavigation`,WebViewDecidePolicyForNavigationAction:`ios:WebViewDecidePolicyForNavigationAction`,BatteryChanged:`ios:BatteryChanged`,NetworkChanged:`ios:NetworkChanged`,ThemeChanged:`ios:ThemeChanged`,ScreenLocked:`ios:ScreenLocked`,ScreenUnlocked:`ios:ScreenUnlocked`}),Android:Object.freeze({ActivityCreated:`android:ActivityCreated`,ActivityStarted:`android:ActivityStarted`,ActivityResumed:`android:ActivityResumed`,ActivityPaused:`android:ActivityPaused`,ActivityStopped:`android:ActivityStopped`,ActivityDestroyed:`android:ActivityDestroyed`,ApplicationLowMemory:`android:ApplicationLowMemory`,WebViewPageStarted:`android:WebViewPageStarted`,WebViewPageFinished:`android:WebViewPageFinished`,BatteryChanged:`android:BatteryChanged`,NetworkChanged:`android:NetworkChanged`,ThemeChanged:`android:ThemeChanged`,ScreenLocked:`android:ScreenLocked`,ScreenUnlocked:`android:ScreenUnlocked`}),Common:Object.freeze({ApplicationOpenedWithFile:`common:ApplicationOpenedWithFile`,ApplicationStarted:`common:ApplicationStarted`,ApplicationLaunchedWithUrl:`common:ApplicationLaunchedWithUrl`,ThemeChanged:`common:ThemeChanged`,SystemDidWake:`common:SystemDidWake`,SystemWillSleep:`common:SystemWillSleep`,WindowClosing:`common:WindowClosing`,WindowDidMove:`common:WindowDidMove`,WindowDidResize:`common:WindowDidResize`,WindowDPIChanged:`common:WindowDPIChanged`,WindowFilesDropped:`common:WindowFilesDropped`,WindowFocus:`common:WindowFocus`,WindowFullscreen:`common:WindowFullscreen`,WindowHide:`common:WindowHide`,WindowLostFocus:`common:WindowLostFocus`,WindowMaximise:`common:WindowMaximise`,WindowMinimise:`common:WindowMinimise`,WindowToggleFrameless:`common:WindowToggleFrameless`,WindowRestore:`common:WindowRestore`,WindowRuntimeReady:`common:WindowRuntimeReady`,WindowShow:`common:WindowShow`,WindowUnFullscreen:`common:WindowUnFullscreen`,WindowUnMaximise:`common:WindowUnMaximise`,WindowUnMinimise:`common:WindowUnMinimise`,WindowZoom:`common:WindowZoom`,WindowZoomIn:`common:WindowZoomIn`,WindowZoomOut:`common:WindowZoomOut`,WindowZoomReset:`common:WindowZoomReset`,BatteryChanged:`common:BatteryChanged`,NetworkChanged:`common:NetworkChanged`,ScreenLocked:`common:ScreenLocked`,ScreenUnlocked:`common:ScreenUnlocked`,LowMemory:`common:LowMemory`})}),Do=t({Emit:()=>Lo,Off:()=>Fo,OffAll:()=>Io,On:()=>No,OnMultiple:()=>Mo,Once:()=>Po,Types:()=>Eo,WailsEvent:()=>Ao});W&&(window._wails=window._wails||{},window._wails.dispatchWailsEvent=jo);var Oo=$r(Xr.Events),ko=0,Ao=class{constructor(e,t){this.name=e,this.data=t??null}};function jo(e){let t=K.get(e.name);if(!t)return;let n=new Ao(e.name,e.name in Co?Co[e.name](e.data):e.data);`sender`in e&&(n.sender=e.sender);let r=new Set;for(let e of t.slice())e.dispatch(n)&&r.add(e);if(r.size>0){let t=K.get(e.name);if(t){let n=t.filter(e=>!r.has(e));n.length===0?K.delete(e.name):K.set(e.name,n)}}}function Mo(e,t,n){let r=K.get(e)||[],i=new wo(e,t,n);return r.push(i),K.set(e,r),()=>To(i)}function No(e,t){return Mo(e,t,-1)}function Po(e,t){return Mo(e,t,1)}function Fo(...e){e.forEach(e=>K.delete(e))}function Io(){K.clear()}function Lo(e,t){return Oo(ko,new Ao(e,t))}var Ro=`data-file-drop-target`,zo=`file-drop-target-active`,q=null,Bo=0,Vo=1,Ho=2,Uo=3,Wo=4,Go=5,Ko=6,qo=7,Jo=8,Yo=9,Xo=10,Zo=11,Qo=12,$o=13,es=14,ts=15,ns=16,rs=17,is=18,as=19,os=20,ss=21,cs=22,ls=23,us=24,ds=25,fs=26,ps=27,ms=28,hs=29,gs=30,_s=31,vs=32,ys=33,bs=34,xs=35,Ss=36,Cs=37,ws=38,Ts=39,Es=40,Ds=41,Os=42,ks=43,As=44,js=45,Ms=46,Ns=47,Ps=48,Fs=49,Is=50,Ls=51,Rs=52;function zs(e){return e?e.closest(`[${Ro}]`):null}function Bs(){return window.chrome?.webview?.postMessageWithAdditionalObjects!=null&&window._wails?.flags?.enableFileDrop===!0}function Vs(e,t,n){window.chrome?.webview?.postMessageWithAdditionalObjects&&window.chrome.webview.postMessageWithAdditionalObjects(`file:drop:${e}:${t}`,n)}var Hs=!1;function Us(){Hs=!1,q&&=(q.classList.remove(zo),null)}function Ws(){window._wails?.flags?.enableFileDrop!==!1&&(Hs=!0)}function Gs(){Us()}function Ks(e,t){if(!Hs||window._wails?.flags?.enableFileDrop===!1)return;let n=zs(document.elementFromPoint(e,t));q&&q!==n&&q.classList.remove(zo),n?(n.classList.add(zo),q=n):q=null}var J=Symbol(`caller`),qs=new class e{constructor(t=``){this[J]=$r(Xr.Window,t);for(let t of Object.getOwnPropertyNames(e.prototype))t!==`constructor`&&typeof this[t]==`function`&&(this[t]=this[t].bind(this))}Get(t){return new e(t)}Position(){return this[J](Bo)}Center(){return this[J](Vo)}Close(){return this[J](Ho)}DisableSizeConstraints(){return this[J](Uo)}EnableSizeConstraints(){return this[J](Wo)}Focus(){return this[J](Go)}ForceReload(){return this[J](Ko)}Fullscreen(){return this[J](qo)}GetScreen(){return this[J](Jo)}GetZoom(){return this[J](Yo)}Height(){return this[J](Xo)}Hide(){return this[J](Zo)}IsFocused(){return this[J](Qo)}IsFullscreen(){return this[J]($o)}IsMaximised(){return this[J](es)}IsMinimised(){return this[J](ts)}Maximise(){return this[J](ns)}Minimise(){return this[J](rs)}Name(){return this[J](is)}OpenDevTools(){return this[J](as)}RelativePosition(){return this[J](os)}Reload(){return this[J](ss)}Resizable(){return this[J](cs)}Restore(){return this[J](ls)}SetPosition(e,t){return this[J](us,{x:e,y:t})}SetAlwaysOnTop(e){return this[J](ds,{alwaysOnTop:e})}SetBackgroundColour(e,t,n,r){return this[J](fs,{r:e,g:t,b:n,a:r})}SetFrameless(e){return this[J](ps,{frameless:e})}SetFullscreenButtonEnabled(e){return this[J](ms,{enabled:e})}SetMaxSize(e,t){return this[J](hs,{width:e,height:t})}SetMinSize(e,t){return this[J](gs,{width:e,height:t})}SetRelativePosition(e,t){return this[J](_s,{x:e,y:t})}SetResizable(e){return this[J](vs,{resizable:e})}SetSize(e,t){return this[J](ys,{width:e,height:t})}SetTitle(e){return this[J](bs,{title:e})}SetZoom(e){return this[J](xs,{zoom:e})}Show(){return this[J](Ss)}Size(){return this[J](Cs)}ToggleFullscreen(){return this[J](ws)}ToggleMaximise(){return this[J](Ts)}ToggleFrameless(){return this[J](Es)}UnFullscreen(){return this[J](Ds)}UnMaximise(){return this[J](Os)}UnMinimise(){return this[J](ks)}Width(){return this[J](As)}Zoom(){return this[J](js)}ZoomIn(){return this[J](Ms)}ZoomOut(){return this[J](Ns)}ZoomReset(){return this[J](Ps)}HandlePlatformFileDrop(e,t,n){if(window._wails?.flags?.enableFileDrop===!1)return;let r=zs(document.elementFromPoint(t,n));if(!r)return;let i={id:r.id,classList:Array.from(r.classList),attributes:{}};for(let e=0;e<r.attributes.length;e++){let t=r.attributes[e];i.attributes[t.name]=t.value}let a={filenames:e,x:t,y:n,elementDetails:i};this[J](Is,a),Us()}SetScreen(e){return this[J](Rs,{screenID:e})}SnapAssist(){return this[J](Fs)}Print(){return this[J](Ls)}}(``);function Js(){let e=document.documentElement,t=0;e.addEventListener(`dragenter`,e=>{if(!e.dataTransfer?.types.includes(`Files`))return;if(e.preventDefault(),window._wails?.flags?.enableFileDrop===!1){e.dataTransfer.dropEffect=`none`;return}t++;let n=zs(document.elementFromPoint(e.clientX,e.clientY));q&&q!==n&&q.classList.remove(zo),n?(n.classList.add(zo),e.dataTransfer.dropEffect=`copy`,q=n):(e.dataTransfer.dropEffect=`none`,q=null)},!1),e.addEventListener(`dragover`,e=>{if(!e.dataTransfer?.types.includes(`Files`))return;if(e.preventDefault(),window._wails?.flags?.enableFileDrop===!1){e.dataTransfer.dropEffect=`none`;return}let t=zs(document.elementFromPoint(e.clientX,e.clientY));q&&q!==t&&q.classList.remove(zo),t?(t.classList.contains(zo)||t.classList.add(zo),e.dataTransfer.dropEffect=`copy`,q=t):(e.dataTransfer.dropEffect=`none`,q=null)},!1),e.addEventListener(`dragleave`,e=>{e.dataTransfer?.types.includes(`Files`)&&(e.preventDefault(),window._wails?.flags?.enableFileDrop!==!1&&e.relatedTarget!==null&&(t--,(t===0||q&&!q.contains(e.relatedTarget))&&(q&&=(q.classList.remove(zo),null),t=0)))},!1),e.addEventListener(`drop`,e=>{if(e.dataTransfer?.types.includes(`Files`)&&(e.preventDefault(),window._wails?.flags?.enableFileDrop!==!1&&(t=0,q&&=(q.classList.remove(zo),null),Bs()))){let t=[];if(e.dataTransfer.items){for(let n of e.dataTransfer.items)if(n.kind===`file`){let e=n.getAsFile();e&&t.push(e)}}else if(e.dataTransfer.files)for(let n of e.dataTransfer.files)t.push(n);t.length>0&&Vs(e.clientX,e.clientY,t)}},!1)}typeof window<`u`&&typeof document<`u`&&Js(),W&&(window._wails=window._wails||{}),W&&(window._wails.invoke=li,window._wails.clientId=Zr),W&&(window._wails.handlePlatformFileDrop=qs.HandlePlatformFileDrop.bind(qs)),W&&(window._wails.handleDragEnter=Ws,window._wails.handleDragLeave=Gs,window._wails.handleDragOver=Ks),W&&li(`wails:runtime:ready`);function Ys(e){return fetch(e,{method:`HEAD`}).then(t=>{if(t.ok&&(t.headers.get(`content-type`)||``).toLowerCase().includes(`javascript`)){let t=document.createElement(`script`);t.src=e,document.head.appendChild(t)}}).catch(()=>{})}W&&Ys(`/wails/custom.js`);var Xs={9327511:`theme/api.Delete`,60968280:`translation/api.Providers`,61478506:`today/service.ExportMarkdown`,80144213:`feed/service.PreviewIcon`,88282241:`chat/api.Archived`,93524192:`library/service.GetArticleMetadata`,153830787:`library/service.BatchSetRead`,160209044:`applog/api.PickDir`,191553542:`library/service.MarkQueryRead`,220793528:`library/service.FetchImageDataURI`,222087680:`chat/api.OpenDefaultWorkspaceDir`,252287965:`notification/api.PreviewTask`,265525235:`theme/api.Dir`,271622861:`notification/api.CancelWeChatBinding`,287074396:`library/service.DeleteHighlight`,287315539:`appagent/api.SaveCustomShell`,317641650:`notification/api.CompleteWeChatBinding`,338867464:`applog/api.AvailableDates`,385331160:`appagent/api.ResolvePlan`,408844190:`appagent/api.Grants`,421779093:`chat/api.PinContextArticle`,467150444:`translation/api.Translate`,510698565:`articleai/api.QueueAssessments`,530367747:`articleai/api.SaveWeights`,556480001:`articleai/api.SaveFeedback`,564494613:`library/service.SetFavorite`,592077039:`navigation/service.Save`,599940351:`updater/service.CancelDownload`,609856251:`notification/api.AcknowledgeLocalNotice`,621958475:`notification/api.StartWeChatBinding`,640030590:`netproxy/service.Save`,663355559:`applog/api.Recent`,664051011:`reader/service.Get`,681662390:`refresh/api.Get`,686283370:`appagent/api.SaveGrant`,686777260:`chat/api.Model`,699438315:`updater/service.Apply`,700997893:`chat/api.SaveContext`,709141663:`chat/api.Groups`,716453335:`appagent/api.AnswerQuestion`,722739678:`articleai/api.SaveAssessmentRule`,726952673:`library/service.Get`,813467463:`app/bootstrapservice.Cancel`,840558405:`updater/service.GetConfig`,842035030:`library/service.SaveExportFile`,862206746:`articleai/api.Save`,867259103:`library/service.BatchSetFavorite`,874329507:`appagent/api.SaveMCPServer`,902147804:`articleai/api.DraftPolicy`,909175009:`reader/service.OpenLink`,909671086:`notification/api.ResumeWeChatBinding`,911832973:`library/service.SetRead`,931340592:`applog/api.DefaultDir`,933065944:`appagent/api.PendingPlans`,947991846:`library/service.FetchWebPage`,974845944:`notification/api.SendArticle`,1001183056:`notification/api.SaveChannel`,1004751526:`chat/api.CreateWithContext`,1018051221:`theme/api.OpenThemesDir`,1030264039:`aiconfig/api.DeleteProvider`,1061356917:`aiconfig/api.SaveModel`,1071874744:`transfer/api.ExportOPML`,1097240442:`media/api.CacheSize`,1103378143:`notification/api.SaveRule`,1104536090:`transfer/api.Discard`,1114200357:`aiconfig/api.SaveProvider`,1149328226:`refresh/api.Start`,1158139173:`chat/api.GenerateContextSummary`,1175871042:`transfer/api.PreviewOPML`,1179225737:`updater/service.Download`,1180585292:`chat/api.ActiveConversationIDs`,1193609540:`translation/api.SaveProviderConfig`,1200503791:`translation/api.Clear`,1215161111:`chat/api.List`,1232772946:`library/service.ListArchivedArticles`,1299345816:`app/bootstrapservice.GetOperation`,1303965377:`notification/api.ListTaskSessionTurns`,1310663217:`today/service.Snapshot`,1331062313:`articlesummary/service.Overview`,1346472543:`articleai/api.FeaturedAssessment`,1348707146:`reader/service.Extract`,1397630863:`chat/api.CreateInGroup`,1405195532:`chat/api.Delete`,1412016447:`feed/service.Discover`,1421854345:`chat/api.Cancel`,1431451500:`library/service.ArchiveArticles`,1445926098:`chat/api.ResolveWorkspaceLink`,1479310597:`translation/api.GetProviderConfig`,1498186477:`theme/api.ActiveCSS`,1514945300:`appagent/api.MCPServer`,1532627401:`chat/api.Send`,1536665357:`library/service.SaveWebURL`,1588041096:`library/service.DeleteArticlesPermanently`,1588075802:`library/service.UpdateHighlight`,1610506654:`translation/api.DeleteProviderConfig`,1631423698:`chat/api.SetGroupArchived`,1632614291:`library/service.PreviewArticleCleanup`,1650854645:`appagent/api.DisconnectMCP`,1670670481:`chat/api.ArchivedGroups`,1701016744:`theme/api.Get`,1707495478:`navigation/service.SetMembership`,1711953144:`feed/service.List`,1717403751:`chat/api.Messages`,1731014851:`chat/api.ListWorkspaceDir`,1731722671:`chat/api.OpenWorkspacePath`,1742397579:`feed/service.Reorder`,1745716967:`notification/api.CancelRecipientPairing`,1752349171:`transfer/api.ImportOPML`,1767286696:`theme/api.ImportZip`,1781592381:`translation/api.Languages`,1797199464:`chat/api.WorkspaceInfo`,1818819389:`library/service.Query`,1819977119:`chat/api.SetPinned`,1829003324:`notification/api.ListLocalNotices`,1830545519:`app/bootstrapservice.StartProbe`,1834298726:`articlesummary/service.Get`,1839737725:`articlesummary/service.Generate`,1845684583:`appagent/api.DecideAction`,1855849666:`notification/api.SendRecipientVerification`,1867135174:`navigation/service.Remove`,1870139469:`chat/api.SaveWorkspaceFileAs`,1877780694:`library/service.RecordReadingHeartbeat`,1911365695:`chat/api.Branch`,1927512529:`appagent/api.SaveToolPermission`,1934549122:`library/service.CleanStorageCaches`,1946494661:`appagent/api.SaveDefaultShell`,1959733327:`transfer/api.ChooseExport`,1970098953:`appagent/api.SaveSkill`,1990894110:`settings/service.Update`,2038296473:`aiconfig/api.TestConnection`,2067845005:`chat/api.SaveGroup`,2108684748:`feed/service.Get`,2116358662:`appagent/api.SaveToolPermissions`,2118887412:`translation/api.Cancel`,2123999288:`appagent/api.SkillDetails`,2125387270:`theme/api.PickCSSFile`,2138574303:`articleai/api.FeaturedStatus`,"2155886422":`library/service.RebuildSearch`,"2165589606":`notification/api.PreviewRule`,"2179801200":`notification/api.ListTaskSessions`,"2190947957":`articleai/api.SetTranslationMethod`,"2204804794":`chat/api.PickGroupFolders`,"2218215256":`notification/api.SaveTask`,"2219671421":`today/service.SetSaveHook`,"2231617172":`chat/api.Steer`,"2255223543":`notification/api.TestRecipient`,"2259656370":`media/api.ClearCache`,"2260579370":`chat/api.GroupConversations`,"2363847089":`feed/service.Update`,"2367635639":`appagent/api.RotateMCPToken`,"2370131800":`chat/api.ContextStatus`,"2394538500":`theme/api.ImportCSS`,"2441377345":`navigation/service.Reorder`,"2493303021":`netproxy/service.Get`,"2513458563":`netproxy/service.Load`,"2522817796":`chat/api.PickAttachments`,"2537982059":`chat/api.PickDefaultWorkspaceDir`,"2558557673":`settings/service.Get`,"2562085129":`notification/api.DeleteRule`,"2582421120":`articleai/api.AssessmentRules`,"2629741349":`chat/api.Rename`,"2649804259":`appagent/api.ConnectMCP`,"2685091385":`appagent/api.MCPClients`,"2692555815":`appagent/api.SaveSkillPackage`,"2694478898":`feed/service.Restore`,"2697591330":`articleai/api.ControlAssessment`,"2708159785":`desktop/notifier.Send`,"2715266292":`notification/api.PollWeChatBinding`,"2735609490":`library/service.GetReadingStats`,"2737986078":`chat/api.CreateGroup`,"2746818170":`library/service.ApplyAutoRead`,"2751688823":`chat/api.Create`,"2788861225":`aiconfig/api.FetchModels`,"2794015476":`appagent/api.ForgetMCP`,"2794249151":`chat/api.DeleteGroup`,"2827012914":`theme/api.PickZipFile`,"2834329553":`updater/service.GetStatus`,"2852703163":`articleai/api.ApplyPolicy`,"2865056481":`appagent/api.RotateGrantToken`,"2870472278":`appagent/api.UpdateGrant`,"2883087034":`articleai/api.AssessmentOverview`,"2905756011":`notification/api.ListRules`,"2907909422":`chat/api.ReadWorkspaceFile`,"2913310837":`theme/api.OpenURL`,"2940560977":`theme/api.ExportZip`,"2967826316":`aiconfig/api.Assign`,"2972561924":`theme/api.List`,"2984739842":`articleai/api.Settings`,"3016313620":`library/service.RestoreArticles`,"3052723976":`refresh/api.Cancel`,"3057982860":`settings/service.ListSystemFonts`,"3098122271":`aiconfig/api.Brands`,"3099533909":`appagent/api.ImportSkill`,"3140995925":`appagent/api.RecentAudit`,"3151911364":`notification/api.ConfirmRecipientVerification`,"3160761545":`navigation/service.PreviewDelete`,"3168913844":`articleai/api.QueueAssessment`,"3198391091":`appagent/api.MCPClientLogs`,"3215142786":`today/service.GenerateBriefing`,"3260859294":`notification/api.DeleteTask`,"3261782262":`chat/api.SetRunApprovalMode`,"3274664230":`notification/api.DeleteChannel`,"3291600195":`aiconfig/api.BrandIcon`,"3294707955":`notification/api.TestChannel`,"3296263233":`aiconfig/api.List`,"3310666406":`chat/api.WatchWorkspaceDir`,"3311263919":`applog/api.StorageStatus`,"3315213868":`chat/api.GroupDetails`,"3318049091":`translation/api.TestProvider`,"3384543168":`appagent/api.ShellSettings`,"3387116685":`updater/service.IgnoreVersion`,"3426582233":`notification/api.StartRecipientPairing`,"3466576188":`today/service.EarlierArticles`,"3495271926":`notification/api.ListTasks`,"3500121592":`feed/service.Remove`,"3500215197":`library/service.CreateHighlight`,"3521160645":`appagent/api.PendingQuestions`,"3546688112":`theme/api.Apply`,"3584623655":`aiconfig/api.DeleteModel`,"3591189039":`app/bootstrapservice.GetInfo`,"3594110732":`library/service.ExecuteArticleCleanup`,"3617098527":`appagent/api.DeleteSkill`,"3620143584":`transfer/api.ChooseImport`,"3643194636":`library/service.GetArticleStats`,"3646000150":`notification/api.ListRuns`,"3649395851":`theme/api.ResetToDefault`,"3649831188":`chat/api.DefaultWorkspaceDir`,"3670206247":`applog/api.ExportRange`,"3685363498":`library/service.GetReadingDayDetail`,"3694956254":`navigation/service.List`,"3696983530":`chat/api.ListScheduledConversations`,"3726014616":`media/api.CopyInlineImage`,"3733276133":`appagent/api.ToolPermissions`,"3735443839":`library/service.List`,"3736220962":`translation/api.ListProviderConfigs`,"3747636393":`chat/api.SetAutomaticCompaction`,"3761599245":`appagent/api.SetSkillEnabled`,"3773109019":`library/service.ScanStorage`,"3787425299":`feed/service.Add`,"3788464445":`library/service.CompactDatabase`,"3802819707":`appagent/api.ToolList`,"3827367767":`updater/service.Check`,"3847763346":`chat/api.OpenGroupFolder`,"3860188038":`notification/api.RetryDelivery`,"3860578068":`chat/api.RevealWorkspacePath`,"3895898203":`refresh/api.Current`,"3951057968":`chat/api.InspectClipboardFiles`,"3952469207":`articleai/api.TrialAssessment`,"3984289147":`notification/api.ListTaskSessionsPage`,"4014755756":`notification/api.ListChannels`,"4023748505":`theme/api.Save`,"4029147643":`appagent/api.Skills`,"4032231351":`chat/api.UnwatchWorkspaceDir`,"4056392106":`translation/api.Get`,"4056633248":`articleai/api.Evaluate`,"4058781618":`chat/api.ListContextConversations`,"4076113139":`appagent/api.PendingActions`,"4079209426":`chat/api.SaveMermaidImage`,"4084116483":`applog/api.OpenDir`,"4118302992":`notification/api.ListDeliveries`,"4124464342":`updater/service.SaveConfig`,"4144039620":`chat/api.ClearWorkspaceWatches`,"4165897866":`library/service.ListHighlights`,"4189170501":`library/service.ExportHighlightsMarkdown`,"4208952735":`notification/api.RecipientPairingStatus`,"4222612690":`desktop/notifier.Authorize`,"4263475837":`applog/api.QueryRange`,"4267904945":`library/service.ResetReadingStats`,"4272467695":`navigation/service.Memberships`,"4280134697":`appagent/api.CancelSkillImport`,"4292385059":`chat/api.SetArchived`},Zs=[{id:`default`,name:`默认`,description:`折栈原生极简界面与三端系统材质，克制通透。`,author:`折栈`,version:`2.0.0`,source:`builtin`,category:`default`,modes:[`light`,`dark`],preview:{light:{background:`#ffffff`,sidebar:`#ededef`,foreground:`#202020`,primary:`#292929`,titlebar:`#f5f5f7`,card:`#ffffff`,border:`#e5e5e7`,radius:`8px`,borderWidth:`1px`,style:`default`},dark:{background:`#202022`,sidebar:`#232327`,foreground:`#f1f1f2`,primary:`#ededf0`,titlebar:`#232327`,card:`#2a2a2d`,border:`#39393d`,radius:`8px`,borderWidth:`1px`,style:`default`}},lightCss:``,darkCss:``,readme:`# 默认主题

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
- **仪表盘交互细节**：侧栏分组带 \`//\` 注释前缀，未读状态呈 LED 指示灯，进度条采用分段格栅样式，深色模式配柔和磷光边框。`,revision:`demo-terminal`}];function Y(){return!0}function Qs(){let e=Y();if(typeof window>`u`)return{enabled:e,embeddedPreview:!1,embedMode:`full`,widget:``,scene:`today`,todayStyle:`bento`,settingsTab:`appearance`,themeId:`default`,mode:`light`,articleId:`demo-art-1`,categoryId:`cat-arch`};let t=new URLSearchParams(window.location.search),n=new Set([`today`,`articles`,`reader`,`category`,`chat`,`settings`,`notes`]),r=t.get(`widget`)||``,i=n.has(r)?r:``,a=t.get(`scene`)||i||`today`,o=n.has(a)?a:`today`,s=t.get(`todayStyle`)||`bento`,c=new Set([`bento`,`editorial`,`digest`,`focus`]).has(s)?s:`bento`,l=(t.get(`mode`)||t.get(`previewMode`)||`light`)===`dark`?`dark`:`light`;return{enabled:e,embeddedPreview:t.get(`embeddedPreview`)===`1`,embedMode:t.get(`embed`)===`panel`?`panel`:`full`,widget:i,scene:o,todayStyle:c,settingsTab:t.get(`settingsTab`)||`appearance`,themeId:t.get(`theme`)||t.get(`previewTheme`)||`default`,mode:l,articleId:t.get(`article`)||`demo-art-1`,categoryId:t.get(`category`)||`cat-arch`}}var $s=Date.now(),ec=Math.floor($s/1e3),tc=new Date($s).toISOString(),nc=tc.slice(0,10);function rc(){let e=Qs(),t=e.scene===`category`?`category`:e.scene===`notes`?`notes`:e.scene===`articles`||e.scene===`reader`?`all`:`today`;return{developer_mode:!1,quit_on_window_close:!1,refresh_interval_minutes:30,notification_mode:`local`,refresh_notifications_enabled:!0,refresh_toast_auto_dismiss:!0,article_share_count:5,article_share_summary_limit:240,web_image_fallback:!0,remote_images:`allow`,media_cache_enabled:!0,theme:e.mode,light_theme_id:e.themeId||`default`,dark_theme_id:e.themeId||`default`,article_view_mode:`masonry`,list_density:`comfortable`,list_thumbnail:`right`,masonry_image_mode:`cropped`,animation:`full`,follow_system_reduce_motion:!0,sidebar_collapsed:!1,settings_sidebar_collapsed:!1,settings_sidebar_width:220,sidebar_width:236,list_width:370,reader_layout:e.scene===`reader`?`fill`:`drawer`,reader_pinned:!1,reader_open:e.scene===`reader`,selected_scope_id:e.scene===`category`?e.categoryId:``,selected_scope:t,selected_article_id:e.scene===`reader`?e.articleId:``,scroll_anchors:{},reader_toolbar_pinned:[`favorite`,`translate`,`summary`,`chat`,`share`],settings_open_mode:`fullscreen`,reader_open_mode:`summary`,reader_auto_read:!0,reader_font_family:`theme`,reader_font_size:16,reader_line_height:1.75,reader_width:720,reader_image_wheel:`zoom`,reader_image_backdrop_close:!0,reader_code_theme:`follow-app`,chat_code_theme:`follow-app`,chat_file_preview_code_theme:`follow-app`,chat_toolbar_pinned:[`files`],chat_show_model_provider:!1,chat_generative_ui_enabled:!0,chat_default_workspace_dir:`~/Documents/Fealdhord`,chat_files_panel_width:320,chat_model_id:`demo-gpt-5`,chat_approval_mode:`ask`,chat_approval_presentation:`inline`,chat_busy_send_mode:`queue`,chat_max_retries:2,chat_max_model_rounds:200,chat_max_tool_calls:300,reader_outline:`ticks`,reader_translation_display:`bilingual`,list_show_translated:!0,selection_toolbar_enabled:!0,inline_chat_mode:`floating`,inline_chat_floating_width:440,inline_chat_floating_height:620,inline_chat_docked_width:420,log_retention_days:14,log_dir:`~/Library/Application Support/Fealdhord/logs`,auto_read_enabled:!1,auto_read_days:14,auto_read_basis:`fetched_at`,auto_read_skip_favorites:!0,custom_highlight_colors:[`#fef08a`,`#bbf7d0`,`#bfdbfe`],highlight_hover_note_enabled:!0,article_copy_format:`markdown`,chat_copy_format:`markdown`,clipboard_watch_enabled:!1,window_translucent_material:!0,default_theme_radius:`default`,default_theme_accent:`default`,default_theme_surface:`default`,default_theme_nav_style:`default`,default_theme_density:`default`,default_startup_scope:`today`,today_style:e.todayStyle,today_hidden_modules:[],today_briefing_refresh_hours:2,today_excluded_categories:[],today_excluded_feeds:[]}}var ic=[{id:`cat-arch`,name:`工程与架构`,color:`#2563eb`,icon:`cpu`,unread_count:6,feed_count:2},{id:`cat-design`,name:`设计与排版`,color:`#a94434`,icon:`palette`,unread_count:4,feed_count:2},{id:`cat-ai`,name:`AI 与端侧智能`,color:`#7c3aed`,icon:`sparkles`,unread_count:5,feed_count:2}],ac=[{id:`feed-go-weekly`,title:`Go Architecture Notes`,url:`https://go-arch.example/rss.xml`,site_url:`https://go-arch.example`,description:`深入探讨 Go 并发、SQLite 存储与跨平台桌面工程实践。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-arch`]},{id:`feed-local-first`,title:`Local-First Software`,url:`https://localfirst.example/feed.xml`,site_url:`https://localfirst.example`,description:`本地优先架构、离线检索与同步引擎前沿文章。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-arch`]},{id:`feed-type`,title:`Typography & Grid`,url:`https://typegrid.example/rss`,site_url:`https://typegrid.example`,description:`现代数字刊物、字体排版与多主题设计令牌研究。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-design`]},{id:`feed-paper`,title:`东方造物与纸墨`,url:`https://paper-ink.example/atom.xml`,site_url:`https://paper-ink.example`,description:`克制的界面美学、留白比例与阅读体验随笔。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-design`]},{id:`feed-ai-eng`,title:`Agentic Systems Review`,url:`https://agentic.example/feed`,site_url:`https://agentic.example`,description:`工具审批、MCP 协议与离线生成式 UI 工程实践。`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[`cat-ai`]},{id:`feed-read-later`,title:`稍后读`,url:`fealdhord://read-later`,site_url:``,description:`手动保存的待读网页链接。`,system_kind:`read_later`,revision:1,archived:!1,last_error:``,auto_read_skip_favorites:!0,category_ids:[]}];function oc(e,t,n,r,i){let a=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${e}"/><stop offset="100%" stop-color="${t}"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><circle cx="650" cy="95" r="170" fill="${n}" fill-opacity="0.16"/><circle cx="150" cy="390" r="140" fill="${n}" fill-opacity="0.12"/><rect x="52" y="52" width="128" height="32" rx="16" fill="${n}" fill-opacity="0.22"/><text x="116" y="73" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="600" fill="${n}">${r}</text><text x="52" y="340" font-family="system-ui,-apple-system,sans-serif" font-size="30" font-weight="700" fill="#111827" fill-opacity="0.88">${i}</text><rect x="52" y="368" width="96" height="5" rx="2.5" fill="${n}"/></svg>`;return`data:image/svg+xml;charset=utf-8,${encodeURIComponent(a)}`}function sc(){return[{id:`demo-art-1`,feed_id:`feed-local-first`,feed_title:`Local-First Software`,category_id:`cat-arch`,category_name:`工程与架构`,category_color:`#2563eb`,title:`Local-First Reading Engines: SQLite FTS5, WAL Mode, and Zero-Latency Search`,translated_title:`本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索`,url:`https://localfirst.example/articles/sqlite-fts5`,author:`Lin Chen`,summary:`在离线桌面客户端中结合 SQLite WAL 模式、FTS5 分词与增量索引，实现十万篇文章毫秒级检索与零阻塞刷新。`,translated_summary:`在离线桌面客户端中结合 SQLite WAL 模式、FTS5 分词与增量索引，实现十万篇文章毫秒级检索与零阻塞刷新。`,sort_at_sec:ec-1800,is_read:!1,is_favorite:!0,read_minutes:6,score:9.5,score_reason:`信息增量高：给出可直接落地的 FTS5 触发器、读写并发策略与实测延迟数据。`,cover:{url:oc(`#eff6ff`,`#dbeafe`,`#2563eb`,`LOCAL-FIRST`,`SQLite WAL + FTS5`),width:800,height:450,alt:`SQLite WAL 与 FTS5 架构封面`},html:`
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
      `},{id:`demo-art-2`,feed_id:`feed-type`,feed_title:`Typography & Grid`,category_id:`cat-design`,category_name:`设计与排版`,category_color:`#a94434`,title:`Multi-Theme Design Tokens: Balancing Contrast Across 18 Aesthetic Systems`,translated_title:`多主题设计令牌：如何在 18 套美学流派间保持对比度与可读性`,url:`https://typegrid.example/articles/design-tokens`,author:`Sora Takahashi`,summary:`从素笺宣纸、电子墨水到新粗野主义，拆解顶栏、侧栏、圆角、阴影与代码高亮联动的一体化主题包架构。`,translated_summary:`从素笺宣纸、电子墨水到新粗野主义，拆解顶栏、侧栏、圆角、阴影与代码高亮联动的一体化主题包架构。`,sort_at_sec:ec-5400,is_read:!1,is_favorite:!1,read_minutes:5,score:9.2,score_reason:`系统梳理了多风格主题中语义令牌、表面层次与对比度自动校验的工程规范。`,cover:{url:oc(`#fff7ed`,`#ffedd5`,`#a94434`,`DESIGN TOKENS`,`18 套美学流派主题`),width:800,height:450,alt:`多主题设计令牌封面`},html:`
        <p>真正有辨识度的主题体系，远不止替换几个强调色，而是通过<strong>表面层次、圆角、描边宽度、阴影质感与排版字体</strong>共同塑造出完整的空间氛围。</p>
        <h2>隔离预览与离线资产安全</h2>
        <p>主题包内的字体与纸张纹理通过本地离线路由托管，禁止外部网络请求，确保换肤过程毫秒级响应且零隐私泄露。</p>
      `,text:`真正有辨识度的主题体系通过表面层次、圆角、描边、阴影与字体共同塑造阅读空间氛围。`,translated_html:``},{id:`demo-art-3`,feed_id:`feed-ai-eng`,feed_title:`Agentic Systems Review`,category_id:`cat-ai`,category_name:`AI 与端侧智能`,category_color:`#7c3aed`,title:`Offline Generative UI & Tool Approval Boundaries in Personal Knowledge Tools`,translated_title:`个人知识工具中的离线生成式 UI 与工具权限审批边界`,url:`https://agentic.example/articles/generative-ui`,author:`Maya Patel`,summary:`探讨如何在桌面端结合 OpenUI 离线组件库、五维精选评估与按工具审批机制，让 AI 助手既强大又可控。`,translated_summary:`探讨如何在桌面端结合 OpenUI 离线组件库、五维精选评估与按工具审批机制，让 AI 助手既强大又可控。`,sort_at_sec:ec-9200,is_read:!1,is_favorite:!0,read_minutes:7,score:9.3,score_reason:`清晰划分只读检索、审批写入与本地沙箱动作边界，具备很强工程参考价值。`,cover:{url:oc(`#f5f3ff`,`#ede9fe`,`#7c3aed`,`GENERATIVE UI`,`离线 OpenUI 与审批边界`),width:800,height:450,alt:`离线生成式 UI 封面`},html:`
        <p>相比纯文本堆砌，离线生成式 UI 允许模型在本地安全渲染图表、对比矩阵、文章评分拆解与交互表单，让阅读总结一目了然。</p>
        <h2>审批边界与工作区文件</h2>
        <p>所有修改本地文件或执行命令的工具调用默认受审批卡片保护，产物则直接聚合在回复底部的「已编辑文件」与右侧工作区文件面板中。</p>
      `,text:`离线生成式 UI 允许模型在本地安全渲染图表、对比矩阵、文章评分拆解与交互表单。`,translated_html:``},{id:`demo-art-4`,feed_id:`feed-go-weekly`,feed_title:`Go Architecture Notes`,category_id:`cat-arch`,category_name:`工程与架构`,category_color:`#2563eb`,title:`Wails v3 桌面工程实践：原生窗口材质、跨平台打包与三渠道更新`,translated_title:`Wails v3 桌面工程实践：原生窗口材质、跨平台打包与三渠道更新`,url:`https://go-arch.example/articles/wails-v3-release`,author:`周明`,summary:`结合 GitHub Releases 与 Vercel 静态清单实现无 IP 限流的三渠道检查更新与 SHA-256 完整性校验。`,translated_summary:`结合 GitHub Releases 与 Vercel 静态清单实现无 IP 限流的三渠道检查更新与 SHA-256 完整性校验。`,sort_at_sec:ec-14400,is_read:!1,is_favorite:!1,read_minutes:8,score:8.9,score_reason:`覆盖 macOS/Windows/Linux 多格式分发与无证书原地替换策略，实操性强。`,cover:{url:oc(`#ecfeff`,`#cffafe`,`#0284c7`,`WAILS V3`,`跨平台桌面打包与更新`),width:800,height:450,alt:`Wails v3 桌面工程实践封面`},html:`
        <p>通过将轻量更新清单 JSON 托管在边缘 CDN，并将大体积安装包保留在 GitHub Releases，可以以极低成本支撑全球桌面客户端的稳定更新。</p>
      `,text:`结合 GitHub Releases 与 Vercel 静态清单实现三渠道检查更新与 SHA-256 校验。`,translated_html:``},{id:`demo-art-5`,feed_id:`feed-paper`,feed_title:`东方造物与纸墨`,category_id:`cat-design`,category_name:`设计与排版`,category_color:`#a94434`,title:`低频宝藏源上新：从宣纸花笺到屏幕留白的阅读节奏`,translated_title:`低频宝藏源上新：从宣纸花笺到屏幕留白的阅读节奏`,url:`https://paper-ink.example/articles/rhythm`,author:`沈砚`,summary:`42 天未更新的独立随笔站回归，讨论行高、字距与自然光下的低疲劳屏幕阅读。`,translated_summary:`42 天未更新的独立随笔站回归，讨论行高、字距与自然光下的低疲劳屏幕阅读。`,sort_at_sec:ec-21600,is_read:!0,is_favorite:!1,read_minutes:4,score:8.8,score_reason:`难得的低频高质量原创随笔，视角独特。`,cover:{url:oc(`#fafaf9`,`#f5f5f4`,`#78716c`,`RARE GEM`,`宣纸花笺与屏幕留白`),width:800,height:450,alt:`东方造物与纸墨封面`},html:`<p>克制的留白不是浪费空间，而是给读者留出思考和呼吸的停顿。</p>`,text:`克制的留白不是浪费空间，而是给读者留出思考和呼吸的停顿。`,translated_html:``},{id:`demo-art-6`,feed_id:`feed-read-later`,feed_title:`稍后读`,category_id:``,category_name:``,category_color:``,title:`Understanding Content-Security-Policy and Offline Sandboxes in Desktop WebViews`,translated_title:`理解桌面 WebView 中的内容安全策略与离线沙箱`,url:`https://security.example/webview-csp`,author:`Alex Wu`,summary:`收藏自剪贴板的深度技术文章，系统讲解桌面端 WebView 的脚本隔离与安全边界。`,translated_summary:`收藏自剪贴板的深度技术文章，系统讲解桌面端 WebView 的脚本隔离与安全边界。`,sort_at_sec:ec-32e3,is_read:!1,is_favorite:!1,read_minutes:9,score:8.6,score_reason:`安全实践全面，适合作为稍后读深度精读。`,cover:{url:oc(`#ecfdf5`,`#d1fae5`,`#059669`,`SECURITY`,`WebView CSP 与离线沙箱`),width:800,height:450,alt:`桌面 WebView 安全策略封面`},html:`<p>在桌面 WebView 应用中，严格限制外部脚本与资源加载能显著降低 XSS 与数据泄露风险。</p>`,text:`在桌面 WebView 应用中，严格限制外部脚本与资源加载能显著降低安全风险。`,translated_html:``}]}var cc=[{id:`hl-1`,article_id:`demo-art-1`,article_title:`本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索`,feed_title:`Local-First Software`,quote:`启用 PRAGMA journal_mode=WAL 后，读事务与单写事务完全并发`,note:`折栈的数据库底座正是基于此实现零阻塞阅读与刷新。`,color:`#fef08a`,side:`original`,prefix:``,suffix:``,start_offset:0,end_offset:36,created_at:tc,updated_at:tc,updated_at_sec:ec-1200}],lc=[{id:`conv-demo-1`,title:`本周高分技术文章五维精选总结`,pinned:!0,createdAt:$s-36e5,updatedAt:$s-6e5},{id:`conv-demo-2`,title:`帮我设计一套低对比度护眼阅读主题`,pinned:!1,createdAt:$s-864e5,updatedAt:$s-432e5}],uc={"conv-demo-1":[{id:`msg-1`,role:`user`,text:`帮我生成今天的订阅深度简报，并用离线生成式 UI 展示五维评分、图表、对比矩阵、时间线和偏好定制表单。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:$s-12e5},{id:`msg-2`,role:`assistant`,text:`已为你检索今日订阅库中的 6 篇内容，并调用离线 **OpenUI** 引擎编排了完整的可交互知识工作台（支持在下方 5 个标签页中切换体验全部内置生成式 UI 组件）：

\`\`\`openui
root = Stack([briefing, kpiRow, editorCallout, showcaseTabs], "vertical", "md")

briefing = BriefingCard(
  "今日订阅深度简报 · 折栈 AI 编辑部",
  "${nc}",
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
artCard1 = ArticleCard("本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索", "demo-art-1", "Local-First Software", "${nc}", "结合 WAL 模式、FTS5 分词与增量索引实现十万篇文章毫秒级检索。", 9.5, "https://localfirst.example/articles/sqlite-fts5", true, true, ["SQLite", "架构", "精选"])
artCard2 = ArticleCard("多主题设计令牌：如何在 18 套美学流派间保持对比度与可读性", "demo-art-2", "Typography & Grid", "${nc}", "拆解顶栏、侧栏、圆角、阴影与代码高亮联动的一体化主题包架构。", 9.2, "https://typegrid.example/articles/design-tokens", false, true, ["设计系统", "主题"])
artCard3 = ArticleCard("个人知识工具中的离线生成式 UI 与工具权限审批边界", "demo-art-3", "Agentic Systems Review", "${nc}", "结合 OpenUI 离线组件库、五维精选评估与按工具审批机制。", 9.3, "https://agentic.example/articles/generative-ui", true, true, ["AI", "OpenUI"])

digestAndCluster = Grid([dailyDigest, topicCluster], 2, "md")
dailyDigest = DailyDigestCard(
  "${nc}",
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
  "${nc}"
)
workspaceFile = WorkspaceFileCard("briefings/${nc}-digest.md", "今日订阅简报.md", "AI 自动归档的 Markdown 简报草稿", "Markdown")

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

你可以点击任意标签页体验完整交互，或直接在下方输入框继续追问。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:$s-115e4,details:{durationMs:2480,rounds:2,reasoningEffort:`medium`,thinking:`1. 调用 library.query 检索今日 6 篇文章并筛选 Top 3 高分精选。
2. 调用 article_ai.get_featured_assessment 读取五维评分与历史阅读趋势。
3. 组装离线 OpenUI 卡片、8 类 Recharts 图表、对比矩阵、流程结构与交互表单。`},tools:[{id:`t1`,name:`article.list`,status:`succeeded`,summary:`读取今日文章列表（命中 6 篇）`},{id:`t2`,name:`article_ai.get_featured_assessment`,status:`succeeded`,summary:`读取五维精选评分（3 篇）`}]}],"conv-demo-2":[{id:`msg-3`,role:`user`,text:`我想微调一套适合夜间长文阅读的温润暖纸主题。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:$s-432e5},{id:`msg-4`,role:`assistant`,text:`推荐先从内置的 **「素笺（深色）」** 或 **「纸境（深色）」** 起步，也可以在「设置 → 外观与主题」中点击任意主题的预览按钮实时对比所有页面效果。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:$s-4315e4}]},dc=nc,fc=new Map;function pc(e,t){let n=fc.get(e);if(n)for(let r of n)try{r({name:e,data:t})}catch{}}function mc(e,t){let n=fc.get(e);return n||(n=new Set,fc.set(e,n)),n.add(t),()=>{n?.delete(t)}}var X=rc(),hc=1,Z=sc(),gc=[...cc],_c=[...lc],vc=structuredClone(uc),Q=null,yc={mode:`system`,scheme:`http`,host:``,port:``,username:``,password_set:!1},bc={channel:`alpha`,auto_check:!0,custom_base_url:``,ignored_version:``,last_checked_at:new Date().toISOString()};function xc(e){Q=e,e&&(X={...X,theme:e.mode,light_theme_id:e.mode===`light`?e.themeId:X.light_theme_id,dark_theme_id:e.mode===`dark`?e.themeId:X.dark_theme_id},hc++,pc(`fealdhord:theme-applied`,{lightThemeId:X.light_theme_id,darkThemeId:X.dark_theme_id,appearance:e.mode}))}function $(e){return{ok:!0,data:e,error:null,request_id:`demo_${Date.now()}`}}function Sc(e){return{revision:1,feed_id:e.feed_id,url:e.url,title_matches:null,id:e.id,title:e.title,translated_title:e.translated_title,feed_title:e.feed_title,summary:e.summary,translated_summary:e.translated_summary,featured:{article_id:e.id,score:e.score,importance:.94,relevance:.92,depth:.95,actionability:.9,information_gain:.96,verdict:`featured`,reason:e.score_reason,summary:e.summary,model_name:`GPT-5`,evaluated_at:new Date(e.sort_at_sec*1e3).toISOString()},sort_at:new Date(e.sort_at_sec*1e3).toISOString(),is_read:e.is_read,is_favorite:e.is_favorite,cover:e.cover}}function Cc(e){return{id:e.id,feed_id:e.feed_id,feed_title:e.feed_title,title:e.title,url:e.url,author:e.author,summary:e.summary,category_id:e.category_id,category_name:e.category_name,category_color:e.category_color,sort_at:e.sort_at_sec,published_at:e.sort_at_sec,is_read:e.is_read,is_favorite:e.is_favorite,read_minutes:e.read_minutes,length_bucket:e.read_minutes<=4?`quick`:e.read_minutes<=7?`medium`:`deep`,score:e.score,score_reason:e.score_reason,pick_reason:e.score_reason,translated_title:e.translated_title,translated_summary:e.translated_summary,translation_status:`completed`}}function wc(e){return Zs.find(t=>t.id===e)??Zs[0]}function Tc(e){return{manifest:{id:e.id,name:e.name,description:e.description,author:e.author,version:e.version,modes:e.modes,source:e.source,category:e.category,preview:e.preview,codeTheme:e.codeTheme},builtin:!0,source:`builtin`,hasLight:!0,hasDark:!0,hasReadme:!!e.readme,revision:e.revision}}function Ec(){let e=Z.map(Cc),t=Z.filter(e=>!e.is_read).length,n=Z.length-t,r=Array.from({length:7},(e,t)=>{let n=new Date(Date.now()-(6-t)*864e5);return{date_key:n.toISOString().slice(0,10),label:[`一`,`二`,`三`,`四`,`五`,`六`,`日`][n.getDay()===0?6:n.getDay()-1],reading_seconds:900+t*240,articles_read:3+t%4,active:!0}});return{date_key:dc,display_date:dc,weekday:`星期三`,is_today:!0,window_mode:`today`,ai_available:!0,stats:{total_articles:Z.length,unread_articles:t,read_articles:n,reading_seconds:2280,session_reads:4,streak_days:7,week_days:r},picks:e.slice(0,4),rare_gems:[{article:Cc(Z[4]),posts_last_30d:1,frequency_note:`42 天未更新的宝藏源今日上新`}],topics:[{id:`topic-local-first`,title:`本地优先架构与桌面性能`,kind:`keyword`,articles:[Cc(Z[0]),Cc(Z[3])]},{id:`topic-design`,title:`多主题设计系统与排版美学`,kind:`category`,articles:[Cc(Z[1]),Cc(Z[4])]}],read_later:[Cc(Z[5])],read_later_total:1,on_this_day:[],today_notes:gc.map(e=>({id:e.id,article_id:e.article_id,article_title:e.article_title,feed_title:e.feed_title,quote:e.quote,note:e.note,color:e.color,updated_at:e.updated_at_sec})),feed_pulse:{active_feeds:ac.slice(0,4).map((e,t)=>({feed_id:e.id,feed_title:e.title,article_count:2-t%2})),failed_feeds:[]},articles:e,active_dates:r.map(e=>({date_key:e.date_key,count:e.articles_read})),briefing:{date_key:dc,fingerprint:`demo-fp-1`,model_name:`GPT-5`,generated_at:Math.floor(Date.now()/1e3)-600,stale:!1,sources:Z.slice(0,3).map(e=>({id:e.id,title:e.translated_title||e.title,feed:e.feed_title,date:dc})),report:{summary:{text:`今日订阅重点集中在「本地优先 SQLite 检索优化」「18 套多流派主题令牌体系」以及「桌面端离线生成式 UI 审批边界」，同时低频宝藏源《东方造物与纸墨》时隔 42 天恢复更新。`,refs:[1,2,3]},highlights:[{text:`SQLite WAL + FTS5 组合可实现十万级文章库 2ms 级检索与零阻塞后台刷新。`,refs:[1]},{text:`多主题系统通过完整设计令牌与离线资产托管保证浅/深色高对比度与零外部泄漏。`,refs:[2]},{text:`离线 OpenUI 卡片配合按工具审批边界，兼顾 AI 洞察表达力与本机操作可控性。`,refs:[3]}],topics:[{text:`本地优先架构演进与跨平台桌面分发实践`,refs:[1]},{text:`设计令牌、排版节奏与低疲劳长文阅读体验`,refs:[2]}],questions:[{text:`对比不同翻译引擎在代码与行内链接保留上的表现？`,refs:[1]}]}},fingerprint:`demo-fp-1`}}async function Dc(e,...t){switch(Xs[e]||``){case`app/bootstrapservice.GetInfo`:return $({name:`折栈`,version:`0.1.0-alpha.57`,wails_version:`3.0.0`,platform:`darwin`,architecture:`arm64`,install_kind:`app_bundle`});case`settings/service.Get`:return $({preferences:{...X},revision:hc});case`settings/service.Update`:{let e=t[0];return e?.preferences&&(X={...X,...e.preferences},hc++),$({preferences:{...X},revision:hc})}case`settings/service.ListSystemFonts`:return[{family:`PingFang SC`,displayName:`苹方-简`},{family:`Noto Serif SC`,displayName:`思源宋体`},{family:`LXGW WenKai`,displayName:`霞鹜文楷`},{family:`JetBrains Mono`,displayName:`JetBrains Mono`}];case`theme/api.List`:return Zs.map(Tc);case`theme/api.Get`:{let e=String(t[0]||`default`),n=wc(e);return{summary:Tc(n),lightCss:Q?.themeId===e&&Q.mode===`light`?Q.css:n.lightCss,darkCss:Q?.themeId===e&&Q.mode===`dark`?Q.css:n.darkCss,readmeMarkdown:n.readme}}case`theme/api.ActiveCSS`:{let e=wc(X.light_theme_id||`default`),t=wc(X.dark_theme_id||`default`);return{lightThemeId:e.id,darkThemeId:t.id,lightCss:Q?.mode===`light`?Q.css:e.lightCss,darkCss:Q?.mode===`dark`?Q.css:t.darkCss,lightCodeTheme:e.codeTheme?.light||``,darkCodeTheme:t.codeTheme?.dark||``,lightRevision:Q?.mode===`light`?`override-${Date.now()}`:e.revision,darkRevision:Q?.mode===`dark`?`override-${Date.now()}`:t.revision}}case`theme/api.Apply`:{let e=String(t[0]||`default`),n=String(t[1]||`default`);return X={...X,light_theme_id:e,dark_theme_id:n},hc++,pc(`fealdhord:theme-applied`,{lightThemeId:e,darkThemeId:n}),null}case`theme/api.ResetToDefault`:return X={...X,light_theme_id:`default`,dark_theme_id:`default`},hc++,pc(`fealdhord:theme-applied`,{lightThemeId:`default`,darkThemeId:`default`}),null;case`theme/api.Dir`:return`~/Library/Application Support/Fealdhord/themes`;case`navigation/service.List`:return $({totals:{total:Z.length,unread:Z.filter(e=>!e.is_read).length,favorites:Z.filter(e=>e.is_favorite).length},categories:ic.map((e,t)=>({id:e.id,parent_id:``,name:e.name,icon:e.icon,color:e.color,description:``,sort_position:t,revision:1,total:Z.filter(t=>t.category_id===e.id).length,unread:Z.filter(t=>t.category_id===e.id&&!t.is_read).length})),feeds:ac.map(e=>({id:e.id,title:e.title,total:Z.filter(t=>t.feed_id===e.id).length,unread:Z.filter(t=>t.feed_id===e.id&&!t.is_read).length}))});case`feed/service.List`:return $({items:ac,categories:ic});case`feed/service.Get`:{let e=t[0]?.id;return $(ac.find(t=>t.id===e)??ac[0])}case`library/service.List`:case`library/service.Query`:{let e=t[0]||{},n=[...Z];if(e.scope===`category`&&e.scope_id?n=n.filter(t=>t.category_id===e.scope_id):e.scope===`feed`&&e.scope_id?n=n.filter(t=>t.feed_id===e.scope_id):e.scope===`favorites`?n=n.filter(e=>e.is_favorite):e.scope===`featured`?n=n.filter(e=>e.score>=8.5):e.scope===`read_later`&&(n=n.filter(e=>e.feed_id===`feed-read-later`)),e.filter===`unread`&&(n=n.filter(e=>!e.is_read)),e.search){let t=e.search.toLowerCase();n=n.filter(e=>e.title.toLowerCase().includes(t)||e.translated_title.toLowerCase().includes(t)||e.summary.toLowerCase().includes(t))}return $({items:n.map(Sc),total:n.length,has_more:!1,next_cursor:``})}case`library/service.Get`:case`library/service.GetArticleMetadata`:{let e=t[0],n=e?.id||e?.article_id||`demo-art-1`;return $(Sc(Z.find(e=>e.id===n)??Z[0]))}case`library/service.SetRead`:{let e=t[0],n=Z.find(t=>t.id===e?.article_id);return n&&(n.is_read=!!e?.value),$(n?Sc(n):null)}case`library/service.SetFavorite`:{let e=t[0],n=Z.find(t=>t.id===e?.article_id);return n&&(n.is_favorite=!!e?.value),$(n?Sc(n):null)}case`library/service.ListHighlights`:{let e=t[0],n=e?.article_id?gc.filter(t=>t.article_id===e.article_id):gc;return $({items:n,total:n.length})}case`library/service.CreateHighlight`:{let e=t[0]||{},n={id:`hl-${Date.now()}`,article_id:String(e.article_id||`demo-art-1`),article_title:Z[0].translated_title,feed_title:Z[0].feed_title,quote:String(e.quote||``),note:String(e.note||``),color:String(e.color||`#fef08a`),side:String(e.side||`original`),prefix:``,suffix:``,start_offset:Number(e.start_offset||0),end_offset:Number(e.end_offset||0),created_at:new Date().toISOString(),updated_at:new Date().toISOString(),updated_at_sec:Math.floor(Date.now()/1e3)};return gc.unshift(n),$(n)}case`library/service.ListArchivedArticles`:return $({items:[],total:0});case`library/service.GetReadingStats`:{let e=new Date,t=Array.from({length:60},(t,n)=>{let r=new Date(e.getTime()-(59-n)*864e5).toISOString().slice(0,10),i=(n*7+3)%5;return{day_key:r,reading_seconds:i===0?420:i*680,articles_read:i+1,articles_added:i+2,ai_calls:i+1}});return $({range:`30d`,heatmap_year:0,heatmap_start:t[0].day_key,heatmap_end:t[t.length-1].day_key,available_years:[e.getFullYear()],overview:{total_reading_seconds:18420,daily_average_seconds:2631,articles_read:42,total_sessions:56,reread_count:9,reread_articles:6,current_streak_days:7,longest_streak_days:14,active_days:26},heatmap:t,categories:[{category_id:`cat-arch`,name:`工程与架构`,color:`#2563eb`,reading_seconds:8640,articles_read:18,sessions:24},{category_id:`cat-ai`,name:`AI 与端侧智能`,color:`#7c3aed`,reading_seconds:5820,articles_read:14,sessions:19},{category_id:`cat-design`,name:`设计与排版`,color:`#a94434`,reading_seconds:3960,articles_read:10,sessions:13}],feeds:[{feed_id:`feed-local-first`,title:`Local-First Software`,reading_seconds:5120,articles_read:11,sessions:15},{feed_id:`feed-ai-eng`,title:`Agentic Systems Review`,reading_seconds:4680,articles_read:9,sessions:12},{feed_id:`feed-type`,title:`Typography & Grid`,reading_seconds:3420,articles_read:8,sessions:11}],reread_articles:[{article_id:`demo-art-1`,title:`本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索`,feed_title:`Local-First Software`,read_sessions:4,reread_count:3,reading_seconds:1480,last_read_at:Math.floor(Date.now()/1e3)-3600}],hourly_distribution:[120,60,0,0,0,0,180,540,1320,1860,1540,960,720,1140,1480,1260,980,840,660,920,1420,1680,1120,480],ai:{total_calls:128,input_tokens:94200,output_tokens:34200,chat_turns:46,tool_calls:38,translation_count:24,summary_count:32,evaluation_count:26,by_feature:[{feature:`chat`,label:`AI 对话助手`,calls:46,input_tokens:42e3,output_tokens:16800},{feature:`summary`,label:`文章与分类摘要`,calls:32,input_tokens:22400,output_tokens:7600},{feature:`evaluation`,label:`五维精选评估`,calls:26,input_tokens:15800,output_tokens:4200},{feature:`translation`,label:`双语流式翻译`,calls:24,input_tokens:14e3,output_tokens:5600}],by_model:[{model_id:`demo-gpt-5`,model_name:`GPT-5`,provider_name:`OpenAI`,calls:84,input_tokens:68200,output_tokens:24600},{model_id:`demo-claude-sonnet`,model_name:`Claude Sonnet 4`,provider_name:`Anthropic`,calls:44,input_tokens:26e3,output_tokens:9600}]}})}case`library/service.GetReadingDayDetail`:return $({day_key:t[0]?.day_key||dc,reading_seconds:2280,articles_read:4,articles_added:6,ai_calls:8,articles:[{article_id:`demo-art-1`,title:`本地优先阅读引擎：SQLite FTS5、WAL 模式与毫秒级全文检索`,feed_title:`Local-First Software`,reading_seconds:860,sessions:2}]});case`library/service.ScanStorage`:return $({database_bytes:18874368,media_cache_bytes:44040192,reader_cache_bytes:6291456,translation_cache_bytes:4194304,summary_cache_bytes:2097152,total_articles:Z.length});case`reader/service.Get`:case`reader/service.Extract`:{let e=t[0],n=Z.find(t=>t.id===e?.article_id)??Z[0];return $({article_id:n.id,html:n.html,text:n.text,mode:e?.mode||`original`,has_cached:!0,has_full_feed_body:!0,has_original:!0,source_version:`v1`,resource_urls:{}})}case`today/service.Snapshot`:return Ec();case`today/service.GenerateBriefing`:return Ec().briefing;case`today/service.EarlierArticles`:return{items:[],has_more:!1,next_before_sort_at:0};case`articlesummary/service.Get`:case`articlesummary/service.Generate`:return $({article_id:t[0]?.article_id||`demo-art-1`,summary:`本文探讨了本地优先桌面应用如何借助 SQLite WAL + FTS5 实现毫秒级检索，并通过 W3C 双锚点保障双语高亮批注的稳定性。`,model_name:`GPT-5`,status:`completed`});case`articlesummary/service.Overview`:{let e=(t[0]||{}).category||`cat-arch`,n=e.startsWith(`feed:`)?Z.filter(t=>t.feed_id===e.slice(5)):Z.filter(t=>t.category_id===e),r=n.length>0?n:Z.slice(0,4),i=r.map((e,t)=>({id:e.id,title:e.translated_title||e.title,feed:e.feed_title,date:new Date(e.sort_at_sec*1e3-t*864e5).toISOString().slice(0,10)})),a={};for(let e of r)a[e.id]={excerpt:e.translated_summary||e.summary,read:e.is_read,favorite:e.is_favorite,score:e.score,reason:e.score_reason};let o=i.map((e,t)=>t+1),s=[1],c=i.length>1?[2]:[1],l=e===`cat-design`||e===`feed:feed-type`||e===`feed:feed-paper`,u=e===`cat-ai`||e===`feed:feed-ai-eng`,d=l?`本期「设计与排版」聚焦多风格设计令牌的对比度一致性与自然光留白阅读体验，两篇高分长文共同勾勒出桌面端阅读美学的核心方法论。`:u?`本期「AI 与端侧智能」围绕离线生成式 UI、五维精选评估与按工具粒度权限审批展开，展示个人知识助手如何在高交互力与本地安全之间取得平衡。`:`本期「工程与架构」重点剖析 SQLite WAL + FTS5 本地优先检索引擎与 Wails v3 跨平台打包分发架构，提供从毫秒级查询到三渠道自动更新的完整工程实践。`;return{reading:a,notes:gc.filter(e=>r.some(t=>t.id===e.article_id)).map(e=>({id:e.id,article:e.article_id,title:e.article_title,quote:e.quote,note:e.note,color:e.color})),sources:i,more:!1,fingerprint:`demo-overview-${e}-v1`,report:{summary:{text:d,refs:o},topics:l?[{text:`18 套美学流派设计令牌与对比度校验`,refs:s},{text:`宣纸花笺与屏幕低疲劳留白节奏`,refs:c}]:u?[{text:`离线 OpenUI 生成式组件架构`,refs:s},{text:`工具权限审批边界与工作区文件托管`,refs:s}]:[{text:`SQLite WAL 并发写入与 FTS5 毫秒检索`,refs:s},{text:`Wails v3 跨平台打包与三渠道自动更新`,refs:c}],questions:[{text:`如何在离线桌面客户端中兼顾十万级全文检索延迟与后台抓取并发？`,refs:s},{text:`无苹果/Windows 签名证书时，如何实现安全可校验的跨平台更新链路？`,refs:c}],events:[{text:`《${i[0]?.title??`本地优先阅读引擎`}》入选本期高分精选，给出可直接复用的核心架构方案。`,refs:s},...i[1]?[{text:`《${i[1].title}》补充了跨平台工程分发与长期可维护性视角。`,refs:c}]:[]],progress:[{text:`本地优先存储与离线沙箱模式已形成可落地的桌面工程标准，零等待交互成为核心竞争力。`,refs:o}],picks:[{text:`首选精读《${i[0]?.title??`本地优先阅读引擎`}》：信息增量最高，附带完整实现细节与性能实测数据。`,refs:s}]}}}case`translation/api.Get`:return $({status:`idle`,blocks:[],target_language:`zh-CN`});case`translation/api.Providers`:return[{id:`ai`,name:`AI 模型流式翻译`,free:!1},{id:`edge`,name:`Microsoft Edge 翻译`,free:!0},{id:`google`,name:`Google 翻译`,free:!0},{id:`azure`,name:`Microsoft Azure`,free:!1},{id:`aliyun`,name:`阿里云机器翻译`,free:!1}];case`translation/api.ListProviderConfigs`:return[];case`translation/api.Languages`:return[{code:`zh-CN`,name:`简体中文`},{code:`en`,name:`English`},{code:`ja`,name:`日本語`}];case`chat/api.List`:return _c;case`chat/api.Groups`:return[{id:`grp-demo`,name:`每日知识整理`,icon:`folder`,color:`#2563eb`,folders:[]}];case`chat/api.Messages`:return vc[String(t[0]||`conv-demo-1`)]??[];case`chat/api.ActiveConversationIDs`:case`chat/api.GroupConversations`:case`chat/api.ArchivedGroups`:case`chat/api.ListScheduledConversations`:return[];case`chat/api.ListContextConversations`:return _c.slice(0,1);case`chat/api.Archived`:return{items:[],hasMore:!1};case`chat/api.ArchivedGroups`:return[];case`chat/api.ListScheduledConversations`:return[];case`chat/api.DefaultWorkspaceDir`:return`~/Documents/Fealdhord`;case`chat/api.WorkspaceInfo`:return{root:`~/Documents/Fealdhord`,exists:!0};case`chat/api.ListWorkspaceDir`:return{entries:[],hasMore:!1};case`chat/api.ContextStatus`:return{budget:{context:128e3,inputLimit:119808,outputReserve:8192,estimated:!1},history:2,used:3420,contextAfter:3420,summary:``,pins:[],lastInput:1840,autoCompact:!0,lastModel:`GPT-5`};case`chat/api.Send`:{let e=t[0]||{},n=e.conversationId||`conv-demo-1`,r=vc[n]=vc[n]||[];return r.push({id:`msg-u-${Date.now()}`,role:`user`,text:e.text||``,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:Date.now()}),r.push({id:`msg-a-${Date.now()+1}`,role:`assistant`,text:`当前运行在纯前端演示沙箱中。下载并安装折栈桌面端后，配置任意兼容 OpenAI / Anthropic / Gemini 的模型即可开启完整本地工具调用与实时流式对话。`,status:`completed`,errorCode:``,modelName:`GPT-5`,createdAt:Date.now()+100}),pc(`fealdhord:chat-update`,{conversationId:n}),{accepted:!0}}case`aiconfig/api.List`:return{providers:[{id:`prov-openai`,name:`OpenAI (示例)`,protocol:`openai`,baseUrl:`https://api.openai.com/v1`,enabled:!0,hasCredential:!0,revision:1}],models:[{id:`demo-gpt-5`,providerId:`prov-openai`,name:`gpt-5`,displayName:`GPT-5`,enabled:!0,revision:1,reasoningLevels:[{label:`低`,value:`low`},{label:`中`,value:`medium`},{label:`高`,value:`high`}]}],assignments:[{task:`chat`,modelId:`demo-gpt-5`},{task:`summary`,modelId:`demo-gpt-5`},{task:`translation`,modelId:`demo-gpt-5`},{task:`assessment`,modelId:`demo-gpt-5`},{task:`overview`,modelId:`demo-gpt-5`}]};case`articleai/api.Settings`:return{auto_summary_on_open:!0,auto_translate_on_open:!1,translation_method:`ai`,target_language:`zh-CN`,summary_language:`zh-CN`,scoring_preset:`balanced`};case`articleai/api.AssessmentOverview`:return{status:`idle`,evaluated:6,pending:0,featured:4};case`articleai/api.AssessmentRules`:return[];case`appagent/api.PendingActions`:case`appagent/api.PendingPlans`:case`appagent/api.PendingQuestions`:case`appagent/api.MCPClients`:case`appagent/api.Skills`:case`appagent/api.ToolPermissions`:case`appagent/api.Grants`:case`appagent/api.RecentAudit`:return[];case`appagent/api.ToolList`:return[{name:`article.list`,title:`列出文章`,description:`按分类、订阅或已读状态检索本地文章库`,category:`阅读库`,risk:`read`},{name:`article.get`,title:`读取正文`,description:`获取指定文章的完整正文与元数据`,category:`阅读库`,risk:`read`},{name:`article.search`,title:`全文检索`,description:`基于 SQLite FTS5 毫秒级检索本地文章`,category:`阅读库`,risk:`read`},{name:`feed.list`,title:`列出订阅源`,description:`读取所有已订阅源及未读计数`,category:`订阅`,risk:`read`}];case`appagent/api.MCPServer`:return{config:{enabled:!0,external:!1,address:`127.0.0.1`,port:19320,tls:!1,certificate:``,privateKey:``,tools:[`article.list`,`article.get`,`article.search`,`feed.list`]},url:`http://127.0.0.1:19320/mcp`};case`appagent/api.ShellSettings`:return{defaultShell:`zsh`,options:[{id:`zsh`,label:`Zsh`,path:`/bin/zsh`},{id:`bash`,label:`Bash`,path:`/bin/bash`}],customPath:``,customAvailable:!0};case`netproxy/service.Get`:return{...yc};case`netproxy/service.Save`:{let e=t[0]||{};return yc={...yc,...e},{...yc}}case`updater/service.GetConfig`:return{...bc};case`updater/service.SaveConfig`:{let e=t[0]||{};return bc={...bc,...e},{...bc}}case`updater/service.GetStatus`:return{current_version:`0.1.0-alpha.57`,install_kind:`app_bundle`,default_base_url:`https://fealdhord.vercel.app`,platform:`darwin`,arch:`arm64`,can_self_replace:!0,config:{...bc},last_check:null,progress:{phase:`idle`,downloaded_bytes:0,total_bytes:0,percent:0,can_self_replace:!0}};case`updater/service.Check`:return{has_update:!1,current_version:`0.1.0-alpha.57`,latest_version:`0.1.0-alpha.57`,tag:`v0.1.0-alpha.57`,channel:bc.channel,release_channel:`alpha`,install_kind:`app_bundle`,can_self_replace:!0,published_at:new Date().toISOString(),release_url:`https://github.com/coolerks/Fealdhord/releases`,notes:`当前已是最新演示版本。`,source_url:`https://fealdhord.vercel.app/updates/alpha.json`,fallback_used:!1,ignored:!1,checked_at:new Date().toISOString()};case`refresh/api.Current`:case`refresh/api.Get`:return $({status:`idle`,total:0,completed:0,failed:0});case`notification/api.ListChannels`:case`notification/api.ListRules`:case`notification/api.ListTasks`:case`notification/api.ListLocalNotices`:case`notification/api.ListDeliveries`:case`notification/api.ListRuns`:return[];case`applog/api.Recent`:case`applog/api.QueryRange`:case`applog/api.AvailableDates`:return[];case`applog/api.StorageStatus`:return{healthy:!0,dir:`~/Library/Application Support/Fealdhord/logs`};case`media/api.CacheSize`:return $({bytes:44040192});default:return $(null)}}function Oc(e){let t=e;return t.cancel=()=>{},t}var kc={...oo,ByID(e,...t){return Y()?Oc(Dc(e,...t)):go(e,...t)},ByName(e,...t){return Y()?Oc(Promise.resolve(null)):ho(e,...t)}},Ac={...Do,On(e,t){return Y()?mc(e,t):No(e,t)},Emit(e,t){return Y()?(pc(e,t),Oc(Promise.resolve())):Lo(e,t)}},jc={...ba,OpenURL(e){return Y()?(typeof window<`u`&&/^https?:\/\//i.test(e)&&window.open(e,`_blank`,`noopener,noreferrer`),Oc(Promise.resolve())):Ca(e)}},Mc={..._o,SetText(e){return Y()?(typeof navigator<`u`&&navigator.clipboard&&navigator.clipboard.writeText(e).catch(()=>{}),Oc(Promise.resolve())):xo(e)}},Nc={...ri,IsMac(){return Y()?!0:hi()},IsWindows(){return!Y()&&pi()},IsLinux(){return!Y()&&mi()}};Object.freeze(Co);var Pc=`fealdhord:chat-update`,Fc=`fealdhord:scheduled-notice`;function Ic(e){return kc.ByID(813467463,e)}function Lc(){return kc.ByID(3591189039)}function Rc(e){return kc.ByID(1299345816,e)}function zc(){return kc.ByID(1830545519)}var Bc=class extends Error{code;constructor(e){super(e.message),this.name=`APIError`,this.code=e.code}};function Vc(e){if(!e.ok)throw new Bc(e.error??{code:`TransportError`,message:`无法连接桌面服务。`,retryable:!0});if(e.data==null)throw Error(`桌面服务返回了不完整的数据。`);return e.data}var Hc={async info(){return Vc(await Lc())},async start(){return Vc(await zc())},async snapshot(e){return Vc(await Rc({operation_id:e}))},async cancel(e){return Vc(await Ic({operation_id:e}))},subscribe(e){return Ac.On(`fealdhord:event`,t=>{t.data.schema_version===1&&e(t.data.payload)})}};export{wt as A,Ne as B,rn as C,Gt as D,Wt as E,Qe as F,f as H,$e as I,Fe as L,at as M,I as N,Lt as O,nt as P,Re as R,tn as S,an as T,Oe as V,Wr as _,Fc as a,Tn as b,Mc as c,xc as d,Y as f,Xr as g,$r as h,Pc as i,vt as j,Nt as k,Ac as l,qs as m,Hc as n,jc as o,Qs as p,Vc as r,kc as s,Bc as t,Nc as u,Hr as v,on as w,yn as x,Nr as y,Me as z};