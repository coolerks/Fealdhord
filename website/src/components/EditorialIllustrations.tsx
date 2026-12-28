import type { SVGProps } from 'react';

type ArtProps = SVGProps<SVGSVGElement>;

/**
 * 0. Hero 左右小品：《晨光入桌》
 * 左侧：窗格斜阳、半开的书页与热咖啡；右侧：叠放杂志、细框眼镜与蓝丝带书签
 */
export function HeroMorningSides({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 1320 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <defs>
        <linearGradient id="fh-hero-sun-l" x1="20" y1="30" x2="210" y2="270" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--fh-art-amber)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--fh-art-amber)" stopOpacity="0" />
        </linearGradient>
        <pattern id="fh-riso-dots-hero" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.85" fill="var(--fh-art-blue)" fillOpacity="0.18" />
        </pattern>
      </defs>

      {/* 左侧小品：晨光、书页与咖啡 */}
      <g opacity="0.88" className="fh-anim-float-slow">
        {/* 斜射窗光 */}
        <path d="M18 36 L 138 18 L 236 250 L 72 268 Z" fill="url(#fh-hero-sun-l)" />

        {/* 桌面底线与柔和套印投影 */}
        <ellipse cx="122" cy="264" rx="92" ry="8" fill="var(--fh-art-blue-soft)" opacity="0.7" />
        <line x1="22" y1="264" x2="228" y2="264" stroke="var(--fh-art-ink)" strokeOpacity="0.22" strokeWidth="1.2" strokeLinecap="round" />

        {/* 半开书本 */}
        <path
          d="M110 218 C 92 210, 62 210, 36 218 V 262 C 62 254, 92 254, 110 262 Z"
          fill="var(--fh-art-paper)"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M110 218 C 128 210, 152 210, 174 218 V 262 C 152 254, 128 254, 110 262 Z"
          fill="var(--fh-surface)"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* 书页排版线与高亮 */}
        <rect x="48" y="227" width="44" height="6" rx="2" fill="var(--fh-art-amber-soft)" />
        <line x1="48" y1="239" x2="96" y2="239" stroke="var(--fh-art-ink)" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="48" y1="247" x2="88" y2="247" stroke="var(--fh-art-ink)" strokeOpacity="0.24" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="122" y1="230" x2="160" y2="230" stroke="var(--fh-art-ink)" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="122" y1="239" x2="154" y2="239" stroke="var(--fh-art-ink)" strokeOpacity="0.24" strokeWidth="1.2" strokeLinecap="round" />
        {/* 折页蓝丝带书签 */}
        <path
          d="M110 218 V 274 L 115 268 L 120 274 V 258"
          fill="var(--fh-art-blue)"
          fillOpacity="0.25"
          stroke="var(--fh-art-blue)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />

        {/* 陶瓷咖啡杯 */}
        <path
          d="M180 228 H 212 V 249 C 212 257.3 205.3 264 197 264 H 195 C 186.7 264 180 257.3 180 249 V 228 Z"
          fill="var(--fh-art-paper)"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <rect x="180" y="236" width="32" height="9" fill="var(--fh-art-blue-soft)" />
        <path
          d="M212 233 H 219 C 222.5 233 225 235.8 225 239.2 C 225 242.6 222.5 245.4 219 245.4 H 212"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          className="fh-anim-steam"
          d="M191 221 C 188 214, 194 210, 191 203"
          stroke="var(--fh-art-amber)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          className="fh-anim-steam-delay"
          d="M201 222 C 198 215, 204 211, 201 204"
          stroke="var(--fh-art-amber)"
          strokeOpacity="0.7"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* 一枝细绿叶 */}
        <path d="M50 184 C 60 164, 72 152, 86 144" stroke="var(--fh-art-sage)" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M62 168 C 52 160, 54 150, 66 156 Z" fill="var(--fh-art-sage)" fillOpacity="0.28" stroke="var(--fh-art-sage)" strokeWidth="1.15" />
        <path d="M74 156 C 82 146, 92 150, 82 162 Z" fill="var(--fh-art-sage)" fillOpacity="0.22" stroke="var(--fh-art-sage)" strokeWidth="1.15" />
      </g>

      {/* 右侧小品：叠放杂志、眼镜与批注卡 */}
      <g opacity="0.88" className="fh-anim-float-slow-alt">
        {/* 孔版点纹光晕 */}
        <circle cx="1192" cy="184" r="56" fill="url(#fh-riso-dots-hero)" />
        <ellipse cx="1196" cy="252" rx="88" ry="8" fill="var(--fh-art-amber-soft)" opacity="0.8" />
        <line x1="1096" y1="252" x2="1294" y2="252" stroke="var(--fh-art-ink)" strokeOpacity="0.22" strokeWidth="1.2" strokeLinecap="round" />

        {/* 底层宽杂志 */}
        <rect
          x="1114"
          y="228"
          width="154"
          height="24"
          rx="4"
          fill="var(--fh-art-paper)"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.4"
        />
        <rect x="1126" y="235" width="32" height="10" rx="2" fill="var(--fh-art-blue-soft)" />
        <line x1="1168" y1="240" x2="1250" y2="240" stroke="var(--fh-art-ink)" strokeOpacity="0.3" strokeWidth="1.25" strokeLinecap="round" />

        {/* 中层刊物 */}
        <rect
          x="1128"
          y="206"
          width="130"
          height="22"
          rx="4"
          fill="var(--fh-art-blue-soft)"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.4"
        />
        <circle cx="1144" cy="217" r="3" fill="var(--fh-art-blue)" />
        <line x1="1156" y1="217" x2="1238" y2="217" stroke="var(--fh-art-ink)" strokeOpacity="0.4" strokeWidth="1.25" strokeLinecap="round" />

        {/* 顶层书本 + 探出书签 */}
        <rect
          x="1142"
          y="186"
          width="104"
          height="20"
          rx="4"
          fill="var(--fh-art-paper-2)"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.4"
        />
        <path
          d="M1214 186 V 164 L 1222 170 L 1230 164 V 186"
          fill="var(--fh-art-amber)"
          fillOpacity="0.32"
          stroke="var(--fh-art-amber)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />

        {/* 轻放在书顶的细框圆眼镜 */}
        <g transform="translate(1148, 166)">
          <circle cx="16" cy="14" r="10.5" fill="var(--fh-surface)" fillOpacity="0.7" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
          <circle cx="46" cy="14" r="10.5" fill="var(--fh-surface)" fillOpacity="0.7" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
          <path d="M26.5 13 C 29 10.5, 33 10.5, 35.5 13" stroke="var(--fh-art-ink)" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M5.5 12 L 1 9" stroke="var(--fh-art-ink)" strokeWidth="1.35" strokeLinecap="round" />
          <path d="M56.5 12 L 61 9" stroke="var(--fh-art-ink)" strokeWidth="1.35" strokeLinecap="round" />
        </g>

        {/* 轻飘的一张批注便签 */}
        <g transform="translate(1096, 134) rotate(-8)">
          <rect
            x="0"
            y="0"
            width="42"
            height="34"
            rx="4"
            fill="var(--fh-art-amber-soft)"
            stroke="var(--fh-art-amber)"
            strokeOpacity="0.75"
            strokeWidth="1.25"
          />
          <line x1="8" y1="12" x2="34" y2="12" stroke="var(--fh-art-ink)" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="8" y1="20" x2="26" y2="20" stroke="var(--fh-art-ink)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

/**
 * 1. 工作流 01：《清晨头版》— 窗格斜阳、折角日报、热茶与一枝绿意
 */
export function SpotTodayDesk({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 280 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <defs>
        <linearGradient id="fh-today-sun" x1="16" y1="10" x2="188" y2="142" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--fh-art-amber)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--fh-art-amber)" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* 背景柔和圆盘与晨光光束 */}
      <circle cx="88" cy="76" r="56" fill="var(--fh-art-amber-soft)" opacity="0.75" />
      <path d="M18 14 L 116 14 L 194 136 L 62 136 Z" fill="url(#fh-today-sun)" />

      {/* 左侧窗格剪影 */}
      <rect x="20" y="18" width="44" height="58" rx="4" stroke="var(--fh-art-ink)" strokeOpacity="0.22" strokeWidth="1.2" />
      <line x1="42" y1="18" x2="42" y2="76" stroke="var(--fh-art-ink)" strokeOpacity="0.18" strokeWidth="1.1" />
      <line x1="20" y1="47" x2="64" y2="47" stroke="var(--fh-art-ink)" strokeOpacity="0.18" strokeWidth="1.1" />

      {/* 桌面底线 */}
      <line x1="16" y1="136" x2="264" y2="136" stroke="var(--fh-art-ink)" strokeOpacity="0.25" strokeWidth="1.3" strokeLinecap="round" />

      {/* 晨报底部套印错位阴影 */}
      <path d="M62 40 H 158 L 174 56 V 136 H 62 Z" fill="var(--fh-art-blue-soft)" transform="translate(5, -4)" />

      {/* 折角晨报主体 */}
      <path
        d="M58 38 H 154 L 170 54 V 136 H 58 Z"
        fill="var(--fh-art-paper)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path
        d="M154 38 V 54 H 170"
        fill="var(--fh-art-amber-soft)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />

      {/* 报刊刊头 + 栏位 */}
      <rect x="70" y="50" width="72" height="14" rx="2.5" fill="var(--fh-art-blue)" fillOpacity="0.18" />
      <line x1="76" y1="57" x2="118" y2="57" stroke="var(--fh-art-blue)" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="70" y="72" width="42" height="32" rx="3" fill="var(--fh-art-amber-soft)" stroke="var(--fh-art-amber)" strokeOpacity="0.55" strokeWidth="1.15" />
      <line x1="120" y1="76" x2="156" y2="76" stroke="var(--fh-art-ink)" strokeOpacity="0.55" strokeWidth="1.35" strokeLinecap="round" />
      <line x1="120" y1="86" x2="152" y2="86" stroke="var(--fh-art-ink)" strokeOpacity="0.35" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="120" y1="96" x2="146" y2="96" stroke="var(--fh-art-ink)" strokeOpacity="0.35" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="70" y1="115" x2="154" y2="115" stroke="var(--fh-art-ink)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="70" y1="124" x2="136" y2="124" stroke="var(--fh-art-ink)" strokeOpacity="0.24" strokeWidth="1.2" strokeLinecap="round" />

      {/* 右侧热茶杯 */}
      <path
        d="M192 94 H 232 V 118 C 232 128 224 136 214 136 H 210 C 200 136 192 128 192 118 V 94 Z"
        fill="var(--fh-surface)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <rect x="192" y="103" width="40" height="10" fill="var(--fh-art-amber-soft)" />
      <path
        d="M232 100 H 241 C 245.5 100 249 103.5 249 108 C 249 112.5 245.5 116 241 116 H 232"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      {/* 极缓热气 */}
      <path className="fh-anim-steam" d="M205 85 C 201 77, 209 73, 205 64" stroke="var(--fh-art-amber)" strokeWidth="1.4" strokeLinecap="round" />
      <path className="fh-anim-steam-delay" d="M217 87 C 213 79, 221 75, 217 66" stroke="var(--fh-art-blue)" strokeOpacity="0.65" strokeWidth="1.35" strokeLinecap="round" />

      {/* 桌角一枝绿叶 */}
      <path d="M26 136 C 28 116, 36 104, 48 96" stroke="var(--fh-art-sage)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M32 118 C 20 112, 22 102, 34 108 Z" fill="var(--fh-art-sage)" fillOpacity="0.28" stroke="var(--fh-art-sage)" strokeWidth="1.2" />
      <path d="M40 108 C 48 96, 56 102, 46 113 Z" fill="var(--fh-art-sage)" fillOpacity="0.22" stroke="var(--fh-art-sage)" strokeWidth="1.2" />
    </svg>
  );
}

/**
 * 2. 工作流 02：《索引书架》— 书脊阵列、图书馆索引抽屉与发文分布卡片
 */
export function SpotOverviewCards({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 280 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="196" cy="74" r="54" fill="var(--fh-art-blue-soft)" opacity="0.7" />
      <line x1="16" y1="136" x2="264" y2="136" stroke="var(--fh-art-ink)" strokeOpacity="0.25" strokeWidth="1.3" strokeLinecap="round" />

      {/* 左侧高低错落的书脊 */}
      <rect x="28" y="48" width="22" height="88" rx="3" fill="var(--fh-art-paper)" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
      <rect x="33" y="60" width="12" height="16" rx="1.5" fill="var(--fh-art-amber-soft)" />
      <line x1="39" y1="86" x2="39" y2="118" stroke="var(--fh-art-ink)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />

      <rect x="50" y="34" width="24" height="102" rx="3" fill="var(--fh-art-blue-soft)" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
      <circle cx="62" cy="50" r="3.5" fill="var(--fh-art-blue)" />
      <line x1="56" y1="122" x2="68" y2="122" stroke="var(--fh-art-blue)" strokeWidth="1.6" strokeLinecap="round" />

      <rect x="74" y="60" width="20" height="76" rx="3" fill="var(--fh-art-paper-2)" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
      <rect x="78" y="72" width="12" height="8" rx="1.5" fill="var(--fh-art-sage)" fillOpacity="0.3" />

      {/* 右侧抽出的三层索引卡片 */}
      <rect x="122" y="28" width="126" height="80" rx="7" fill="var(--fh-art-paper-2)" stroke="var(--fh-art-ink)" strokeOpacity="0.4" strokeWidth="1.25" />
      <rect x="112" y="40" width="128" height="82" rx="7" fill="var(--fh-art-paper)" stroke="var(--fh-art-ink)" strokeOpacity="0.65" strokeWidth="1.3" />
      <rect x="102" y="52" width="136" height="84" rx="8" fill="var(--fh-surface)" stroke="var(--fh-art-ink)" strokeWidth="1.45" />

      {/* 卡片顶部标签 + 发文分布柱图 */}
      <rect x="116" y="64" width="40" height="9" rx="4.5" fill="var(--fh-art-blue)" fillOpacity="0.18" />
      <rect x="162" y="64" width="24" height="9" rx="4.5" fill="var(--fh-art-amber-soft)" />

      {/* 柱状图 */}
      <rect x="118" y="108" width="9" height="16" rx="2" fill="var(--fh-art-ink)" fillOpacity="0.16" />
      <rect x="131" y="98" width="9" height="26" rx="2" fill="var(--fh-art-ink)" fillOpacity="0.25" />
      <rect x="144" y="86" width="9" height="38" rx="2" fill="var(--fh-art-blue)" fillOpacity="0.78" />
      <rect x="157" y="102" width="9" height="22" rx="2" fill="var(--fh-art-amber)" fillOpacity="0.7" />
      <rect x="170" y="92" width="9" height="32" rx="2" fill="var(--fh-art-blue)" fillOpacity="0.45" />

      {/* 右侧摘要线条 */}
      <line x1="190" y1="90" x2="224" y2="90" stroke="var(--fh-art-ink)" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="190" y1="101" x2="218" y2="101" stroke="var(--fh-art-ink)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="190" y1="112" x2="222" y2="112" stroke="var(--fh-art-ink)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />

      {/* 右上角探出的折页书签 */}
      <path
        d="M214 52 V 32 H 230 V 52 L 222 45 Z"
        fill="var(--fh-art-amber)"
        fillOpacity="0.28"
        stroke="var(--fh-art-amber)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 3. 工作流 03：《双语案头》— 摊开的对照长卷、钢笔、双色划词高亮与便签
 */
export function SpotBilingualBook({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 280 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="136" cy="78" r="58" fill="var(--fh-art-amber-soft)" opacity="0.65" />
      <line x1="16" y1="136" x2="264" y2="136" stroke="var(--fh-art-ink)" strokeOpacity="0.25" strokeWidth="1.3" strokeLinecap="round" />

      {/* 书底厚度阴影 */}
      <path
        d="M138 40 C 110 30, 68 30, 34 38 V 126 C 68 118, 110 118, 138 128 C 166 118, 208 118, 242 126 V 38 C 208 30, 166 30, 138 40 Z"
        fill="var(--fh-art-blue-soft)"
        transform="translate(4, 5)"
      />

      {/* 左页（原文） */}
      <path
        d="M138 38 C 112 28, 70 28, 36 36 V 124 C 70 116, 112 116, 138 126 Z"
        fill="var(--fh-art-paper)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      {/* 右页（译文） */}
      <path
        d="M138 38 C 164 28, 206 28, 240 36 V 124 C 206 116, 164 116, 138 126 Z"
        fill="var(--fh-surface)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />

      {/* 左页文字 + 暖琥珀高亮 */}
      <line x1="52" y1="54" x2="118" y2="54" stroke="var(--fh-art-ink)" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="49" y="64" width="72" height="12" rx="3" fill="var(--fh-art-amber-soft)" />
      <line x1="52" y1="70" x2="116" y2="70" stroke="var(--fh-art-amber)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="52" y1="86" x2="114" y2="86" stroke="var(--fh-art-ink)" strokeOpacity="0.32" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="52" y1="98" x2="104" y2="98" stroke="var(--fh-art-ink)" strokeOpacity="0.28" strokeWidth="1.25" strokeLinecap="round" />

      {/* 右页译文 + 折页蓝对照高亮 */}
      <line x1="156" y1="54" x2="222" y2="54" stroke="var(--fh-art-ink)" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="153" y="64" width="70" height="12" rx="3" fill="var(--fh-art-blue-soft)" />
      <line x1="156" y1="70" x2="218" y2="70" stroke="var(--fh-art-blue)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="156" y1="86" x2="216" y2="86" stroke="var(--fh-art-ink)" strokeOpacity="0.32" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="156" y1="98" x2="202" y2="98" stroke="var(--fh-art-ink)" strokeOpacity="0.28" strokeWidth="1.25" strokeLinecap="round" />

      {/* 页边微翘批注贴纸 */}
      <path
        d="M240 58 H 256 V 78 H 240 Z"
        fill="var(--fh-art-amber)"
        fillOpacity="0.32"
        stroke="var(--fh-art-amber)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />

      {/* 书脊垂下的蓝丝带 */}
      <path
        d="M138 38 V 136 L 145 129 L 152 136 V 121"
        fill="var(--fh-art-blue)"
        fillOpacity="0.24"
        stroke="var(--fh-art-blue)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* 斜搁在右下角的钢笔 */}
      <g transform="translate(202, 86) rotate(-32)">
        <rect x="0" y="0" width="10" height="44" rx="5" fill="var(--fh-art-ink)" />
        <path d="M2 44 L 5 54 L 8 44 Z" fill="var(--fh-art-amber)" stroke="var(--fh-art-ink)" strokeWidth="1.1" strokeLinejoin="round" />
        <line x1="5" y1="8" x2="5" y2="20" stroke="var(--fh-art-amber)" strokeWidth="1.3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * 4. 工作流 04：《纸上灵感》— 书页上轻盈浮起的图表卡片、连线与柔光星灯
 */
export function SpotAiStudio({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 280 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="156" cy="68" r="56" fill="var(--fh-art-blue-soft)" opacity="0.65" />
      <line x1="16" y1="136" x2="264" y2="136" stroke="var(--fh-art-ink)" strokeOpacity="0.25" strokeWidth="1.3" strokeLinecap="round" />

      {/* 底层文章卡片 */}
      <rect x="30" y="54" width="114" height="82" rx="8" fill="var(--fh-art-paper)" stroke="var(--fh-art-ink)" strokeWidth="1.45" />
      <rect x="44" y="68" width="44" height="8" rx="3" fill="var(--fh-art-amber-soft)" />
      <line x1="44" y1="88" x2="124" y2="88" stroke="var(--fh-art-ink)" strokeOpacity="0.4" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="44" y1="99" x2="112" y2="99" stroke="var(--fh-art-ink)" strokeOpacity="0.3" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="44" y1="110" x2="118" y2="110" stroke="var(--fh-art-ink)" strokeOpacity="0.26" strokeWidth="1.25" strokeLinecap="round" />

      {/* 虚线连接弧 */}
      <path d="M110 54 C 122 36, 138 30, 152 34" stroke="var(--fh-art-blue)" strokeOpacity="0.6" strokeWidth="1.25" strokeDasharray="3 3" strokeLinecap="round" />

      {/* 悬浮的生成式 UI 图表卡 */}
      <g className="fh-anim-float-slow">
        <rect x="122" y="26" width="124" height="82" rx="10" fill="var(--fh-surface)" stroke="var(--fh-art-ink)" strokeWidth="1.45" />
        <rect x="134" y="38" width="38" height="7" rx="3.5" fill="var(--fh-art-blue-soft)" />
        <circle cx="228" cy="41.5" r="4" fill="var(--fh-art-amber)" fillOpacity="0.8" />

        {/* 柔光走势曲线 */}
        <path
          d="M138 86 L 160 72 L 182 78 L 206 58 L 230 64 V 94 H 138 Z"
          fill="var(--fh-art-blue-soft)"
          opacity="0.7"
        />
        <path
          d="M138 86 L 160 72 L 182 78 L 206 58 L 230 64"
          stroke="var(--fh-art-blue)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="160" cy="72" r="2.8" fill="var(--fh-surface)" stroke="var(--fh-art-blue)" strokeWidth="1.5" />
        <circle cx="206" cy="58" r="3.2" fill="var(--fh-art-blue)" />
      </g>

      {/* 左上方柔光星芒 */}
      <circle cx="72" cy="30" r="14" fill="var(--fh-art-amber-soft)" className="fh-anim-glow" />
      <path
        d="M72 19 C 72.7 25.5, 74.5 27.3, 81 28 C 74.5 28.7, 72.7 30.5, 72 37 C 71.3 30.5, 69.5 28.7, 63 28 C 69.5 27.3, 71.3 25.5, 72 19 Z"
        fill="var(--fh-art-amber)"
      />
    </svg>
  );
}

/**
 * 5. 数据主权 / 自托管 / S3 区块：《自有书库》
 * 中心本地书房基座，左接原生桌面，右接可选 S3 加密云与自托管浏览器
 */
export function OwnershipSanctuary({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 360 148"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* 柔和连线 */}
      <path d="M98 86 H 136" stroke="var(--fh-art-ink)" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M224 68 C 244 68, 250 48, 270 48" stroke="var(--fh-art-blue)" strokeOpacity="0.6" strokeWidth="1.35" strokeDasharray="3.5 3.5" strokeLinecap="round" />
      <path d="M224 96 C 244 96, 250 108, 270 108" stroke="var(--fh-art-amber)" strokeOpacity="0.75" strokeWidth="1.35" strokeDasharray="3.5 3.5" strokeLinecap="round" />

      {/* 左：原生桌面端 */}
      <g>
        <rect x="20" y="54" width="76" height="52" rx="7" fill="var(--fh-surface)" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
        <rect x="26" y="60" width="16" height="40" rx="3" fill="var(--fh-art-paper-2)" />
        <rect x="46" y="64" width="42" height="8" rx="2" fill="var(--fh-art-blue-soft)" />
        <line x1="46" y1="80" x2="84" y2="80" stroke="var(--fh-art-ink)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="46" y1="89" x2="76" y2="89" stroke="var(--fh-art-ink)" strokeOpacity="0.25" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="44" y1="114" x2="72" y2="114" stroke="var(--fh-art-ink)" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="58" y1="106" x2="58" y2="114" stroke="var(--fh-art-ink)" strokeWidth="1.5" />
      </g>

      {/* 中：温暖发光的本地书房 / 私有书库 */}
      <g>
        <ellipse cx="180" cy="126" rx="52" ry="7" fill="var(--fh-art-amber-soft)" />
        {/* 屋顶 */}
        <path
          d="M134 66 L 180 30 L 226 66 Z"
          fill="var(--fh-art-blue-soft)"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        {/* 书房主体 */}
        <rect
          x="142"
          y="66"
          width="76"
          height="58"
          rx="4"
          fill="var(--fh-art-paper)"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.45"
        />
        {/* 暖黄灯窗 */}
        <rect
          x="164"
          y="80"
          width="32"
          height="28"
          rx="4"
          fill="var(--fh-art-amber-soft)"
          stroke="var(--fh-art-amber)"
          strokeWidth="1.35"
        />
        <line x1="180" y1="80" x2="180" y2="108" stroke="var(--fh-art-amber)" strokeWidth="1.15" />
        <line x1="164" y1="94" x2="196" y2="94" stroke="var(--fh-art-amber)" strokeWidth="1.15" />
      </g>

      {/* 右上：可选自有 S3 加密云 */}
      <g className="fh-anim-float-slow">
        <path
          d="M282 64 H 332 C 339 64 344 59 344 52.5 C 344 46.5 339.5 41.5 333.5 41 C 331.5 32 323.5 26 314 26 C 304 26 296 33 294.5 42.5 C 287.5 43.5 282 49.5 282 56.5 V 64 Z"
          fill="var(--fh-surface)"
          stroke="var(--fh-art-ink)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* 加密小锁 */}
        <rect x="306" y="45" width="14" height="11" rx="2.5" fill="var(--fh-art-blue-soft)" stroke="var(--fh-art-blue)" strokeWidth="1.3" />
        <path d="M309 45 V 41.5 C 309 39.2 310.8 37.5 313 37.5 C 315.2 37.5 317 39.2 317 41.5 V 45" stroke="var(--fh-art-blue)" strokeWidth="1.3" strokeLinecap="round" />
      </g>

      {/* 右下：自托管浏览器窗口 */}
      <g>
        <rect x="272" y="84" width="72" height="48" rx="7" fill="var(--fh-surface)" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
        <line x1="272" y1="96" x2="344" y2="96" stroke="var(--fh-art-ink)" strokeOpacity="0.22" strokeWidth="1.15" />
        <circle cx="280" cy="90" r="1.8" fill="var(--fh-art-amber)" />
        <circle cx="286" cy="90" r="1.8" fill="var(--fh-art-sage)" />
        <circle cx="292" cy="90" r="1.8" fill="var(--fh-art-blue)" />
        <rect x="282" y="103" width="26" height="6" rx="2" fill="var(--fh-art-amber-soft)" />
        <line x1="282" y1="116" x2="330" y2="116" stroke="var(--fh-art-ink)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="282" y1="123" x2="318" y2="123" stroke="var(--fh-art-ink)" strokeOpacity="0.24" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * 6. FAQ 左侧主画：《夜灯细读》— 窗外弯月星光、暖黄台灯光锥、叠书与翻开的笔记本
 */
export function FaqReadingCorner({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 280 236"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <defs>
        <linearGradient id="fh-lamp-warm-cone" x1="152" y1="64" x2="152" y2="206" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--fh-art-amber)" stopOpacity="0.26" />
          <stop offset="100%" stopColor="var(--fh-art-amber)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 背景夜窗：细月与微星 */}
      <rect
        x="24"
        y="22"
        width="84"
        height="104"
        rx="8"
        fill="var(--fh-art-night-sky)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.4"
      />
      {/* 窗格十字 */}
      <line x1="66" y1="22" x2="66" y2="126" stroke="var(--fh-surface)" strokeOpacity="0.16" strokeWidth="1.15" />
      <line x1="24" y1="74" x2="108" y2="74" stroke="var(--fh-surface)" strokeOpacity="0.16" strokeWidth="1.15" />
      {/* 弯月 */}
      <path
        d="M52 40 C 44 42, 40 50, 43 58 C 46 65, 55 68, 62 64 C 54 64, 49 58, 49 50 C 49 46, 50 42, 52 40 Z"
        fill="var(--fh-art-amber)"
      />
      {/* 微星 */}
      <circle cx="84" cy="44" r="1.6" fill="#fef3c7" opacity="0.9" />
      <circle cx="92" cy="58" r="1.2" fill="#fef3c7" opacity="0.65" />
      <circle cx="44" cy="96" r="1.2" fill="#fef3c7" opacity="0.55" />
      <circle cx="88" cy="92" r="1.5" fill="#93c5fd" opacity="0.7" />

      {/* 暖黄台灯光锥 */}
      <path
        className="fh-anim-glow"
        d="M128 66 L 76 206 H 236 L 178 66 Z"
        fill="url(#fh-lamp-warm-cone)"
      />

      {/* 吊灯细杆与灯罩 */}
      <line x1="153" y1="6" x2="153" y2="38" stroke="var(--fh-art-ink)" strokeOpacity="0.6" strokeWidth="1.35" />
      <path
        d="M124 66 C 124 49, 137 38, 153 38 C 169 38, 182 49, 182 66 Z"
        fill="var(--fh-art-paper)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <ellipse
        cx="153"
        cy="66"
        rx="29"
        ry="5"
        fill="var(--fh-art-amber-soft)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.35"
      />

      {/* 桌面底线与暖光投影 */}
      <ellipse cx="148" cy="206" rx="116" ry="8" fill="var(--fh-art-amber-soft)" opacity="0.7" />
      <line x1="16" y1="206" x2="264" y2="206" stroke="var(--fh-art-ink)" strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />

      {/* 左侧叠放的三本书 */}
      <rect x="28" y="186" width="90" height="20" rx="3.5" fill="var(--fh-art-paper)" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
      <line x1="40" y1="196" x2="100" y2="196" stroke="var(--fh-art-ink)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />

      <rect x="38" y="168" width="76" height="18" rx="3.5" fill="var(--fh-art-blue-soft)" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
      <circle cx="50" cy="177" r="2.6" fill="var(--fh-art-blue)" />
      <line x1="60" y1="177" x2="100" y2="177" stroke="var(--fh-art-ink)" strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />

      <rect x="46" y="152" width="60" height="16" rx="3" fill="var(--fh-art-paper-2)" stroke="var(--fh-art-ink)" strokeWidth="1.4" />
      {/* 折页蓝书签 */}
      <path
        d="M86 152 V 136 L 92 141 L 98 136 V 152"
        fill="var(--fh-art-blue)"
        fillOpacity="0.28"
        stroke="var(--fh-art-blue)"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* 中右侧：微开的笔记本 */}
      <path
        d="M134 206 L 146 150 H 222 L 210 206 Z"
        fill="var(--fh-surface)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <rect x="158" y="161" width="28" height="6" rx="2" fill="var(--fh-art-amber-soft)" />
      <line x1="156" y1="174" x2="204" y2="174" stroke="var(--fh-art-ink)" strokeOpacity="0.45" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="154" y1="183" x2="198" y2="183" stroke="var(--fh-art-ink)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="152" y1="192" x2="186" y2="192" stroke="var(--fh-art-ink)" strokeOpacity="0.25" strokeWidth="1.2" strokeLinecap="round" />

      {/* 最右侧小温茶杯 */}
      <path
        d="M226 184 H 250 V 196 C 250 201.5 245.5 206 240 206 H 236 C 230.5 206 226 201.5 226 196 V 184 Z"
        fill="var(--fh-art-paper)"
        stroke="var(--fh-art-ink)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path d="M250 188 H 255 C 257.5 188 259.5 190 259.5 192.5 C 259.5 195 257.5 197 255 197 H 250" stroke="var(--fh-art-ink)" strokeWidth="1.35" strokeLinecap="round" />
      <path className="fh-anim-steam" d="M238 178 C 236 173, 240 170, 238 165" stroke="var(--fh-art-amber)" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}
