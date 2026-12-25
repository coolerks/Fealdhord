import type { SVGProps } from 'react';

type ArtProps = SVGProps<SVGSVGElement>;

/**
 * 1. 首屏左侧插画：翻开的书页化作山丘 + 衔着信笺的折纸鸟 + RSS 电波
 */
export function RisoHeroLeft({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 240 200" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <pattern id="riso-dots-hl" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill="var(--riso-blue)" opacity="0.28" />
        </pattern>
      </defs>

      <circle cx="62" cy="52" r="24" fill="var(--riso-yellow)" opacity="0.4" />
      <path
        d="M28 156 C58 118, 96 116, 126 146 C150 120, 186 122, 214 156 L214 176 L28 176 Z"
        fill="url(#riso-dots-hl)"
        transform="translate(5 5)"
      />
      <path
        d="M126 70 L168 48 L154 84 L126 70 Z"
        fill="var(--riso-blue)"
        opacity="0.22"
        transform="translate(4 4)"
      />
      <rect
        x="156"
        y="84"
        width="34"
        height="24"
        rx="3"
        fill="var(--riso-green)"
        opacity="0.24"
        transform="translate(4 4) rotate(-8 173 96)"
      />

      {/* RSS 电波弧线 */}
      <path
        d="M44 58 C44 42, 57 30, 72 30"
        stroke="var(--riso-ink)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray="3 4"
      />
      <path
        d="M52 58 C52 47, 61 38, 72 38"
        stroke="var(--riso-ink)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="66" cy="54" r="3.2" fill="var(--riso-ink)" />

      {/* 折纸小鸟 */}
      <path
        d="M96 76 L132 62 L172 44 L154 84 L124 88 L96 76 Z"
        stroke="var(--riso-ink)"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M132 62 L144 30 L158 58"
        stroke="var(--riso-ink)"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M124 88 L112 100 L106 80"
        stroke="var(--riso-ink)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line x1="132" y1="62" x2="154" y2="84" stroke="var(--riso-ink)" strokeWidth="1.4" />

      {/* 衔着的信笺小卡 */}
      <g transform="rotate(-8 173 96)">
        <rect
          x="156"
          y="84"
          width="34"
          height="24"
          rx="3"
          fill="var(--riso-surface)"
          stroke="var(--riso-ink)"
          strokeWidth="1.6"
        />
        <path
          d="M158 86 L173 97 L188 86"
          stroke="var(--riso-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* 翻开的书页化作丘陵 */}
      <path
        d="M22 156 C54 116, 94 114, 122 146 C148 118, 186 120, 218 156"
        stroke="var(--riso-ink)"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
      <path
        d="M34 166 C66 134, 96 134, 122 156 C148 134, 178 134, 206 166"
        stroke="var(--riso-ink)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <line x1="122" y1="146" x2="122" y2="176" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <path d="M16 176 L224 176" stroke="var(--riso-ink)" strokeWidth="1.75" strokeLinecap="round" />

      {/* 装饰星点与小草 */}
      <path d="M196 34 L196 44 M191 39 L201 39" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="96" cy="40" r="2.2" fill="var(--riso-blue)" />
      <circle cx="32" cy="112" r="2.5" fill="var(--riso-green)" opacity="0.6" />
    </svg>
  );
}

/**
 * 2. 首屏右侧插画：温暖阅读台灯 + 叠放书栈 + 热咖啡杯 + 盆栽小叶
 */
export function RisoHeroRight({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 240 200" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <pattern id="riso-dots-hr" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill="var(--riso-yellow)" opacity="0.52" />
        </pattern>
      </defs>

      <polygon points="118,76 160,76 196,174 84,174" fill="url(#riso-dots-hr)" />
      <polygon points="122,76 156,76 184,174 96,174" fill="var(--riso-yellow)" opacity="0.2" />

      <rect x="34" y="148" width="82" height="24" rx="4" fill="var(--riso-blue)" opacity="0.22" transform="translate(4 4)" />
      <rect x="46" y="126" width="68" height="20" rx="3" fill="var(--riso-green)" opacity="0.24" transform="translate(4 3)" />

      {/* 台灯 */}
      <path d="M188 174 L188 124 L152 68" stroke="var(--riso-ink)" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="188" cy="124" r="4" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <path d="M114 76 C118 52, 160 52, 164 76 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M168 174 L208 174" stroke="var(--riso-ink)" strokeWidth="2.4" strokeLinecap="round" />

      {/* 书栈 */}
      <rect x="34" y="148" width="82" height="24" rx="4" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.75" />
      <line x1="48" y1="156" x2="98" y2="156" stroke="var(--riso-ink)" strokeWidth="1.3" />
      <line x1="48" y1="163" x2="84" y2="163" stroke="var(--riso-ink)" strokeWidth="1.3" />

      <rect x="46" y="126" width="68" height="20" rx="3" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.75" />
      <path d="M94 126 L94 139 L99 135 L104 139 L104 126" fill="var(--riso-yellow)" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinejoin="round" />

      {/* 咖啡杯与热气 */}
      <path d="M62 96 L94 96 L91 124 C90 125, 66 125, 65 124 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M94 102 C104 102, 104 116, 92 116" stroke="var(--riso-ink)" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M71 86 C69 78, 76 74, 73 66" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M83 84 C81 76, 88 72, 85 64" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />

      {/* 右下角迷你小盆栽 */}
      <path d="M206 160 L218 160 L216 174 L208 174 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.5" />
      <path d="M212 160 C208 148, 200 146, 200 140 C206 140, 212 146, 212 154 C214 146, 220 142, 226 142 C226 150, 218 154, 212 160 Z" fill="var(--riso-green)" opacity="0.45" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinejoin="round" />

      <line x1="20" y1="174" x2="226" y2="174" stroke="var(--riso-ink)" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 3. 首屏窗口左上角停驻的折纸小鸟（增添趣味互动感）
 */
export function RisoCornerBird({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 92 64" fill="none" aria-hidden="true" className={className} {...props}>
      <path d="M24 44 L48 26 L76 18 L60 44 L36 48 Z" fill="var(--riso-yellow)" opacity="0.55" transform="translate(3 3)" />
      <path d="M14 48 L44 26 L76 16 L60 44 L34 48 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M44 26 L54 6 L64 26" fill="var(--riso-blue)" fillOpacity="0.22" stroke="var(--riso-ink)" strokeWidth="1.75" strokeLinejoin="round" />
      <line x1="44" y1="26" x2="60" y2="44" stroke="var(--riso-ink)" strokeWidth="1.4" />
      <circle cx="62" cy="24" r="1.6" fill="var(--riso-ink)" />
      <line x1="44" y1="48" x2="42" y2="58" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="52" y1="46" x2="54" y2="58" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 4. 工作流 01 · Today 每日阅读台（宽幅饱满场景画）
 */
export function RisoTodayArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 280 116" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <pattern id="riso-dots-t" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.05" fill="var(--riso-yellow)" opacity="0.55" />
        </pattern>
      </defs>

      {/* 晨光朝阳与斜射光晕 */}
      <circle cx="232" cy="30" r="20" fill="var(--riso-yellow)" opacity="0.48" />
      <path d="M180 10 L264 10 L264 98 L156 98 Z" fill="url(#riso-dots-t)" opacity="0.45" />
      <path d="M232 4 L232 10 M258 30 L264 30 M250 12 L254 8 M214 12 L210 8" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />

      {/* 左侧小绿植 */}
      <path d="M22 96 C18 76, 30 62, 40 54 C36 68, 34 80, 34 96" fill="var(--riso-green)" opacity="0.32" stroke="var(--riso-ink)" strokeWidth="1.45" strokeLinejoin="round" />
      <path d="M36 96 C42 78, 52 70, 62 66 C54 76, 48 86, 46 96" fill="var(--riso-green)" opacity="0.45" stroke="var(--riso-ink)" strokeWidth="1.45" strokeLinejoin="round" />

      {/* 中央展开的《折栈日报》 */}
      <rect x="64" y="24" width="96" height="72" rx="6" fill="var(--riso-blue)" opacity="0.16" transform="translate(4 4)" />
      <rect x="64" y="24" width="96" height="72" rx="6" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.65" />
      <line x1="74" y1="36" x2="150" y2="36" stroke="var(--riso-ink)" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="74" y1="42" x2="150" y2="42" stroke="var(--riso-ink)" strokeWidth="1" />
      <rect x="74" y="49" width="34" height="24" rx="2.5" fill="var(--riso-yellow)" opacity="0.48" stroke="var(--riso-ink)" strokeWidth="1.3" />
      <line x1="115" y1="53" x2="148" y2="53" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="115" y1="60" x2="144" y2="60" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="115" y1="67" x2="138" y2="67" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="74" y1="81" x2="148" y2="81" stroke="var(--riso-ink)" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="74" y1="88" x2="128" y2="88" stroke="var(--riso-ink)" strokeWidth="1.3" strokeLinecap="round" />

      {/* 右侧台历与小茶杯 */}
      <rect x="174" y="46" width="46" height="50" rx="5" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <line x1="174" y1="59" x2="220" y2="59" stroke="var(--riso-ink)" strokeWidth="1.4" />
      <line x1="186" y1="41" x2="186" y2="49" stroke="var(--riso-ink)" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="208" y1="41" x2="208" y2="49" stroke="var(--riso-ink)" strokeWidth="1.8" strokeLinecap="round" />
      <text x="197" y="82" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--riso-blue)" fontFamily="monospace">25</text>

      <path d="M232 74 L254 74 L252 96 L234 96 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.55" strokeLinejoin="round" />
      <path d="M254 79 C261 79, 261 89, 253 89" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M240 68 C239 63, 244 61, 242 56" stroke="var(--riso-ink)" strokeWidth="1.3" strokeLinecap="round" />

      {/* 飞过的小纸鸟 */}
      <path d="M180 28 L194 22 L206 18 L198 30 Z" fill="var(--riso-blue)" opacity="0.3" stroke="var(--riso-ink)" strokeWidth="1.3" strokeLinejoin="round" />

      <line x1="14" y1="96" x2="266" y2="96" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 5. 工作流 02 · 分类与订阅概览（宽幅图书馆索引与星图场景画）
 */
export function RisoCategoryArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 280 116" fill="none" aria-hidden="true" className={className} {...props}>
      {/* 左侧索引卡片柜 */}
      <rect x="24" y="44" width="102" height="52" rx="5" fill="var(--riso-green)" opacity="0.2" transform="translate(4 4)" />
      <path d="M32 44 L32 24 L62 24 L68 32 L118 32 L118 44" fill="var(--riso-yellow)" opacity="0.45" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M42 44 L42 32 L80 32 L86 38 L112 38 L112 44" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinejoin="round" />
      <rect x="24" y="44" width="102" height="52" rx="5" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.65" />
      <rect x="58" y="62" width="34" height="14" rx="2.5" fill="var(--riso-blue)" opacity="0.22" stroke="var(--riso-ink)" strokeWidth="1.4" />
      <line x1="66" y1="69" x2="84" y2="69" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinecap="round" />

      {/* 右侧专题星图连线卡片 */}
      <rect x="148" y="22" width="108" height="74" rx="6" fill="var(--riso-blue)" opacity="0.14" transform="translate(4 4)" />
      <rect x="148" y="22" width="108" height="74" rx="6" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <line x1="176" y1="48" x2="206" y2="38" stroke="var(--riso-ink)" strokeWidth="1.3" strokeDasharray="3 3" />
      <line x1="206" y1="38" x2="232" y2="54" stroke="var(--riso-ink)" strokeWidth="1.3" />
      <line x1="176" y1="48" x2="196" y2="74" stroke="var(--riso-ink)" strokeWidth="1.3" />
      <line x1="196" y1="74" x2="232" y2="54" stroke="var(--riso-ink)" strokeWidth="1.3" strokeDasharray="3 3" />
      <circle cx="176" cy="48" r="7" fill="var(--riso-yellow)" opacity="0.7" stroke="var(--riso-ink)" strokeWidth="1.5" />
      <circle cx="206" cy="38" r="6" fill="var(--riso-blue)" opacity="0.45" stroke="var(--riso-ink)" strokeWidth="1.5" />
      <circle cx="232" cy="54" r="8" fill="var(--riso-green)" opacity="0.45" stroke="var(--riso-ink)" strokeWidth="1.5" />
      <circle cx="196" cy="74" r="5.5" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.5" />

      <line x1="14" y1="96" x2="266" y2="96" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 6. 工作流 03 · 沉浸阅读与双语（宽幅双语对开书页 + 钢笔 + 放大镜）
 */
export function RisoReaderArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 280 116" fill="none" aria-hidden="true" className={className} {...props}>
      {/* 对开双语大书 */}
      <rect x="44" y="20" width="144" height="76" rx="5" fill="var(--riso-blue)" opacity="0.16" transform="translate(4 4)" />
      <rect x="44" y="20" width="144" height="76" rx="5" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.65" />
      <line x1="116" y1="20" x2="116" y2="96" stroke="var(--riso-ink)" strokeWidth="1.5" />

      {/* 左页英文 + 荧光黄划词 */}
      <rect x="56" y="42" width="46" height="9" rx="2" fill="var(--riso-yellow)" opacity="0.7" />
      <line x1="57" y1="34" x2="104" y2="34" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="57" y1="46" x2="100" y2="46" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="57" y1="58" x2="96" y2="58" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="57" y1="70" x2="102" y2="70" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="57" y1="82" x2="88" y2="82" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />

      {/* 右页中文对照 + 鼠尾草绿批注 */}
      <rect x="128" y="42" width="46" height="9" rx="2" fill="var(--riso-green)" opacity="0.35" />
      <line x1="129" y1="34" x2="176" y2="34" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="129" y1="46" x2="172" y2="46" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="129" y1="58" x2="168" y2="58" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="129" y1="70" x2="174" y2="70" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="129" y1="82" x2="158" y2="82" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />

      {/* 右侧放大镜与悬浮批注卡 */}
      <circle cx="222" cy="48" r="18" fill="var(--riso-yellow)" opacity="0.22" stroke="var(--riso-ink)" strokeWidth="1.75" />
      <line x1="235" y1="61" x2="252" y2="78" stroke="var(--riso-ink)" strokeWidth="3" strokeLinecap="round" />
      <path d="M214 44 L222 44 M214 51 L228 51" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />

      {/* 左侧书签 */}
      <path d="M24 38 L36 38 L36 86 L30 80 L24 86 Z" fill="var(--riso-blue)" opacity="0.28" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinejoin="round" />

      <line x1="14" y1="96" x2="266" y2="96" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 7. 工作流 04 · AI 与生成式 UI（宽幅图表卡 + 折纸星芒 + 纸飞机通知）
 */
export function RisoAIArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 280 116" fill="none" aria-hidden="true" className={className} {...props}>
      {/* 左侧柱状图 UI 卡片 */}
      <rect x="24" y="22" width="96" height="72" rx="6" fill="var(--riso-blue)" opacity="0.16" transform="translate(4 4)" />
      <rect x="24" y="22" width="96" height="72" rx="6" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <rect x="38" y="60" width="12" height="22" rx="2" fill="var(--riso-green)" opacity="0.65" stroke="var(--riso-ink)" strokeWidth="1.3" />
      <rect x="58" y="46" width="12" height="36" rx="2" fill="var(--riso-blue)" opacity="0.65" stroke="var(--riso-ink)" strokeWidth="1.3" />
      <rect x="78" y="34" width="12" height="48" rx="2" fill="var(--riso-yellow)" opacity="0.85" stroke="var(--riso-ink)" strokeWidth="1.3" />
      <rect x="98" y="52" width="12" height="30" rx="2" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.3" />

      {/* 中央发光星芒 */}
      <path
        d="M150 28 C152 42, 158 48, 172 50 C158 52, 152 58, 150 72 C148 58, 142 52, 128 50 C142 48, 148 42, 150 28 Z"
        fill="var(--riso-yellow)"
        opacity="0.72"
        stroke="var(--riso-ink)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="150" cy="84" r="3" fill="var(--riso-blue)" />

      {/* 右侧评分卡 + 通知纸飞机 */}
      <rect x="180" y="34" width="76" height="58" rx="6" fill="var(--riso-green)" opacity="0.18" transform="translate(4 4)" />
      <rect x="180" y="34" width="76" height="58" rx="6" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <circle cx="200" cy="54" r="9" fill="var(--riso-yellow)" opacity="0.5" stroke="var(--riso-ink)" strokeWidth="1.4" />
      <line x1="216" y1="50" x2="244" y2="50" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="216" y1="58" x2="238" y2="58" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="192" y="72" width="52" height="9" rx="4.5" fill="var(--riso-blue)" opacity="0.22" stroke="var(--riso-ink)" strokeWidth="1.3" />
      <path d="M226 14 L256 20 L238 30 L234 22 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinejoin="round" />

      <line x1="14" y1="96" x2="266" y2="96" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 8-11. 首屏 4 格特质卡迷你孔版插画
 */
export function RisoSpecSpeed({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 64 48" fill="none" aria-hidden="true" className={className} {...props}>
      <path d="M12 34 L54 12 L40 38 L28 30 Z" fill="var(--riso-blue)" opacity="0.22" transform="translate(3 3)" />
      <path d="M12 34 L54 12 L40 38 L28 30 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.55" strokeLinejoin="round" />
      <line x1="28" y1="30" x2="54" y2="12" stroke="var(--riso-ink)" strokeWidth="1.3" />
      <line x1="8" y1="22" x2="20" y2="16" stroke="var(--riso-ink)" strokeWidth="1.3" strokeLinecap="round" strokeDasharray="3 3" />
      <circle cx="14" cy="14" r="2.2" fill="var(--riso-yellow)" />
    </svg>
  );
}

export function RisoSpecLocal({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 64 48" fill="none" aria-hidden="true" className={className} {...props}>
      <rect x="16" y="20" width="32" height="22" rx="4" fill="var(--riso-green)" opacity="0.25" transform="translate(3 3)" />
      <path d="M23 20 L23 14 C23 9, 41 9, 41 14 L41 20" stroke="var(--riso-ink)" strokeWidth="1.7" strokeLinecap="round" />
      <rect x="16" y="20" width="32" height="22" rx="4" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <circle cx="32" cy="30" r="3" fill="var(--riso-yellow)" stroke="var(--riso-ink)" strokeWidth="1.4" />
      <line x1="32" y1="33" x2="32" y2="37" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function RisoSpecTheme({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 64 48" fill="none" aria-hidden="true" className={className} {...props}>
      <circle cx="24" cy="24" r="12" fill="var(--riso-yellow)" opacity="0.5" stroke="var(--riso-ink)" strokeWidth="1.4" />
      <circle cx="38" cy="20" r="11" fill="var(--riso-blue)" opacity="0.28" stroke="var(--riso-ink)" strokeWidth="1.4" />
      <circle cx="36" cy="31" r="10" fill="var(--riso-green)" opacity="0.32" stroke="var(--riso-ink)" strokeWidth="1.4" />
      <circle cx="32" cy="25" r="2.5" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.3" />
    </svg>
  );
}

export function RisoSpecBilingual({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 64 48" fill="none" aria-hidden="true" className={className} {...props}>
      <rect x="10" y="10" width="24" height="22" rx="4" fill="var(--riso-blue)" opacity="0.2" stroke="var(--riso-ink)" strokeWidth="1.5" />
      <rect x="28" y="18" width="26" height="22" rx="4" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.55" />
      <text x="22" y="25" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--riso-ink)" fontFamily="sans-serif">A</text>
      <text x="41" y="33" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--riso-blue)" fontFamily="sans-serif">文</text>
    </svg>
  );
}

/**
 * 12. 主题区插画：展开的色卡扇与印刷套色星点
 */
export function RisoThemeArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 180 116" fill="none" aria-hidden="true" className={className} {...props}>
      <g transform="rotate(-20 56 92)">
        <rect x="38" y="16" width="40" height="76" rx="5" fill="var(--riso-yellow)" opacity="0.48" stroke="var(--riso-ink)" strokeWidth="1.6" />
      </g>
      <g transform="rotate(4 56 92)">
        <rect x="42" y="14" width="40" height="76" rx="5" fill="var(--riso-green)" opacity="0.34" stroke="var(--riso-ink)" strokeWidth="1.6" />
      </g>
      <g transform="rotate(28 56 92)">
        <rect x="46" y="16" width="40" height="76" rx="5" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
        <rect x="52" y="22" width="28" height="28" rx="3" fill="var(--riso-blue)" opacity="0.72" />
        <line x1="52" y1="60" x2="74" y2="60" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="52" y1="68" x2="68" y2="68" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      </g>
      <circle cx="58" cy="84" r="4.5" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
      {/* 辅助画笔与星点 */}
      <path d="M138 78 L162 52 L168 58 L144 84 L136 86 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M144 22 L144 32 M139 27 L149 27" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="158" cy="36" r="3" fill="var(--riso-yellow)" />
    </svg>
  );
}

/**
 * 13. MCP 区插画：本地书库保险箱 + 连接桥梁
 */
export function RisoMcpArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 132 88" fill="none" aria-hidden="true" className={className} {...props}>
      <rect x="16" y="20" width="50" height="50" rx="8" fill="var(--riso-blue)" opacity="0.18" transform="translate(4 4)" />
      <rect x="16" y="20" width="50" height="50" rx="8" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <circle cx="41" cy="45" r="12" fill="var(--riso-yellow)" opacity="0.45" stroke="var(--riso-ink)" strokeWidth="1.5" />
      <circle cx="41" cy="45" r="3.5" fill="var(--riso-ink)" />
      <path d="M66 45 L94 45" stroke="var(--riso-ink)" strokeWidth="1.6" strokeDasharray="3 3" />
      <circle cx="104" cy="45" r="11" fill="var(--riso-green)" opacity="0.3" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <path d="M100 45 L103 48 L109 42" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * 14. 开源与数据主权卡片插画：自由飞出的书页 + 本地加密备份盒
 */
export function RisoOwnershipArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 132 88" fill="none" aria-hidden="true" className={className} {...props}>
      <rect x="22" y="34" width="56" height="38" rx="6" fill="var(--riso-green)" opacity="0.22" transform="translate(4 4)" />
      <rect x="22" y="34" width="56" height="38" rx="6" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <line x1="34" y1="50" x2="66" y2="50" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="34" y1="58" x2="54" y2="58" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinecap="round" />
      {/* 自由飞出的折纸页与盾牌 */}
      <path d="M74 26 L102 16 L92 38 L80 34 Z" fill="var(--riso-yellow)" opacity="0.55" stroke="var(--riso-ink)" strokeWidth="1.45" strokeLinejoin="round" />
      <path d="M98 46 L114 52 L114 63 C114 70, 106 75, 98 78 C90 75, 82 70, 82 63 L82 52 Z" fill="var(--riso-blue)" opacity="0.22" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M93 62 L97 66 L104 58" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * 15. AI 夸夸墙插画：复古小喇叭与飘出的彩色气泡
 */
export function RisoVoicesArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 160 88" fill="none" aria-hidden="true" className={className} {...props}>
      {/* 飘出的彩色气泡 */}
      <rect x="86" y="14" width="44" height="22" rx="11" fill="var(--riso-yellow)" opacity="0.5" stroke="var(--riso-ink)" strokeWidth="1.5" />
      <line x1="98" y1="25" x2="118" y2="25" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />

      <rect x="102" y="44" width="44" height="22" rx="11" fill="var(--riso-green)" opacity="0.32" stroke="var(--riso-ink)" strokeWidth="1.5" />
      <line x1="114" y1="55" x2="134" y2="55" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />

      {/* 复古扩音喇叭 */}
      <path d="M24 42 L66 26 L66 64 L24 48 Z" fill="var(--riso-blue)" opacity="0.24" transform="translate(3 3)" />
      <path d="M24 42 L66 26 L66 64 L24 48 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.65" strokeLinejoin="round" />
      <path d="M32 50 L36 68 L44 66 L40 52" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.55" strokeLinejoin="round" />
      <path d="M74 36 C78 40, 78 50, 74 54" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 16. FAQ 左侧大图插画：坐在书堆上戴眼镜看书的折纸小猫头鹰 + 问号气泡
 */
export function RisoFaqArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 240 168" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <pattern id="riso-dots-faq" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.05" fill="var(--riso-blue)" opacity="0.25" />
        </pattern>
      </defs>

      {/* 背景柔和圆盘 */}
      <circle cx="110" cy="78" r="56" fill="url(#riso-dots-faq)" />

      {/* 问号对话气泡 */}
      <rect x="148" y="18" width="54" height="38" rx="12" fill="var(--riso-yellow)" opacity="0.52" transform="translate(3 3)" />
      <rect x="148" y="18" width="54" height="38" rx="12" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.65" />
      <path d="M160 56 L154 66 L170 56" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinejoin="round" />
      <text x="175" y="44" textAnchor="middle" fontSize="22" fontWeight="800" fill="var(--riso-blue)" fontFamily="sans-serif">?</text>

      {/* 底部书堆 */}
      <rect x="34" y="128" width="144" height="22" rx="4" fill="var(--riso-green)" opacity="0.24" transform="translate(4 3)" />
      <rect x="34" y="128" width="144" height="22" rx="4" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.65" />
      <line x1="52" y1="139" x2="148" y2="139" stroke="var(--riso-ink)" strokeWidth="1.3" />

      <rect x="48" y="108" width="116" height="20" rx="4" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.65" />
      <path d="M138 108 L138 121 L143 117 L148 121 L148 108" fill="var(--riso-yellow)" stroke="var(--riso-ink)" strokeWidth="1.4" strokeLinejoin="round" />

      {/* 折纸小猫头鹰 */}
      <path d="M78 108 C74 82, 82 54, 106 54 C130 54, 138 82, 134 108 Z" fill="var(--riso-surface)" stroke="var(--riso-ink)" strokeWidth="1.75" strokeLinejoin="round" />
      {/* 耳羽 */}
      <path d="M84 62 L78 44 L94 56" fill="var(--riso-blue)" fillOpacity="0.22" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M128 62 L134 44 L118 56" fill="var(--riso-blue)" fillOpacity="0.22" stroke="var(--riso-ink)" strokeWidth="1.6" strokeLinejoin="round" />
      {/* 圆框眼镜 */}
      <circle cx="96" cy="76" r="8.5" fill="var(--riso-yellow)" fillOpacity="0.25" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <circle cx="116" cy="76" r="8.5" fill="var(--riso-yellow)" fillOpacity="0.25" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <line x1="104.5" y1="76" x2="107.5" y2="76" stroke="var(--riso-ink)" strokeWidth="1.6" />
      <circle cx="96" cy="76" r="2.2" fill="var(--riso-ink)" />
      <circle cx="116" cy="76" r="2.2" fill="var(--riso-ink)" />
      {/* 小喙 */}
      <polygon points="103,83 109,83 106,89" fill="var(--riso-yellow)" stroke="var(--riso-ink)" strokeWidth="1.3" strokeLinejoin="round" />
      {/* 翅膀 */}
      <path d="M79 86 C70 92, 70 102, 80 106" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M133 86 C142 92, 142 102, 132 106" stroke="var(--riso-ink)" strokeWidth="1.5" strokeLinecap="round" />

      <line x1="18" y1="150" x2="220" y2="150" stroke="var(--riso-ink)" strokeWidth="1.65" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 17. 页脚夜读区插画：深夜窗台暖灯、弯月与折纸鹤
 */
export function RisoNightLampArt({ className, ...props }: ArtProps) {
  return (
    <svg viewBox="0 0 220 130" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M48 28 C38 30, 32 40, 34 50 C36 60, 46 66, 56 62 C47 60, 42 52, 43 43 C44 36, 46 31, 48 28 Z"
        fill="#f6c453"
        opacity="0.88"
      />
      <circle cx="78" cy="26" r="1.8" fill="#edf1f7" opacity="0.8" />
      <circle cx="106" cy="18" r="1.4" fill="#608eff" opacity="0.9" />
      <circle cx="24" cy="64" r="1.5" fill="#edf1f7" opacity="0.6" />
      <path d="M168 24 L168 32 M164 28 L172 28" stroke="#f6c453" strokeWidth="1.4" strokeLinecap="round" />

      <rect x="116" y="42" width="70" height="68" rx="6" fill="#182236" stroke="#edf1f7" strokeWidth="1.5" opacity="0.92" />
      <polygon points="142,66 164,66 178,108 128,108" fill="#f6c453" opacity="0.24" />
      <path d="M138 66 C141 52, 165 52, 168 66 Z" fill="#f6c453" stroke="#edf1f7" strokeWidth="1.4" />
      <line x1="153" y1="42" x2="153" y2="54" stroke="#edf1f7" strokeWidth="1.4" />

      <path
        d="M52 104 L76 92 L98 84 L86 104 L68 108 Z"
        fill="#608eff"
        fillOpacity="0.32"
        stroke="#edf1f7"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M74 92 L82 72 L90 88" stroke="#edf1f7" strokeWidth="1.5" strokeLinejoin="round" />
      <line x1="18" y1="110" x2="204" y2="110" stroke="#edf1f7" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
