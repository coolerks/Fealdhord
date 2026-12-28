import type { SVGProps } from 'react';

type ArtProps = SVGProps<SVGSVGElement>;

/**
 * 1. 首屏全宽动态彩墨山水长卷：《千里青绿烟岚图》
 *    石青 · 青绿 · 赭石 · 藤黄 · 朱砂五色交融 + 流云、飞鸟、摇竹、荡舟、落红动态风物
 */
export function InkHeroLandscape({ className, ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 1600 700"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <defs>
        <filter id="ink-bleed" x="-6%" y="-6%" width="112%" height="112%">
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.022" numOctaves="4" seed="5" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="ink-mist" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id="ink-brush" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="11" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="4.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>

        {/* 暖金藤黄朝霞天光 */}
        <radialGradient id="sky-gold-glow" cx="76%" cy="24%" r="34%">
          <stop offset="0%" stopColor="var(--ink-gold)" stopOpacity="0.28" />
          <stop offset="48%" stopColor="var(--ink-ochre)" stopOpacity="0.09" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </radialGradient>

        {/* 石青极远山 */}
        <linearGradient id="mtn-indigo-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ink-indigo)" stopOpacity="0.22" />
          <stop offset="72%" stopColor="var(--ink-indigo)" stopOpacity="0.06" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </linearGradient>

        {/* 青绿中远峰（石青过渡石绿） */}
        <linearGradient id="mtn-jade-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ink-indigo)" stopOpacity="0.34" />
          <stop offset="45%" stopColor="var(--ink-jade)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </linearGradient>

        {/* 赭石青绿主峰（仿千里江山图：山顶石青绿，山脚赭石暖金） */}
        <linearGradient id="mtn-qianli" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ink-jade)" stopOpacity="0.46" />
          <stop offset="48%" stopColor="var(--ink-ochre)" stopOpacity="0.26" />
          <stop offset="85%" stopColor="var(--ink-gold)" stopOpacity="0.1" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </linearGradient>

        {/* 浓墨苍绿近坡 */}
        <linearGradient id="mtn-near-jade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ink-indigo)" stopOpacity="0.56" />
          <stop offset="52%" stopColor="var(--ink-jade)" stopOpacity="0.38" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </linearGradient>

        {/* 焦墨赭石压角 */}
        <linearGradient id="mtn-jiao-ochre" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ink-charcoal)" stopOpacity="0.62" />
          <stop offset="55%" stopColor="var(--ink-ochre)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 朝霞暖金天光 */}
      <rect width="1600" height="700" fill="url(#sky-gold-glow)" />

      {/* 柔和呼吸的朱砂朝阳 */}
      <g className="ink-anim-sun">
        <circle cx="1220" cy="172" r="46" fill="var(--ink-gold)" opacity="0.22" />
        <circle cx="1220" cy="172" r="28" fill="var(--ink-seal)" opacity="0.32" />
        <circle cx="1220" cy="172" r="18" fill="var(--ink-seal)" opacity="0.48" />
      </g>

      {/* 第一层：石青极远山 */}
      <g filter="url(#ink-bleed)">
        <path
          d="M-60 400 C80 278, 210 264, 360 344 C520 430, 660 250, 840 310 C1020 370, 1180 218, 1380 288 C1490 326, 1570 354, 1660 340 L1660 700 L-60 700 Z"
          fill="url(#mtn-indigo-far)"
        />
      </g>

      {/* 动态流云层 1（缓慢右移） */}
      <g className="ink-anim-cloud-1" filter="url(#ink-mist)">
        <ellipse cx="440" cy="405" rx="310" ry="42" fill="var(--ink-bg)" opacity="0.82" />
        <ellipse cx="1240" cy="368" rx="280" ry="38" fill="var(--ink-gold)" opacity="0.16" />
      </g>

      {/* 第二层：青绿中远峰 */}
      <g filter="url(#ink-bleed)">
        <path
          d="M-60 452 C100 340, 240 358, 410 428 C570 494, 720 336, 920 390 C1100 440, 1280 288, 1480 368 C1560 400, 1610 418, 1660 408 L1660 700 L-60 700 Z"
          fill="url(#mtn-jade-mid)"
        />
      </g>

      {/* 动态流云层 2（缓慢左移） */}
      <g className="ink-anim-cloud-2" filter="url(#ink-mist)">
        <ellipse cx="1090" cy="452" rx="390" ry="50" fill="var(--ink-bg)" opacity="0.86" />
        <ellipse cx="320" cy="482" rx="340" ry="44" fill="var(--ink-bg)" opacity="0.84" />
      </g>

      {/* 第三层：千里江山主峰（石绿顶 + 赭石暖坡） */}
      <g filter="url(#ink-bleed)">
        <path
          d="M-60 520 C90 424, 220 428, 360 504 C480 568, 620 484, 790 524 C980 570, 1170 398, 1390 464 C1500 498, 1580 518, 1660 504 L1660 700 L-60 700 Z"
          fill="url(#mtn-qianli)"
        />
      </g>

      {/* 滑翔掠过山谷的飞鹤 1 & 2 */}
      <g className="ink-anim-bird-1" stroke="var(--ink-charcoal)" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round">
        <path d="M1020 226 Q1031 216, 1040 225 Q1049 214, 1060 222" />
        <path d="M1070 248 Q1079 240, 1086 247 Q1093 239, 1102 245" />
      </g>
      <g className="ink-anim-bird-2" stroke="var(--ink-indigo)" strokeOpacity="0.58" strokeWidth="1.4" strokeLinecap="round">
        <path d="M360 256 Q370 248, 378 255 Q386 247, 395 253" />
        <path d="M406 274 Q413 268, 419 273 Q425 267, 432 271" />
      </g>

      {/* 第四层：石青苍绿近岸左右夹景 */}
      <g filter="url(#ink-bleed)">
        <path
          d="M-60 575 C80 486, 210 500, 360 595 L360 700 L-60 700 Z"
          fill="url(#mtn-near-jade)"
        />
        <path
          d="M1210 605 C1350 506, 1490 496, 1660 555 L1660 700 L1210 700 Z"
          fill="url(#mtn-near-jade)"
        />
      </g>

      {/* 江面随波轻荡的彩墨孤舟 + 动态水波 */}
      <g transform="translate(248, 534)">
        <g className="ink-anim-boat">
          <path d="M0 16 Q32 28, 68 13 Q36 19, 0 16 Z" fill="var(--ink-indigo)" opacity="0.82" />
          <path d="M22 15 Q30 4, 38 15 Z" fill="var(--ink-seal)" opacity="0.78" />
          <path d="M36 14 Q52 4, 66 12" stroke="var(--ink-charcoal)" strokeOpacity="0.65" strokeWidth="1.2" />
        </g>
        <path
          className="ink-anim-ripple"
          d="M-18 26 C12 22, 48 29, 86 25"
          stroke="var(--ink-indigo)"
          strokeOpacity="0.38"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>

      {/* 第五层：焦墨赭石近石压角 */}
      <g filter="url(#ink-bleed)">
        <path
          d="M-60 635 C40 580, 140 595, 230 660 L230 700 L-60 700 Z"
          fill="url(#mtn-jiao-ochre)"
        />
        <path
          d="M1370 650 C1470 585, 1565 580, 1660 620 L1660 700 L1370 700 Z"
          fill="url(#mtn-jiao-ochre)"
        />
      </g>

      {/* 随风轻摇的左侧翠绿墨竹 */}
      <g className="ink-anim-bamboo-l" filter="url(#ink-brush)">
        {/* 淡青绿后枝 */}
        <path d="M98 700 Q106 540, 128 360" stroke="var(--ink-jade)" strokeOpacity="0.35" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M122 410 Q158 374, 198 362 Q160 390, 122 410 Z" fill="var(--ink-jade)" opacity="0.32" />
        <path d="M116 470 Q76 442, 42 438 Q78 462, 116 470 Z" fill="var(--ink-jade)" opacity="0.28" />

        {/* 苍翠浓墨主干 */}
        <path d="M44 700 Q54 520, 74 285" stroke="var(--ink-charcoal)" strokeOpacity="0.58" strokeWidth="4.6" strokeLinecap="round" />
        <line x1="56" y1="490" x2="67" y2="492" stroke="var(--ink-charcoal)" strokeOpacity="0.78" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="65" y1="382" x2="76" y2="384" stroke="var(--ink-charcoal)" strokeOpacity="0.78" strokeWidth="2" strokeLinecap="round" />

        <path d="M70 340 Q114 304, 162 296 Q116 326, 70 340 Z" fill="var(--ink-jade)" opacity="0.68" />
        <path d="M72 344 Q122 332, 166 346 Q118 352, 72 344 Z" fill="var(--ink-indigo)" opacity="0.52" />
        <path d="M68 338 Q30 310, -4 312 Q32 332, 68 338 Z" fill="var(--ink-jade)" opacity="0.62" />
        <path d="M60 442 Q108 416, 152 418 Q106 440, 60 442 Z" fill="var(--ink-jade)" opacity="0.58" />
        <path d="M58 446 Q18 426, -12 434 Q24 448, 58 446 Z" fill="var(--ink-indigo)" opacity="0.46" />
      </g>

      {/* 随风轻摇的右侧翠绿竹梢 */}
      <g className="ink-anim-bamboo-r" filter="url(#ink-brush)">
        <path d="M1556 700 Q1542 530, 1520 310" stroke="var(--ink-indigo)" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round" />
        <path d="M1526 365 Q1482 330, 1434 324 Q1480 352, 1526 365 Z" fill="var(--ink-jade)" opacity="0.58" />
        <path d="M1524 370 Q1476 364, 1436 382 Q1482 384, 1524 370 Z" fill="var(--ink-indigo)" opacity="0.45" />
        <path d="M1536 458 Q1490 434, 1446 436 Q1492 456, 1536 458 Z" fill="var(--ink-jade)" opacity="0.48" />
      </g>

      {/* 随风缓缓飘落的朱砂红叶 / 花瓣 */}
      <g className="ink-anim-petal-1">
        <path d="M1440 210 Q1448 202, 1456 210 Q1448 218, 1440 210 Z" fill="var(--ink-seal)" opacity="0.72" />
      </g>
      <g className="ink-anim-petal-2">
        <path d="M260 240 Q268 232, 276 240 Q268 248, 260 240 Z" fill="var(--ink-seal)" opacity="0.65" />
      </g>
      <g className="ink-anim-petal-3">
        <path d="M1320 280 Q1327 273, 1334 280 Q1327 287, 1320 280 Z" fill="var(--ink-ochre)" opacity="0.72" />
      </g>
    </svg>
  );
}

/**
 * 2. 枯笔飞白墨韵分隔线
 */
export function InkBrushDivider({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 600 18" preserveAspectRatio="none" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <filter id="dry-brush" x="-2%" y="-40%" width="104%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06 0.4" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <path
        d="M4 9 C140 6, 320 12, 596 8"
        stroke="var(--ink-indigo)"
        strokeOpacity="0.28"
        strokeWidth="2.2"
        strokeLinecap="round"
        filter="url(#dry-brush)"
      />
    </svg>
  );
}

/**
 * 3. 四幅动态彩墨水墨小品画（用于工作流四卷）
 */
export function InkVignetteMist({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 280 116" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <filter id="iv-bleed-1" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="3" seed="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id="iv-m1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ink-indigo)" stopOpacity="0.42" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="iv-m2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ink-jade)" stopOpacity="0.58" />
          <stop offset="60%" stopColor="var(--ink-ochre)" stopOpacity="0.34" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="ink-anim-sun">
        <circle cx="216" cy="30" r="20" fill="var(--ink-gold)" opacity="0.24" />
        <circle cx="216" cy="30" r="11" fill="var(--ink-seal)" opacity="0.5" />
      </g>
      <g filter="url(#iv-bleed-1)">
        <path d="M-10 88 C36 38, 92 42, 138 66 C182 88, 224 30, 290 58 L290 120 L-10 120 Z" fill="url(#iv-m1)" />
        <path d="M-10 104 C44 64, 98 72, 152 94 C202 112, 238 62, 290 84 L290 120 L-10 120 Z" fill="url(#iv-m2)" />
      </g>
      <g className="ink-anim-bird-1" stroke="var(--ink-charcoal)" strokeOpacity="0.62" strokeWidth="1.25" strokeLinecap="round">
        <path d="M128 36 Q135 30, 141 35 Q147 30, 153 33" />
      </g>
      <rect x="20" y="18" width="11" height="11" rx="1" fill="var(--ink-seal)" opacity="0.86" />
    </svg>
  );
}

export function InkVignetteBamboo({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 280 116" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <filter id="iv-bleed-2" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <circle cx="144" cy="58" r="40" fill="var(--ink-gold)" opacity="0.18" />
      <g className="ink-anim-bamboo-l" filter="url(#iv-bleed-2)">
        <path d="M188 116 Q192 64, 202 8" stroke="var(--ink-indigo)" strokeOpacity="0.32" strokeWidth="2.6" />
        <path d="M198 38 Q228 24, 256 26 Q228 40, 198 38 Z" fill="var(--ink-indigo)" opacity="0.32" />
        <path d="M194 64 Q162 50, 138 54 Q164 66, 194 64 Z" fill="var(--ink-jade)" opacity="0.28" />

        <path d="M84 116 Q90 62, 102 6" stroke="var(--ink-jade)" strokeOpacity="0.72" strokeWidth="3.6" />
        <line x1="88" y1="68" x2="98" y2="70" stroke="var(--ink-charcoal)" strokeOpacity="0.75" strokeWidth="1.8" />
        <line x1="94" y1="34" x2="104" y2="36" stroke="var(--ink-charcoal)" strokeOpacity="0.75" strokeWidth="1.6" />

        <path d="M98 36 Q136 16, 174 16 Q138 36, 98 36 Z" fill="var(--ink-jade)" opacity="0.74" />
        <path d="M98 40 Q138 38, 168 52 Q132 50, 98 40 Z" fill="var(--ink-indigo)" opacity="0.56" />
        <path d="M96 36 Q64 20, 32 24 Q64 38, 96 36 Z" fill="var(--ink-jade)" opacity="0.65" />
        <path d="M92 70 Q128 56, 160 62 Q126 74, 92 70 Z" fill="var(--ink-jade)" opacity="0.6" />
        <path d="M90 72 Q58 60, 28 68 Q60 76, 90 72 Z" fill="var(--ink-indigo)" opacity="0.48" />
      </g>
      <rect x="236" y="82" width="11" height="11" rx="1" fill="var(--ink-seal)" opacity="0.86" />
    </svg>
  );
}

export function InkVignetteBoat({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 280 116" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <filter id="iv-bleed-3" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="3" seed="13" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g filter="url(#iv-bleed-3)">
        <path d="M-10 54 C42 28, 86 32, 134 54 Z" fill="var(--ink-indigo)" opacity="0.28" />
        <path d="M180 54 C216 32, 250 34, 290 54 Z" fill="var(--ink-jade)" opacity="0.34" />
      </g>
      <g transform="translate(116, 60)">
        <g className="ink-anim-boat">
          <path d="M0 16 Q32 28, 66 13 Q34 19, 0 16 Z" fill="var(--ink-indigo)" opacity="0.85" />
          <path d="M18 14 Q26 4, 34 14 Z" fill="var(--ink-seal)" opacity="0.82" />
          <path d="M22 14 L20 18 L32 18 L30 14 Z" fill="var(--ink-ochre)" opacity="0.8" />
          <path d="M32 13 Q48 4, 62 12" stroke="var(--ink-charcoal)" strokeOpacity="0.65" strokeWidth="1.1" />
        </g>
      </g>
      <path className="ink-anim-ripple" d="M40 90 C96 86, 174 94, 240 89" stroke="var(--ink-indigo)" strokeOpacity="0.34" strokeWidth="1.4" strokeLinecap="round" />
      <path className="ink-anim-ripple" d="M84 99 C126 96, 168 102, 212 98" stroke="var(--ink-jade)" strokeOpacity="0.26" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="24" y="20" width="11" height="11" rx="1" fill="var(--ink-seal)" opacity="0.86" />
    </svg>
  );
}

export function InkVignetteEnso({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 280 116" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <filter id="iv-enso" x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" seed="19" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id="enso-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--ink-indigo)" />
          <stop offset="55%" stopColor="var(--ink-jade)" />
          <stop offset="100%" stopColor="var(--ink-ochre)" />
        </linearGradient>
      </defs>
      <g className="ink-anim-sun" filter="url(#iv-enso)">
        <path
          d="M168 24 C146 14, 114 20, 102 44 C90 68, 104 94, 132 98 C160 102, 184 82, 182 54 C181 42, 176 34, 170 28"
          stroke="url(#enso-grad)"
          strokeOpacity="0.82"
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <path
          d="M172 30 C162 22, 146 18, 130 22"
          stroke="var(--ink-gold)"
          strokeOpacity="0.45"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </g>
      <rect x="134" y="52" width="12" height="12" rx="1" fill="var(--ink-seal)" opacity="0.88" />
    </svg>
  );
}

/**
 * 4. 侧栏立轴彩墨小品：《秋山松月立轴》（FAQ 左侧，风物动态摇曳）
 */
export function InkVerticalScroll({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 220 260" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <filter id="iv-vert" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="29" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="11" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id="iv-v1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ink-indigo)" stopOpacity="0.34" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="iv-v2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ink-jade)" stopOpacity="0.54" />
          <stop offset="58%" stopColor="var(--ink-ochre)" stopOpacity="0.32" />
          <stop offset="100%" stopColor="var(--ink-bg)" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect x="1" y="1" width="218" height="258" rx="4" stroke="var(--ink-line)" strokeWidth="1" fill="var(--ink-surface)" />

      {/* 暖金清月 */}
      <g className="ink-anim-sun">
        <circle cx="152" cy="64" r="24" fill="var(--ink-gold)" opacity="0.22" />
        <circle cx="152" cy="64" r="13" fill="var(--ink-seal)" opacity="0.45" />
      </g>

      {/* 彩墨远山 */}
      <g filter="url(#iv-vert)">
        <path d="M2 162 C46 118, 86 124, 128 152 C164 176, 192 132, 218 144 L218 258 L2 258 Z" fill="url(#iv-v1)" />
        <path d="M2 204 C56 164, 108 178, 162 208 C186 220, 204 196, 218 202 L218 258 L2 258 Z" fill="url(#iv-v2)" />
      </g>

      {/* 轻荡孤舟与微澜 */}
      <g transform="translate(74, 212)">
        <path className="ink-anim-boat" d="M0 14 Q20 22, 42 12 Q20 16, 0 14 Z" fill="var(--ink-indigo)" opacity="0.82" />
      </g>
      <path className="ink-anim-ripple" d="M46 238 C86 235, 134 241, 174 237" stroke="var(--ink-indigo)" strokeOpacity="0.28" strokeWidth="1.2" strokeLinecap="round" />

      {/* 左上朱砂印与极轻题跋线 */}
      <rect x="24" y="26" width="12" height="12" rx="1" fill="var(--ink-seal)" opacity="0.88" />
      <line x1="30" y1="48" x2="30" y2="96" stroke="var(--ink-indigo)" strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="2 4" />
    </svg>
  );
}

/**
 * 5. 底部金碧寒江夜读长卷：《月落青峰寒江图》
 */
export function InkNightScroll({ className, ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 1400 220"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <defs>
        <filter id="ink-night-bleed" x="-6%" y="-10%" width="112%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.014 0.028" numOctaves="4" seed="41" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id="night-m1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5ca6c2" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#0a1014" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="night-m2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#55b398" stopOpacity="0.3" />
          <stop offset="60%" stopColor="#dfa055" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#0a1014" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 描金圆月 */}
      <g className="ink-anim-sun">
        <circle cx="260" cy="66" r="38" fill="#f0c563" opacity="0.14" />
        <circle cx="260" cy="66" r="16" fill="#f6d88b" opacity="0.9" />
      </g>

      {/* 流动夜雾 */}
      <g className="ink-anim-cloud-1" opacity="0.2">
        <ellipse cx="640" cy="110" rx="220" ry="26" fill="#5ca6c2" />
      </g>

      {/* 金碧青绿夜山 */}
      <g filter="url(#ink-night-bleed)">
        <path
          d="M-40 162 C140 88, 300 105, 480 144 C660 184, 840 76, 1060 122 C1210 154, 1320 132, 1440 118 L1440 220 L-40 220 Z"
          fill="url(#night-m1)"
        />
        <path
          d="M-40 190 C180 132, 370 150, 560 176 C780 206, 980 124, 1210 158 C1310 172, 1380 162, 1440 152 L1440 220 L-40 220 Z"
          fill="url(#night-m2)"
        />
      </g>

      {/* 轻荡孤舟与金波倒影 */}
      <g transform="translate(948, 170)">
        <g className="ink-anim-boat">
          <path d="M0 14 Q30 23, 60 12 Q30 17, 0 14 Z" fill="#f0c563" opacity="0.72" />
          <path d="M18 12 Q25 4, 32 12 Z" fill="#e26354" opacity="0.82" />
        </g>
      </g>
      <line className="ink-anim-ripple" x1="234" y1="196" x2="286" y2="196" stroke="#f0c563" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
      <line className="ink-anim-ripple" x1="246" y1="205" x2="274" y2="205" stroke="#5ca6c2" strokeOpacity="0.3" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
