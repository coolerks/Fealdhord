import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react'
import { Images } from 'lucide-react'
import { Button } from '@/components/ui/button'

const light = 'var(--sun)'
const ink = 'var(--ridge)'

function Dawn() {
  return <>
    <circle cx="410" cy="83" r="36" fill="var(--sun)"/>
    <g fill="var(--ridge)">
      <path opacity=".22" d="M0 138L78 110 117 119 168 90 179 96 211 84 225 89 253 74 268 80 274 77 322 100 370 110 447 91 474 97 540 65V220H0Z"/>
      <path opacity=".33" d="M0 124L130 90 167 117 198 108 245 123 271 119 330 141 356 127 390 128 421 112 444 106 478 83 490 87 540 69V220H0Z"/>
      <path opacity=".48" d="M0 90L83 114 124 110 170 131 211 124 255 135 270 134 303 146 353 157 373 176 540 197V220H0Z"/>
      <path opacity=".66" d="M186 220L302 185 323 170 363 159 383 145 427 134 449 122 460 123 502 104 526 101 540 95V220Z"/>
      <path d="M0 143Q144 135 226 176L258 181 314 202 372 219 417 220H0ZM327 220L396 193 409 184 452 177 479 161 512 155 540 140V220Z"/>
    </g>
    <g fill="none" stroke="var(--ridge)" strokeWidth="1.4" strokeLinecap="round">
      <path d="M309 57q5 -1 8 3 2 -5 7 -6M335 44q3 0 5 2 2 -3 5 -4M342 68q3 -1 6 2 1 -3 4 -4"/>
    </g>
  </>
}

function Sun({ x, y, r = 24 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} fill={light}/>
}

function Pine({ x, y, h }: { x: number; y: number; h: number }) {
  return <path transform={'translate(' + x + ' ' + y + ') scale(' + h / 100 + ')'}
    d="M-2 0V-15L-25-12-12-34-21-31-9-53-15-51-5-73-10-71 0-100 10-71 5-73 15-51 9-53 21-31 12-34 25-12 2-15V0Z"/>
}

function Grove({ x, y, h = 52, count = 7 }: { x: number; y: number; h?: number; count?: number }) {
  return Array.from({ length: count }, (_, i) =>
    <Pine key={i} x={x + i * h * .24} y={y} h={h * (.75 + .24 * Math.sin(i * 11))}/>)
}

function Birds({ x, y }: { x: number; y: number }) {
  return <path transform={'translate(' + x + ' ' + y + ')'} fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round"
    d="M0 0q6 -1 9 4 2 -6 8 -7M26 -9q4 -2 6 2 2 -4 6 -4M39 8q3 -1 5 2 1 -4 5 -4"/>
}

function Stars() {
  return Array.from({ length: 36 }, (_, i) => <circle key={i} fill={light}
    cx={200 + (i * 137) % 340} cy={16 + (i * i * 17) % 103} r={i % 4 ? .95 : 1.7}/>)
}

function Water({ y = 148, x = 362 }: { y?: number; x?: number }) {
  return <>
    <rect y={y} width="540" height={220 - y} fill={ink} opacity=".42"/>
    <g fill={light} opacity=".68">
      {Array.from({ length: 10 }, (_, i) => <rect key={i} x={x - 27 + i * 2 + Math.sin(i * 4) * 10}
        y={y + 3 + i * 5} width={54 - i * 4} height={1.7} rx="1"/>)}
      <path d={'M240 ' + (y + 12) + 'h74v1H240Zm196 20h86v1h-86Zm-156 16h47v1h-47Z'}/>
    </g>
  </>
}

function Sail({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>
    <path d="M-31 -7H32L21 0H-22ZM-1 -5V-80H1V-5Z"/>
    <path fill={light} d="M-4 -78V-11H-29Q-8 -40 -4 -78M4 -60Q12 -33 29 -11H4Z"/>
    <path opacity=".27" d="M-18 4H23L5 9H-10ZM-10 12H16L0 16Z"/>
  </g>
}

function Balloon({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>
    <path d="M-6 0C-12 -15 -33 -26 -33 -48A33 32 0 1 1 33 -48C33 -26 12 -15 6 0ZM-6 6H6L4 14H-4Z"/>
    <path fill={light} opacity=".86" d="M-3 0C-14 -29 -31 -62 0 -80Q-12 -60 -1 0M3 0C14 -29 31 -62 0 -80Q12 -60 1 0"/>
  </g>
}

function Windmill({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>
    <path d="M-4 0L-1 -78H1L4 0Z"/>
    {[12,132,252].map(angle => <path key={angle} transform={'rotate(' + angle + ' 0 -78)'} d="M0 -78L-4 -94 0 -135 3 -100Z"/>)}
  </g>
}

type Scene = { name: string; tint: string; glow: string; art: ReactNode }

// 540 × 220 画布，主体落在右半边，为简报文字留出渐隐区。
export const scenes: Scene[] = [
  { name: '晨山', tint: '', glow: '', art: <Dawn/> },
  { name: '归帆', tint: '#418c9c', glow: '#ffd69e', art: <>
    <Sun x={354} y={115} r={32}/><Birds x={460} y={65}/>
    <path opacity=".35" d="M0 128L240 94 321 139 372 148 434 132 490 114 540 121V148H0Z"/>
    <Water x={354}/><Sail x={296} y={158} scale={.44}/><Sail x={442} y={181}/>
  </> },
  { name: '浮空之旅', tint: '#9c74b2', glow: '#ffbb88', art: <>
    <Sun x={344} y={111} r={40}/>
    <path opacity=".25" d="M0 150Q206 92 337 151T540 122V220H0Z"/>
    <path opacity=".5" d="M0 141Q294 123 380 190Q445 152 540 165V220H0Z"/>
    <Balloon x={317} y={125} scale={.46}/><Balloon x={438} y={134}/><Balloon x={504} y={143} scale={.34}/>
    <path d="M202 220Q300 190 424 205Q496 181 540 181V220Z"/>
  </> },
  { name: '雪岭', tint: '#7395c6', glow: '#ffe8d6', art: <>
    <Sun x={474} y={92} r={31}/>
    <path opacity=".4" d="M0 146L254 84 328 126 389 86 452 119 523 77 540 89V220H0Z"/>
    <path opacity=".82" d="M118 220L336 117 359 92 376 96 419 44 454 92 475 105 540 167V220Z"/>
    <path fill={light} d="M319 125L359 92 376 96 419 44 454 92 475 105 442 93 429 102 417 73 398 110 391 99 362 124 357 110Z"/>
    <path opacity=".4" d="M419 44L454 92 475 105 540 167V220L390 200 429 141 414 126 430 109Z"/>
    <Grove x={240} y={220} h={56} count={26}/>
  </> },
  { name: '守望灯塔', tint: '#42678e', glow: '#ffa782', art: <>
    <Sun x={332} y={126} r={30}/><Water x={332} y={156}/>
    <path fill={light} opacity=".45" d="M454 69L228 55V119L454 75Z"/>
    <path d="M308 220L370 191 382 166 412 157 421 141H470L491 149 540 133V220ZM440 146L448 86H465L473 146ZM443 84H470V79H443ZM447 79V65H466V79ZM443 65L456 54 470 65Z"/>
    <path fill={light} d="M450 77V68H463V77ZM447 100H466L467 112H445ZM443 124H469L471 135H441Z"/>
    <Birds x={345} y={63}/>
  </> },
  { name: '林间小屋', tint: '#387569', glow: '#ffc77f', art: <>
    <Sun x={408} y={90} r={36}/>
    <g opacity=".3"><Grove x={190} y={186} count={24} h={108}/></g>
    <Grove x={307} y={206} h={141} count={3}/><Grove x={495} y={206} h={153} count={3}/>
    <path d="M0 172Q203 151 384 186L540 165V220H0ZM385 192V148H468V186ZM375 150L405 116H449L480 150ZM445 132V114H453V132Z"/>
    <path fill={light} d="M393 159H403V170H393ZM409 159H419V170H409ZM442 158H456V181H442Z"/>
    <path stroke={light} fill="none" strokeWidth="3" opacity=".55" d="M450 109Q462 99 452 87T461 68"/>
  </> },
  { name: '金沙', tint: '#cb7b43', glow: '#ffdf86', art: <>
    <Sun x={382} y={99} r={46}/>
    <path opacity=".22" d="M0 133Q258 92 364 144Q445 113 540 106V220H0Z"/>
    <path opacity=".4" d="M0 170Q284 105 454 158L540 164V220H0Z"/>
    <path opacity=".65" d="M199 220Q349 112 497 127Q459 133 423 167L385 220Z"/>
    <path d="M0 175Q253 125 390 216Q470 176 540 168V220H0Z"/>
    <Birds x={469} y={72}/>
  </> },
  { name: '月下栈桥', tint: '#5364aa', glow: '#e3b1ce', art: <>
    <Stars/><Sun x={383} y={89} r={29}/>
    <path opacity=".5" d="M0 80L273 95 345 136 451 137 540 92V142H0Z"/>
    <Water y={142} x={383}/>
    <path d="M344 220L425 157H448L520 220Z"/>
    <path stroke={ink} strokeWidth="6" d="M385 205V162M480 205V162M410 178V148M460 178V148"/>
    <path stroke={light} opacity=".55" d="M360 210H505M376 196H491M393 182H476M407 171H464M419 162H453"/>
  </> },
  { name: '风起原野', tint: '#60977e', glow: '#fff2af', art: <>
    <Sun x={352} y={132} r={42}/>
    <path opacity=".24" d="M0 106Q204 87 370 158T540 112V220H0Z"/>
    <Windmill x={317} y={162} scale={.62}/><Windmill x={414} y={182}/><Windmill x={502} y={170} scale={.74}/>
    <path opacity=".62" d="M0 178Q135 111 372 171Q468 194 540 149V220H0Z"/>
    <path d="M0 173Q214 210 378 190Q458 164 540 184V220H0Z"/>
  </> },
  { name: '水上鸟居', tint: '#b34e58', glow: '#ffd6ac', art: <>
    <Sun x={398} y={109} r={52}/><Water y={155} x={398}/>
    <path opacity=".46" d="M0 155V91L285 107 363 155ZM446 155L501 117 540 112V155Z"/>
    <path d="M350 76Q408 85 466 76L460 86Q405 93 356 86ZM361 99H455V105H361ZM371 83H380L377 169H366ZM437 83H446L451 169H440ZM405 87H411V102H405Z"/>
    <path opacity=".4" d="M366 173L379 173 372 212ZM439 173H453L446 210Z"/>
  </> },
  { name: '云中高架', tint: '#747999', glow: '#ffae88', art: <>
    <Sun x={449} y={97} r={38}/>
    <path opacity=".28" d="M0 80L311 126 390 190 540 106V220H0Z"/>
    <path d="M170 128H540V142H170ZM334 129V63H341V129ZM475 129V63H482V129Z"/>
    <path stroke={ink} fill="none" strokeWidth="2" d="M220 129Q310 104 338 65Q405 170 478 65Q511 111 540 113M338 70V220M478 70V220"/>
    {[353,371,389,407,425,443,461].map((x,i)=><path key={x} stroke={ink} d={'M'+x+' 130V'+[86,103,114,117,114,103,86][i]}/>)}
    <path d="M330 129H345V220H330ZM470 129H485V220H470ZM0 90L290 136 314 186 388 220H0ZM403 220L540 151V220Z"/>
  </> },
  { name: '银河列车', tint: '#706fb0', glow: '#f0a994', art: <>
    <Stars/><Sun x={452} y={82} r={28}/>
    <path opacity=".32" d="M0 80L322 131 377 103 448 142 540 90V220H0Z"/>
    <path d="M180 152H540V220H180Z"/>
    {[268,347,426,505].map(x => <g key={x}>
      <rect x={x} y="124" width="76" height="26" rx="5"/>
      <path fill={light} d={'M'+(x+7)+' 132h11v8h-11Zm17 0h11v8h-11Zm17 0h11v8h-11Zm17 0h11v8h-11Z'}/>
    </g>)}
    <path fill={light} opacity=".46" d="M0 181Q312 204 540 166V220H0Z"/>
    <Grove x={465} y={220} h={80}/>
  </> },
  { name: '远洋巨鲸', tint: '#237c99', glow: '#98e7d6', art: <>
    <Sun x={351} y={85} r={31}/><Birds x={460} y={58}/>
    <path opacity=".32" d="M0 155Q72 142 144 155T288 155T432 155T576 155V220H0Z"/>
    <path d="M400 175Q423 127 382 116Q355 111 347 87Q402 91 414 109Q435 78 480 85Q472 108 445 116Q415 121 430 175Z"/>
    <path opacity=".65" d="M0 166Q200 198 325 165T540 166V220H0Z"/>
    <path d="M0 197Q181 147 360 190T540 185V220H0Z"/>
    <path stroke={light} fill="none" strokeWidth="3" d="M375 161Q397 156 404 173Q427 147 456 168M391 181H467"/>
  </> },
  { name: '古塔夕照', tint: '#ae6c4d', glow: '#fbd087', art: <>
    <Sun x={384} y={119} r={43}/>
    <path opacity=".33" d="M0 87L231 128 322 103 407 171 540 102V220H0Z"/>
    <path d="M440 42H443V170H440ZM0 164Q168 115 333 190Q444 134 540 144V220H0Z"/>
    {[0,1,2,3].map(n=><path key={n} transform={'translate(441 '+(61+n*23)+') scale('+(1+n*.18)+' 1)'} d="M-27 7Q-12 8 0-8Q15 9 27 7L18 14H13V31H-13V14H-18Z"/>)}
    <Pine x={501} y={177} h={92}/><Birds x={314} y={68}/>
  </> },
  { name: '峡谷飞瀑', tint: '#227374', glow: '#c1ead3', art: <>
    <path opacity=".3" d="M0 40L310 65 342 130 380 88 430 96 540 13V220H0Z"/>
    <path opacity=".68" d="M0 62L355 74 380 108H464L480 61 540 55V220H0Z"/>
    <path fill={light} d="M390 108H445L438 122 448 202H374L396 194 400 126Z"/>
    <path opacity=".28" d="M410 108L402 186 414 126ZM424 111L428 191 432 111Z"/>
    <path d="M0 118L305 112 338 126 356 176 395 211 540 205V220H0ZM428 220L457 149 495 121 540 78V220Z"/>
    <Grove x={465} y={79} h={54}/><Grove x={268} y={129} h={82}/>
    <path fill={light} opacity=".7" d="M350 205Q357 184 384 192Q407 167 430 194Q461 181 473 205Z"/>
  </> },
  { name: '海上新城', tint: '#5b638a', glow: '#ffad78', art: <>
    <Sun x={398} y={109} r={44}/>
    {Array.from({length:22},(_,i)=><rect key={i} x={227+i*15} y={96+(i*31)%50} width="17" height="70" opacity=".3"/>)}
    <path d="M180 172V118H282V91H306V132H323V117H348V79H362V52H366V79H372V146H391V125H407V105H428V147H454V82L478 67V130H492V109H522V87H540V172Z"/>
    <path stroke={light} strokeWidth="4" strokeDasharray="3 5" opacity=".75" d="M292 99V152M355 88V166M365 94V146M418 113V165M462 94V126M471 89V151M513 117V167"/>
    <Water y={172} x={396}/>
  </> },
  { name: '北极之光', tint: '#275682', glow: '#64dbbd', art: <>
    <path fill="#0b234b" opacity=".65" d="M0 0H540V220H0Z"/>
    {[0,1,2,3,4,5,6,7].map(n=><path key={n} fill="none" stroke={n<5?'#63edc3':'#7bc6ff'} strokeWidth="9" opacity={.32-n*.03}
      transform={'translate(0 '+(-8*n)+')'} d="M140 15Q287 217 382 88T560 83"/>)}
    <Stars/>
    <path d="M0 146L249 101 297 140 324 129 360 171 394 157 422 166 468 109 481 119 514 92 540 107V220H0Z"/>
    <path fill={light} opacity=".6" d="M440 143L468 109 481 119 514 92 540 107 515 103 506 119 500 116 483 134 467 121Z"/>
    <Grove x={279} y={220} count={18} h={85}/>
  </> },
  { name: '沙洲棕影', tint: '#508f96', glow: '#ffbc80', art: <>
    <Sun x={366} y={139} r={39}/><Water x={366} y={145}/>
    <path d="M250 220Q432 172 540 179V220ZM480 195Q473 141 433 92Q481 129 495 195Z"/>
    {[0,40,83,141,192,238,299].map(angle=><path key={angle} transform={'translate(436 95) rotate('+angle+')'} d="M0 0Q-38 -33 -79 12Q-44 -3 -37 4L-35 -4 -30 4Q-11 -2 0 0Z"/>)}
    <Sail x={299} y={157} scale={.41}/>
  </> },
  { name: '天文台', tint: '#665a9b', glow: '#e9add3', art: <>
    <Stars/><Sun x={340} y={83} r={20}/>
    <path d="M0 150Q189 223 346 180L401 155H540V220H0ZM391 166V122H476V166ZM393 117A40 40 0 0 1 473 117ZM420 105L377 64 388 53 434 97Z"/>
    <path fill={light} d="M406 131H418V143H406ZM428 131H440V143H428ZM450 131H462V143H450Z"/>
    <path fill="none" stroke={light} strokeWidth="2" opacity=".54" d="M436 78Q461 83 461 118M277 95L341 39"/>
    <Grove x={490} y={179} h={62}/>
  </> },
  { name: '秋日田垄', tint: '#af6336', glow: '#f7d16d', art: <>
    <Sun x={345} y={80} r={25}/>
    <path opacity=".3" d="M0 120Q304 61 405 137Q485 84 540 102V220H0Z"/>
    <path opacity=".54" d="M0 156Q268 103 540 146V220H0Z"/>
    <path d="M350 132H390V106H350ZM345 108L369 88 397 108ZM0 152Q331 111 540 159V220H0Z"/>
    {[421,444,466].map((x,i)=><ellipse key={x} cx={x} cy={107-i*6} rx="9" ry={32+i*8}/>)}
    {[0,1,2,3,4,5,6].map(i=><path key={i} opacity=".6" fill={light} d={'M392 139Q'+(291+i*27)+' 149 '+(173+i*62)+' 220h27Q'+(290+i*27)+' 155 392 139'}/>)}
  </> },
  { name: '行星环', tint: '#534682', glow: '#d883af', art: <>
    <Stars/>
    <g transform="rotate(-22 406 108)">
      <ellipse cx="406" cy="108" rx="110" ry="19" fill="none" stroke={ink} strokeWidth="9" opacity=".4"/>
      <Sun x={406} y={108} r={55}/>
      <path opacity=".25" d="M398 54A55 55 0 0 1 414 162Q474 109 398 54"/>
      <path d="M296 108A110 19 0 0 0 516 108" fill="none" stroke={ink} strokeWidth="8"/>
    </g>
    <Sun x={309} y={76} r={9}/>
    <path d="M0 117Q209 124 379 201L441 179 480 186 540 142V220H0Z"/>
  </> },
  { name: '红岩谷', tint: '#a04c35', glow: '#ffb873', art: <>
    <Sun x={393} y={109} r={36}/>
    <path opacity=".3" d="M0 133H315L344 118 351 84H365L372 130 404 147 440 132 468 103H540V220H0Z"/>
    <path opacity=".6" d="M0 61H291L300 94 322 97 332 142 403 180 451 138 461 72 469 64H501L516 117 540 130V220H0Z"/>
    <path d="M0 128H295L354 174 410 196 493 143 504 107H540V220H0Z"/>
    <path fill={light} opacity=".65" d="M414 159Q349 174 409 184T365 220H440Q478 194 423 183T414 159Z"/>
    <Birds x={387} y={52}/>
  </> },
  { name: '湖心亭', tint: '#477367', glow: '#eddbb3', art: <>
    <Sun x={348} y={94} r={31}/>
    <path opacity=".25" d="M0 97L280 119 309 111 398 146 476 99 512 117 540 106V163H0Z"/>
    <Water y={156} x={348}/>
    <path d="M379 164H488V170H379ZM395 160V112H401V160ZM461 160V112H467V160ZM408 160V112H412V160ZM451 160V112H455V160ZM375 100Q406 106 431 75Q456 107 488 100L466 117H396ZM377 154H486V160H377Z"/>
    <path opacity=".37" d="M396 175H466L480 204H382ZM380 207H485L421 220Z"/>
    <Birds x={290} y={61}/>
  </> },
  { name: '雪地足迹', tint: '#527ba9', glow: '#d9e8ff', art: <>
    <Sun x={371} y={107} r={39}/>
    <g opacity=".34"><Grove x={190} y={152} count={28} h={69}/></g>
    <path fill={light} opacity=".74" d="M0 129Q387 174 540 120V220H0Z"/>
    <Pine x={310} y={167} h={102}/><Pine x={462} y={165} h={131}/><Pine x={502} y={181} h={107}/>
    {Array.from({length:10},(_,i)=><ellipse key={i} opacity=".46" cx={412-i*i*.84+(i%2?6:-6)} cy={149+i*i*.8} rx={2+i*.5} ry={1+i*.25}/>)}
    <Stars/>
  </> },
  { name: '深海水母', tint: '#355582', glow: '#57c5ca', art: <>
    <path opacity=".54" d="M0 0H540V220H0Z"/>
    <path fill={light} opacity=".15" d="M430 0L281 220H334L458 0ZM480 0L353 220H369L492 0Z"/>
    {[['410','100','1'],['320','149','.5'],['506','131','.42']].map(([x,y,k])=><g key={x} transform={'translate('+x+' '+y+') scale('+k+')'} fill={light}>
      <path opacity=".76" d="M-46 0A46 46 0 0 1 46 0Q34 14 23 0Q11 14 0 0Q-11 14 -23 0Q-36 14 -46 0Z"/>
      {[-32,-16,0,16,32].map(dx=><path key={dx} fill="none" stroke={light} strokeWidth="2" opacity=".75" transform={'translate('+dx+' 3)'} d={'M0 0q-19 28 0 48t-9 '+(49-Math.abs(dx))}/>)}
    </g>)}
  </> },
  { name: '群岛', tint: '#298887', glow: '#ffe4ae', art: <>
    <Sun x={442} y={98} r={26}/><Water x={442} y={138}/>
    <path opacity=".35" d="M0 138Q238 100 347 138ZM391 138Q460 112 540 122V138Z"/>
    <path opacity=".67" d="M249 162L305 145 371 150 399 162Z"/>
    <Grove x={308} y={154} h={48}/>
    <path d="M372 194L417 176 454 179 490 167 540 172V194Z"/>
    <Grove x={448} y={185} h={64}/><Sail x={366} y={193} scale={.33}/>
  </> },
  { name: '极地冰川', tint: '#487ea7', glow: '#a6dce3', art: <>
    <Sun x={470} y={75} r={24}/><Water x={472} y={137}/>
    <path opacity=".4" d="M191 157L260 130 318 128 339 83 410 59 459 113 478 120 493 157Z"/>
    <path fill={light} d="M260 130L318 128 339 83 410 59 459 113 478 120 493 157 451 137 434 112 417 124 410 80 375 99 340 147 325 139Z"/>
    <path opacity=".53" d="M410 80L417 124 434 112 451 137 493 157H382Z"/>
    <path fill={light} opacity=".7" d="M319 180L354 173 388 180 347 185ZM419 205L488 184 540 189V211Z"/>
  </> },
  { name: '旷野公路', tint: '#756992', glow: '#ffac64', art: <>
    <Sun x={385} y={122} r={47}/>
    <path opacity=".42" d="M0 93L260 100 351 141 440 145 540 114V220H0Z"/>
    <path d="M0 141H540V220H0Z"/>
    <path fill={light} opacity=".36" d="M378 141L301 220H476L391 141Z"/>
    <path stroke={light} strokeWidth="3" strokeDasharray="12 10" d="M385 220V142"/>
    {[0,1,2,3].map(i=><path key={i} transform={'translate('+(499-i*30)+' '+(195-i*14)+') scale('+(1-i*.24)+')'} d="M-3 0V-137H3V0ZM-23-122H23V-118H-23Z"/>)}
    <path stroke={ink} fill="none" d="M499 74Q484 105 469 89Q454 115 439 105Q424 124 409 120"/>
  </> },
  { name: '帆影拱门', tint: '#32657f', glow: '#ffc594', art: <>
    <Sun x={387} y={112} r={30}/><Water x={387} y={147}/><Sail x={428} y={168} scale={.48}/>
    <path d="M0 0H540V220H475Q500 134 468 91Q400 50 344 95Q297 136 329 220H0Z"/>
    <path opacity=".35" fill={light} d="M291 220Q245 47 404 41Q258 77 318 220Z"/>
    <Birds x={359} y={92}/>
  </> },
  { name: '山谷缆车', tint: '#596582', glow: '#feb793', art: <>
    <Sun x={344} y={96} r={39}/>
    <path opacity=".38" d="M0 71L288 101 360 165 461 134 540 71V220H0Z"/>
    <path opacity=".65" d="M0 111L290 144 419 195 540 141V220H0Z"/>
    <path stroke={ink} strokeWidth="2" fill="none" d="M0 135Q270 146 540 26M426 70V98M306 102V123"/>
    {[426,306].map((x,i)=><g key={x} transform={'translate('+x+' '+(i?121:96)+') scale('+(i ? .6 : 1)+')'}>
      <rect x="-29" width="58" height="43" rx="11"/>
      <path fill={light} d="M-22 7H-3V25H-22ZM3 7H22V25H3Z"/>
    </g>)}
    <Grove x={250} y={220} h={52} count={25}/><Pine x={517} y={228} h={114}/>
  </> },
]

const storageKey = 'fealdhord.overview.next-scene'

function nextScene() {
  try {
    const n = Number(localStorage.getItem(storageKey))
    if (Number.isInteger(n) && n >= 0 && n < scenes.length) return n
  } catch { /* 本地存储不可用时仍可手动切换。 */ }
  return 0
}

export function EditionLandscape() {
  const id = useId()
  const [index, setIndex] = useState(nextScene)
  const scene = scenes[index]
  const next = (index + 1) % scenes.length
  useEffect(() => {
    try { localStorage.setItem(storageKey, String(next)) } catch { /* 不影响阅读。 */ }
  }, [next])
  const style = scene.tint ? { '--tint': scene.tint, '--glow': scene.glow } as CSSProperties : undefined
  return <>
    <svg aria-hidden="true" className="edition-landscape" style={style} viewBox="0 0 540 220" preserveAspectRatio="xMaxYMid slice">
      <defs>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor="var(--sky)"/><stop offset=".63" stopColor="var(--horizon)"/>
        </linearGradient>
        <filter id={id + 'grain'}><feTurbulence baseFrequency=".64" numOctaves="3" stitchTiles="stitch"/></filter>
      </defs>
      <path fill={'url(#' + id + 'sky)'} d="M0 0H540V220H0Z"/>
      <g fill={ink}>{scene.art}</g>
      <path filter={'url(#' + id + 'grain)'} opacity=".17" d="M0 0H540V220H0Z"/>
    </svg>
    <Button size="icon-sm" variant="ghost" className="edition-switch" aria-label="切换插画"
      title={scene.name + ' · ' + (index + 1) + '/' + scenes.length + ' · 切换插画'} onClick={() => setIndex(next)}>
      <Images/><span className="sr-only" aria-live="polite">{scene.name}</span>
    </Button>
  </>
}
