import type { SVGProps } from 'react';

type ArtProps = SVGProps<SVGSVGElement>;

/**
 * Hero 极淡折页弧线背景 — 呼应 App Icon 的叠页几何，低存在感不抢主体
 */
export function HeroFoldBackdrop({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 1200 460"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* 左侧轻盈折页线 */}
      <g opacity="0.5" className="fh-anim-float-slow">
        <path
          d="M-30 330 C 70 250, 170 215, 270 225"
          stroke="var(--fh-border-strong)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M-20 356 C 84 282, 184 252, 276 266"
          stroke="var(--fh-accent)"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M54 176 L 112 164 L 104 206 L 46 218 Z"
          stroke="var(--fh-border-strong)"
          strokeWidth="1.15"
          fill="var(--fh-accent)"
          fillOpacity="0.04"
          strokeLinejoin="round"
        />
      </g>

      {/* 右侧轻盈书签与折痕 */}
      <g opacity="0.5" className="fh-anim-float-slow-alt">
        <path
          d="M1230 160 C 1125 225, 1020 245, 925 232"
          stroke="var(--fh-border-strong)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M1220 192 C 1120 254, 1022 272, 932 260"
          stroke="var(--fh-accent)"
          strokeOpacity="0.2"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M1085 112 H 1124 V 164 L 1104.5 150 L 1085 164 Z"
          stroke="var(--fh-border-strong)"
          strokeWidth="1.15"
          fill="var(--fh-accent)"
          fillOpacity="0.05"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/**
 * 01 今日阅读台：晨光、一杯热茶与折起一角的晨报
 */
export function SpotTodayDesk({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 160 104"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* 桌面基准线 */}
      <line
        x1="12"
        y1="88"
        x2="148"
        y2="88"
        stroke="var(--fh-border-strong)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* 晨报主体 */}
      <path
        d="M24 24 H 88 L 100 36 V 88 H 24 Z"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* 折角 */}
      <path
        d="M88 24 V 36 H 100"
        fill="var(--fh-accent)"
        fillOpacity="0.14"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* 刊头淡蓝块 */}
      <rect
        x="34"
        y="34"
        width="44"
        height="10"
        rx="2"
        fill="var(--fh-accent)"
        fillOpacity="0.14"
      />
      <line x1="34" y1="53" x2="88" y2="53" stroke="var(--fh-ink-2)" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="34" y1="62" x2="80" y2="62" stroke="var(--fh-ink-2)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="34" y1="71" x2="86" y2="71" stroke="var(--fh-ink-2)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />

      {/* 右侧热茶杯 */}
      <path
        d="M112 60 H 136 V 76 C 136 82.6 130.6 88 124 88 C 117.4 88 112 82.6 112 76 V 60 Z"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M136 64 H 141 C 143.8 64 146 66.2 146 69 C 146 71.8 143.8 74 141 74 H 136"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* 极缓热气 */}
      <path
        className="fh-anim-steam"
        d="M120 53 C 118 48, 122 45, 120 40"
        stroke="var(--fh-accent)"
        strokeOpacity="0.55"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        className="fh-anim-steam-delay"
        d="M128 54 C 126 49, 130 46, 128 41"
        stroke="var(--fh-accent)"
        strokeOpacity="0.4"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 02 分类与订阅概览：错落叠放的索引卡片与书签标尺
 */
export function SpotOverviewCards({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 160 104"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <line
        x1="12"
        y1="88"
        x2="148"
        y2="88"
        stroke="var(--fh-border-strong)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* 后层卡片 */}
      <rect
        x="38"
        y="18"
        width="88"
        height="56"
        rx="5"
        fill="var(--fh-subtle)"
        stroke="var(--fh-border-strong)"
        strokeWidth="1.25"
      />
      {/* 中层卡片 */}
      <rect
        x="28"
        y="27"
        width="88"
        height="56"
        rx="5"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeOpacity="0.45"
        strokeWidth="1.25"
      />
      {/* 前层主卡片 */}
      <rect
        x="18"
        y="36"
        width="96"
        height="52"
        rx="6"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
      />
      {/* 卡片顶部标签 */}
      <rect
        x="28"
        y="46"
        width="26"
        height="6"
        rx="3"
        fill="var(--fh-accent)"
        fillOpacity="0.22"
      />
      {/* 发文分布小柱图 */}
      <rect x="28" y="69" width="6" height="9" rx="1.5" fill="var(--fh-ink-2)" fillOpacity="0.22" />
      <rect x="38" y="64" width="6" height="14" rx="1.5" fill="var(--fh-ink-2)" fillOpacity="0.32" />
      <rect x="48" y="58" width="6" height="20" rx="1.5" fill="var(--fh-accent)" fillOpacity="0.65" />
      <rect x="58" y="66" width="6" height="12" rx="1.5" fill="var(--fh-ink-2)" fillOpacity="0.28" />
      <rect x="68" y="61" width="6" height="17" rx="1.5" fill="var(--fh-accent)" fillOpacity="0.4" />
      {/* 右侧条目线 */}
      <line x1="84" y1="60" x2="104" y2="60" stroke="var(--fh-ink-2)" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="84" y1="68" x2="100" y2="68" stroke="var(--fh-ink-2)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="84" y1="76" x2="103" y2="76" stroke="var(--fh-ink-2)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />

      {/* 右上书签条 */}
      <path
        d="M126 30 H 140 V 60 L 133 54 L 126 60 Z"
        fill="var(--fh-accent)"
        fillOpacity="0.14"
        stroke="var(--fh-accent)"
        strokeOpacity="0.65"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 03 沉浸阅读与双语批注：摊开的左右双页书 + 淡蓝划词高亮
 */
export function SpotBilingualBook({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 160 104"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <line
        x1="12"
        y1="88"
        x2="148"
        y2="88"
        stroke="var(--fh-border-strong)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* 左页（原文） */}
      <path
        d="M80 28 C 66 22, 42 22, 22 26 V 80 C 42 76, 66 76, 80 82 Z"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* 右页（译文与批注） */}
      <path
        d="M80 28 C 94 22, 118 22, 138 26 V 80 C 118 76, 94 76, 80 82 Z"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />

      {/* 左页文字与荧光划词 */}
      <line x1="33" y1="38" x2="68" y2="38" stroke="var(--fh-ink-2)" strokeOpacity="0.4" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="31" y="45" width="38" height="8" rx="2" fill="var(--fh-accent)" fillOpacity="0.18" />
      <line x1="33" y1="49" x2="66" y2="49" stroke="var(--fh-accent)" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="33" y1="60" x2="64" y2="60" stroke="var(--fh-ink-2)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="33" y1="69" x2="56" y2="69" stroke="var(--fh-ink-2)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />

      {/* 右页对照文字 */}
      <line x1="91" y1="38" x2="126" y2="38" stroke="var(--fh-ink-2)" strokeOpacity="0.4" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="89" y="45" width="36" height="8" rx="2" fill="var(--fh-accent)" fillOpacity="0.14" />
      <line x1="91" y1="49" x2="122" y2="49" stroke="var(--fh-accent)" strokeOpacity="0.85" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="91" y1="60" x2="124" y2="60" stroke="var(--fh-ink-2)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="91" y1="69" x2="114" y2="69" stroke="var(--fh-ink-2)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />

      {/* 书脊丝带书签 */}
      <path
        d="M80 28 V 88 L 85 83 L 89 88 V 78"
        stroke="var(--fh-accent)"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 04 AI 助手与生成式 UI：书页之上浮起的卡片、图表与星芒
 */
export function SpotAiStudio({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 160 104"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <line
        x1="12"
        y1="88"
        x2="148"
        y2="88"
        stroke="var(--fh-border-strong)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* 底层文章页 */}
      <rect
        x="22"
        y="36"
        width="74"
        height="52"
        rx="6"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
      />
      <line x1="32" y1="49" x2="72" y2="49" stroke="var(--fh-ink-2)" strokeOpacity="0.4" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="32" y1="58" x2="64" y2="58" stroke="var(--fh-ink-2)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="32" y1="67" x2="68" y2="67" stroke="var(--fh-ink-2)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />

      {/* 浮起的生成式 UI 卡片 */}
      <g className="fh-anim-float-slow">
        <rect
          x="66"
          y="20"
          width="72"
          height="50"
          rx="8"
          fill="var(--fh-surface)"
          stroke="var(--fh-accent)"
          strokeOpacity="0.7"
          strokeWidth="1.35"
        />
        {/* 迷你折线走势 */}
        <path
          d="M77 54 L 91 44 L 104 49 L 124 34"
          stroke="var(--fh-accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="91" cy="44" r="2.2" fill="var(--fh-surface)" stroke="var(--fh-accent)" strokeWidth="1.3" />
        <circle cx="124" cy="34" r="2.5" fill="var(--fh-accent)" />
        <line x1="77" y1="60" x2="126" y2="60" stroke="var(--fh-border-strong)" strokeWidth="1" strokeLinecap="round" />
      </g>

      {/* 极简四芒星 */}
      <path
        d="M52 17 C 52.4 21, 54 22.6, 58 23 C 54 23.4, 52.4 25, 52 29 C 51.6 25, 50 23.4, 46 23 C 50 22.6, 51.6 21, 52 17 Z"
        fill="var(--fh-accent)"
        fillOpacity="0.7"
      />
    </svg>
  );
}

/**
 * FAQ 左侧主插画：书桌一隅（极简台灯、柔光、叠放书本与折页书签）
 */
export function FaqReadingCorner({ className = '', ...props }: ArtProps) {
  return (
    <svg
      viewBox="0 0 240 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <defs>
        <linearGradient id="fh-lamp-cone" x1="120" y1="54" x2="120" y2="178" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--fh-accent)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--fh-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 台灯柔光锥 */}
      <path
        className="fh-anim-glow"
        d="M102 58 L 54 176 H 196 L 144 58 Z"
        fill="url(#fh-lamp-cone)"
      />

      {/* 吊灯/台灯细杆与灯罩 */}
      <line
        x1="123"
        y1="8"
        x2="123"
        y2="34"
        stroke="var(--fh-ink-2)"
        strokeOpacity="0.55"
        strokeWidth="1.25"
      />
      <path
        d="M98 58 C 98 44, 109 34, 123 34 C 137 34, 148 44, 148 58 Z"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <ellipse
        cx="123"
        cy="58"
        rx="25"
        ry="4.5"
        fill="var(--fh-accent)"
        fillOpacity="0.14"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.3"
      />

      {/* 桌面 */}
      <line
        x1="18"
        y1="178"
        x2="222"
        y2="178"
        stroke="var(--fh-border-strong)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* 左侧叠放的两本书 */}
      <rect
        x="38"
        y="160"
        width="74"
        height="18"
        rx="3"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
      />
      <line x1="48" y1="169" x2="96" y2="169" stroke="var(--fh-border-strong)" strokeWidth="1.2" strokeLinecap="round" />

      <rect
        x="46"
        y="144"
        width="64"
        height="16"
        rx="3"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
      />
      {/* 书脊蓝点 */}
      <circle cx="56" cy="152" r="2.2" fill="var(--fh-accent)" fillOpacity="0.7" />
      <line x1="64" y1="152" x2="98" y2="152" stroke="var(--fh-border-strong)" strokeWidth="1.2" strokeLinecap="round" />

      {/* 书顶探出的书签 */}
      <path
        d="M92 144 V 131 L 97 135 L 102 131 V 144"
        fill="var(--fh-accent)"
        fillOpacity="0.18"
        stroke="var(--fh-accent)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />

      {/* 右侧微开的笔记本/平板 */}
      <path
        d="M126 178 L 138 128 H 204 L 192 178 Z"
        fill="var(--fh-surface)"
        stroke="var(--fh-ink-2)"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* 屏幕内极简排版线条 */}
      <rect x="148" y="138" width="24" height="5" rx="2" fill="var(--fh-accent)" fillOpacity="0.24" />
      <line x1="146" y1="150" x2="188" y2="150" stroke="var(--fh-ink-2)" strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="144" y1="158" x2="184" y2="158" stroke="var(--fh-ink-2)" strokeOpacity="0.28" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="142" y1="166" x2="174" y2="166" stroke="var(--fh-ink-2)" strokeOpacity="0.28" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
