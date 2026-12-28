import type { useUI } from '@/i18n'
import { useId, type ReactNode } from 'react'

const paper = 'var(--sun)'
const ink = 'var(--ridge)'
const repeat = (count: number, draw: (i: number) => ReactNode) =>
  Array.from({ length: count }, (_, i) => <g key={i}>{draw(i)}</g>)

// 在 300 × 200 的局部画布上构图，细节留在右侧安全区。
export function plate(name: Parameters<ReturnType<typeof useUI>>[0], tint: string, glow: string, drawing: ReactNode) {
  return { name, tint, glow, art: <g transform="translate(247 14)">{drawing}</g> }
}

function Seal() {
  return (
    <g transform="translate(46 130)" fill="#b6412d">
      <rect width="17" height="22" rx="2" />
      <path fill="none" stroke="#f6e5bd" d="M3 4H8V8H4V17H7V12M11 3V18M14 4V14M9 7H15" />
    </g>
  )
}

function Blossom({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>
      {repeat(5, (i) => (
        <ellipse rx="5" ry="7" cy="-6" transform={'rotate(' + i * 72 + ')'} fill={i % 2 ? '#e76d6f' : '#c74152'} />
      ))}
      <circle r="3" fill="#ffda8d" />
    </g>
  )
}

function Leaf({ angle, color }: { angle: number; color: string }) {
  return (
    <g transform={'rotate(' + angle + ')'}>
      <path fill={color} d="M0 0Q-49 -28 0 -92Q44 -28 0 0" />
      <path opacity=".3" fill={paper} d="M0 0Q-49 -28 0 -92L-3 -29Z" />
      <path stroke={paper} strokeWidth=".8" fill="none" d="M0 0L0 -77M0 -23L15 -47M0 -40L-12 -59M0 -12L-13 -36" />
    </g>
  )
}

function Koi({ color }: { color: string }) {
  return (
    <>
      <path
        fill={color}
        opacity=".74"
        d="M22 3Q-24 -37 -14 -54Q-3 -42 35 -36M21 28Q-12 41 2 64L36 42M108 7Q142 -12 163 4L140 11Q143 26 162 37Q116 44 108 7"
      />
      <path fill="#fff3d8" d="M-8 -4C-2 -40 39 -26 65 -9Q99 13 124 2Q99 31 44 31Q-11 41 -8 -4" />
      <path
        fill={color}
        d="M4 -19Q21 -31 39 -14Q44 4 31 4T13 18Q-5 12 4 -19M55 -11Q73 -4 88 2L76 24 48 30Q38 21 53 17T55 -11M100 6L118 5 96 19Z"
      />
      <circle cx="2" cy="-6" r="3" />
      <circle cx="1" cy="9" r="3" />
    </>
  )
}

export const brush = [
  plate(
    'plate_bamboo',
    '#a6b6a3',
    '#f3edcd',
    <>
      <g stroke={ink} strokeLinecap="round">
        {repeat(6, (i) => (
          <path d={'M' + (210 - i * 11) + ' ' + (210 - i * 44) + 'l-10 -40'} strokeWidth={10 - i} />
        ))}
        {repeat(5, (i) => (
          <path opacity=".52" d={'M' + (190 + i * 19) + ' ' + (205 - i * 53) + 'l18 -49'} strokeWidth="6" />
        ))}
        <path fill="none" strokeWidth="2" d="M188 121Q134 68 48 76M172 51Q225 49 264 18M223 118Q235 89 312 72" />
      </g>
      {[
        [153, 92],
        [106, 77],
        [67, 75],
        [227, 40],
        [263, 87],
        [239, 104],
      ].map(([x, y]) => (
        <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
          <path
            d="M0 0Q-43 4 -60 46Q-51 25 0 0M0 0Q-29 -5 -50 -36Q-16 -26 0 0M0 0Q-4 19 -30 52Q-28 15 0 0"
            opacity=".82"
          />
        </g>
      ))}
      <Seal />
    </>,
  ),
  plate(
    'plate_plum',
    '#c6b9ad',
    '#f8ebdb',
    <>
      <path d="M310 199L249 168 223 129 179 109 149 69 101 55 56 21 105 51 155 64 188 104 221 115 216 64 225 29 222 70 233 118 251 150 310 173ZM202 122L146 114 80 139 37 127 83 135 140 108 182 111Z" />
      <path
        stroke={ink}
        fill="none"
        strokeWidth="2"
        d="M142 112L100 96 84 74M174 87L174 48 143 21M221 91L262 57 267 34"
      />
      {[
        [60, 25],
        [97, 51],
        [137, 60],
        [155, 74],
        [171, 52],
        [182, 94],
        [222, 64],
        [255, 63],
        [222, 32],
        [231, 121],
        [112, 125],
        [94, 137],
        [79, 74],
        [108, 94],
        [186, 112],
      ].map(([x, y], i) => (
        <Blossom key={i} x={x} y={y} scale={0.55 + (i % 4) * 0.24} />
      ))}
      <Seal />
    </>,
  ),
  plate(
    'plate_koi',
    '#5f9fa2',
    '#acd9bd',
    <>
      <g stroke={paper} fill="none" opacity=".7">
        {repeat(5, (i) => (
          <ellipse cx="156" cy="103" rx={65 + i * 19} ry={29 + i * 12} />
        ))}
      </g>
      <g transform="translate(84 91) rotate(-24)">
        <Koi color="#e95c34" />
      </g>
      <g transform="translate(238 115) rotate(159) scale(.86)">
        <Koi color="#2d4750" />
      </g>
      <path fill="#397769" d="M259 157L294 132A49 49 0 1 1 266 110ZM46 28L68 54A38 38 0 1 1 85 27Z" />
    </>,
  ),
]

export const pelican = plate(
  'plate_pelican',
  '#72bbce',
  '#f7bf87',
  <>
    <ellipse cx="152" cy="180" rx="124" ry="6" opacity=".16" />
    <path fill="none" stroke={paper} strokeLinecap="round" strokeWidth="3" d="M18 104H62M33 113H49M18 64H41M40 90H72" />
    {[85, 218].map((x) => (
      <g key={x} transform={'translate(' + x + ' 143)'}>
        <circle r="36" stroke="#273c50" strokeWidth="6" fill="none" />
        <circle r="32" stroke="#f8efd7" strokeWidth="2" fill="none" />
        {repeat(8, (i) => (
          <path d="M0 -31V31" stroke="#436473" opacity=".64" transform={'rotate(' + i * 22.5 + ')'} />
        ))}
        <circle r="5" fill="#253946" />
      </g>
    ))}
    <g strokeLinejoin="round" strokeLinecap="round" fill="none">
      <path
        d="M85 143L123 99 147 144H85L123 99 198 103 147 144 118 89M218 143L195 93"
        stroke="#be392a"
        strokeWidth="5"
      />
      <path d="M195 94L188 80 206 76M106 94H132" stroke="#223645" strokeWidth="6" />
      <path d="M130 83L174 102 167 124H183" stroke="#c87925" strokeWidth="7" />
      <circle cx="147" cy="144" r="11" stroke="#273c50" strokeWidth="4" />
      <path d="M163 125L132 161M121 161H144" stroke="#273c50" strokeWidth="4" />
    </g>
    <path
      fill="#fff9e6"
      stroke="#589098" strokeWidth="1.8"
      d="M121 94Q100 93 70 61Q101 57 120 59Q147 57 141 35C134 2 191 0 189 39L169 52Q179 94 121 94Z"
    />
    <path fill="#f9a030" d="M171 32Q211 30 274 53C260 82 194 68 171 43Z" />
    <path fill="#ffd067" d="M170 31Q214 29 274 53L171 43Z" />
    <path fill="none" stroke="#aa5329" strokeWidth="2" d="M174 43L272 53" />
    <circle cx="166" cy="30" r="6" fill="#1d3442" />
    <circle cx="168" cy="28" r="2" fill="white" />
    <path fill="#237884" d="M137 24Q141 -3 179 10L182 17 202 21Z" />
    <path fill="#d54331" d="M142 51L169 56 170 64 140 60Q78 23 42 52L56 35 39 30Q92 12 142 51" />
    <path fill="#a6c4c5" d="M144 66Q163 55 193 77L203 76Q190 97 144 78Z" />
    <path fill="#56818b" d="M131 67L69 58 91 72 80 74Q100 94 131 67Z" />
    <path fill="none" stroke="#e58a25" strokeWidth="7" strokeLinecap="round" d="M132 92L151 116 126 151 144 156" />
    <path fill="#ee9b24" d="M126 143L149 155 122 157Z" />
  </>,
)

export const nature = [
  plate(
    'plate_flower',
    '#50877b',
    '#ece4ac',
    <>
      {[-48, -19, 28, 66].map((a, i) => (
        <g key={a} transform={'translate(177 204) scale(1.58)'}>
          <Leaf angle={a} color={['#276858', '#18453a', '#3b8361', '#235547'][i]} />
        </g>
      ))}
      <path stroke="#345840" strokeWidth="6" fill="none" d="M178 207Q184 143 153 80" />
      <path fill="#ed741f" d="M166 90Q120 80 73 11Q144 44 166 90M163 86Q135 44 157 5Q177 61 163 86" />
      <path fill="#ffb020" d="M155 80Q109 82 61 52Q117 45 155 80" />
      <path fill="#453d8b" d="M156 85Q182 53 215 37L181 83Z" />
      <path fill="#a0393a" d="M97 83Q175 96 263 64Q185 119 142 100Z" />
    </>,
  ),
  plate(
    'plate_morpho',
    '#726f99',
    '#d7e6f5',
    <g transform="translate(160 107) rotate(-12)">
      {[-1, 1].map((side) => (
        <g key={side} transform={'scale(' + side + ' 1)'}>
          <path fill="#182745" d="M0 0C24 -54 126 -108 118 -58Q109 9 64 10C124 48 50 119 14 51Z" />
          <path fill="#398ee3" d="M7 -3Q59 -66 101 -65Q89 10 7 -3M8 5Q101 10 62 60Q28 86 8 5" />
          {repeat(7, (i) => (
            <path
              stroke="#193958"
              fill="none"
              strokeWidth="1.4"
              d={'M5 0Q48 -4 ' + (100 - i * 6) + ' ' + (-65 + i * 12) + 'M7 2L' + (72 - i * 8) + ' ' + (21 + i * 8)}
            />
          ))}
          {repeat(7, (i) => (
            <circle cx={109 - i * 3} cy={-61 + i * 9} r={2.6 - i * 0.15} fill="#d1f4ff" />
          ))}
          <path fill="#7dd5fa" opacity=".65" d="M7 -1L79 -48 46 -9ZM11 10L44 48 26 44Z" />
          <path fill="none" stroke={ink} strokeWidth="1.5" d="M0 -16Q8 -52 20 -61" />
        </g>
      ))}
      <ellipse rx="6" ry="38" fill="#152637" />
    </g>,
  ),
  plate(
    'plate_fungi',
    '#375e54',
    '#a2b870',
    <>
      {[
        [168, 192, 1],
        [77, 199, 0.54],
        [242, 207, 0.72],
      ].map(([x, y, s]) => (
        <g key={x} transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
          <path fill="#ffefd2" d="M-13 -94C-18 -54 -54 0 -14 0H14Q28 -4 8 -94Z" />
          <ellipse cy="-91" rx="81" ry="14" fill="#e2b683" />
          {repeat(15, (i) => (
            <path stroke="#925e40" opacity=".6" d={'M0 -99L' + (i * 10 - 70) + ' -80'} />
          ))}
          <path fill="#bd3d2d" d="M-82 -91C-49 -180 35 -200 82 -91Q-4 -103 -82 -91" />
          <path fill="#f06139" d="M-77 -94Q-21 -191 36 -142Q-10 -154 -36 -98Z" />
          {repeat(13, (i) => (
            <ellipse
              fill="#fef0ca"
              cx={i * 9 - 54}
              cy={-108 - Math.sin(i * 0.25) * (12 + (i % 3) * 12)}
              rx={3 + (i % 4)}
              ry={2 + (i % 3)}
            />
          ))}
        </g>
      ))}
      {repeat(34, (i) => (
        <path
          opacity=".65"
          d={'M' + (30 + 8 * i) + ' 210q-8 -24 ' + (i % 2 ? 16 : -12) + ' ' + (-20 - (i % 6) * 7) + 'Z'}
        />
      ))}
    </>,
  ),
  plate(
    'plate_ginkgo',
    '#85948b',
    '#f6dec1',
    <>
      {[
        [119, 170, -28, 1.1],
        [167, 170, 32, 1.32],
        [247, 217, -19, 0.95],
      ].map(([x, y, a, k], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + k + ')'}>
          <path
            fill={['#ed9f27', '#f3c349', '#c96b25'][i]}
            d="M0 -42Q-48 -55 -65 -101Q-45 -124 -10 -121L-3 -98 3 -127Q43 -132 65 -104Q33 -55 0 -42"
          />
          <path stroke="#905b2d" strokeWidth="2" fill="none" d="M0 -45Q-4 0 19 43" />
          {repeat(25, (j) => (
            <path
              fill="none"
              stroke="#85501a"
              opacity=".4"
              strokeWidth=".8"
              d={'M0 -43Q' + (j * 4 - 48) + ' -78 ' + (j * 5 - 60) + ' ' + (-97 - Math.abs(Math.sin(j * 0.25)) * 18)}
            />
          ))}
        </g>
      ))}
    </>,
  ),
]

export const creatures = [
  plate(
    'plate_fox',
    '#c3b396',
    '#ffdfae',
    <g transform="translate(163 112)">
      {[-1, 1].map((s) => (
        <g key={s} transform={'scale(' + s + ' 1)'}>
          <path fill="#a53f1e" d="M0 -44L39 -49 86 -96 81 -21 108 12 53 39 0 72Z" />
          <path fill="#452828" d="M53 -38L81 -81 73 -17Z" />
          <path fill="#ed752d" d="M0 -52L42 -47 101 11 41 12 0 66Z" />
          <path fill="#ffd8a8" d="M0 55L36 5 105 5 70 19 86 19 15 62 0 72Z" />
          <path fill="#f8a045" d="M0 -52L35 -31 0 46Z" />
          <path fill="#312326" d="M23 2L54 -10Q41 13 23 2M0 71L14 56 0 53Z" />
          <path fill="#fff4d3" d="M25 -8L35 -19 51 -14Z" />
        </g>
      ))}
    </g>,
  ),
  plate(
    'plate_cat',
    '#ed9f84',
    '#ffe6a4',
    <>
      <path fill="#f9d692" d="M64 194V91A91 91 0 0 1 246 91V194Z" />
      <path d="M150 0H157V190H150ZM58 89H251V95H58ZM0 180H300V200H0Z" opacity=".5" />
      <path
        fill="#252235"
        d="M104 183Q100 132 119 114Q97 104 102 79L98 42 127 61Q153 53 176 61L204 41 201 82Q209 111 184 124Q198 145 202 184Z"
      />
      <path fill="none" stroke="#252235" strokeWidth="14" strokeLinecap="round" d="M185 179Q250 194 242 138T262 96" />
      {[128, 174].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="88" rx="12" ry="7" fill="#d5dd74" />
          <ellipse cx={x} cy="87" rx="2" ry="7" />
        </g>
      ))}
      <path stroke="#eee1d3" opacity=".78" d="M131 105L75 95M131 110L74 115M169 105L227 95M169 110L227 115" />
      <path fill="#f2947b" d="M145 101H156L150 106Z" />
    </>,
  ),
  plate(
    'plate_hummingbird',
    '#6c9c91',
    '#eedbc6',
    <>
      <path fill="#326076" d="M146 113Q63 60 43 12Q117 32 164 109" />
      {repeat(8, (i) => (
        <path
          fill="none"
          stroke="#90c1be"
          d={'M157 111Q' + (64 + i * 6) + ' 64 ' + (48 + i * 10) + ' ' + (17 + i * 7)}
        />
      ))}
      <path fill="#174a55" d="M155 113Q105 56 128 3Q179 52 174 111M120 128L31 181 86 162 49 192 152 144Z" />
      <path fill="#12756a" d="M75 157Q97 104 166 86Q185 52 216 82L206 100Q176 148 131 143Z" />
      <path fill="#f9eee0" d="M119 144Q159 127 182 96L206 102Q181 146 119 144Z" />
      <path fill="#c53650" d="M180 87L210 89Q209 118 183 122Z" />
      <path d="M207 79L284 65 211 87Z" />
      <circle cx="197" cy="80" r="4" fill="#10151c" />
      <Blossom x={285} y={62} scale={2.4} />
      <Blossom x={278} y={100} scale={1.25} />
    </>,
  ),
  plate(
    'plate_octopus',
    '#3b6382',
    '#7bbcc1',
    <>
      <g fill="none" stroke="#b94349" strokeLinecap="round" strokeWidth="13">
        {[-1, 1].map((s) => (
          <g key={s} transform={'translate(158 98) scale(' + s + ' 1)'}>
            <path d="M12 5C67 43 40 -44 89 -43S106 3 98 -19M27 13Q73 0 93 24T135 9M18 19C24 50 106 13 92 70Q86 86 73 66M10 12C-13 68 67 107 49 63" />
            <path
              stroke="#ffb384"
              strokeWidth="4"
              strokeDasharray="1 8"
              d="M24 11Q73 -2 93 22T135 7M15 23C23 54 103 18 88 70"
            />
          </g>
        ))}
      </g>
      <path fill="#e46152" d="M120 98C40 -3 266 -18 195 96Q204 128 158 136Q110 124 120 98" />
      <ellipse cx="145" cy="55" rx="14" ry="8" fill="#fa9475" />
      {[134, 180].map((x) => (
        <g key={x}>
          <circle cx={x} cy="92" r="11" fill={paper} />
          <ellipse cx={x} cy="92" rx="7" ry="3" />
        </g>
      ))}
    </>,
  ),
]

export const abstract = [
  plate(
    'plate_weave',
    '#423b69',
    '#323152',
    <>
      {repeat(64, (i) => (
        <path
          fill="none"
          stroke={['#ff9b67', '#ffce85', '#67e6cf', '#b5abff'][Math.floor(i / 16)]}
          strokeWidth="1.2"
          d={
            'M-189 ' +
            (42 + i * 2) +
            'C35 ' +
            (306 - i * 6) +
            ' 76 ' +
            (-178 + i * 7) +
            ' 165 ' +
            (90 + i * 0.7) +
            'S236 ' +
            (259 - i * 6) +
            ' 333 ' +
            (25 + i * 2)
          }
        />
      ))}
    </>,
  ),
  plate(
    'plate_study',
    '#fcdd9b',
    '#f5e8dc',
    <g transform="rotate(-17 160 96)">
      <path fill="#205bc6" d="M11 110H148V192H11Z" />
      <path fill="#f7b62c" d="M94 20H228V127H94Z" />
      <path fill="#d54329" d="M135 164L209 0 290 164Z" />
      <path fill="#181d2f" d="M51 25H73V181H51ZM93 67H263V78H93Z" />
      {repeat(9, (i) => (
        <rect fill="#fff3d6" x={158 + i * 11} y={103} width={4} height={98} />
      ))}
    </g>,
  ),
  plate(
    'plate_stairs',
    '#aaa6ee',
    '#f1c4da',
    <g transform="translate(55 31)">
      {repeat(12, (i) => (
        <g transform={'translate(' + i * 15 + ' ' + (105 - i * 10) + ')'}>
          <path fill="#fef2ce" d="M0 0L44 -23 60 -16 15 7Z" />
          <path fill="#514187" d="M0 0L15 7V55L0 47Z" />
          <path fill="#a35f9c" d="M15 7L60 -16V32L15 55Z" />
        </g>
      ))}
      <path fill="#463c7d" d="M44 56L134 101 180 78 90 33Z" />
      <path fill="#e5808a" d="M44 56L134 101V121L44 76Z" />
      <path fill="#fcda9e" d="M134 101L180 78V98L134 121Z" />
    </g>,
  ),
  plate(
    'plate_glass',
    '#373852',
    '#373852',
    <>
      {repeat(6, (y) =>
        repeat(12, (x) => (
          <g transform={'translate(' + (x * 35 - 89) + ' ' + (y * 41 - 18) + ')'} stroke="#22283b" strokeWidth="3">
            <path
              d="M0 0H35V41H0Z"
              fill={['#ea983b', '#51a2ad', '#c34658', '#2d4c73', '#e3c99d'][(x * x + 3 * y + x * y) % 5]}
            />
            <path
              d={(x + y) % 2 ? 'M0 0L35 41H0Z' : 'M35 0L0 41H35Z'}
              fill={['#254262', '#f2c061', '#cf543d', '#6fc4b5'][(y * y + x) % 4]}
            />
          </g>
        )),
      )}
    </>,
  ),
]

export const curious = [
  plate(
    'plate_cup',
    '#4b92a0',
    '#ffd094',
    <>
      <path fill="none" stroke="#fff2dd" strokeWidth="15" d="M214 117Q284 87 260 136Q246 156 206 155" />
      <path fill="#fff3dd" d="M67 98H225Q217 194 143 184Q74 183 67 98" />
      <ellipse cx="146" cy="98" rx="79" ry="16" fill="#17748e" />
      <path fill="#f07243" d="M106 89H186L172 103H116Z" />
      <path fill={paper} d="M143 86H108L143 28ZM149 86V39L175 86Z" />
      <path fill="none" stroke="#3e739c" strokeWidth="4" d="M73 123Q150 155 218 123M83 144Q150 177 209 144" />
      {repeat(3, (i) => (
        <path
          stroke={paper}
          strokeWidth="3"
          fill="none"
          transform={'translate(' + (182 + i * 14) + ' 71)'}
          d="M0 0C-17 -25 17 -26 0 -52"
        />
      ))}
    </>,
  ),
  plate(
    'plate_books',
    '#9183bc',
    '#f9d7b9',
    <>
      <path fill="#49325e" d="M20 124L124 85 264 110 156 164Z" />
      <path fill="#fff1ca" d="M27 123L157 157 261 108V142L157 188 27 154Z" />
      <path fill="#b84b42" d="M20 120L157 151 267 104V112L157 160 20 127ZM20 152L157 184 267 137V147L157 194 20 161Z" />
      <path fill="#53886c" d="M20 120L134 75 267 104 157 151Z" />
      <path fill="#fcdb94" d="M98 111V65H165V111Z" />
      <path fill="#ae493e" d="M85 66L130 25 176 66Z" />
      <path d="M123 111V83H141V111ZM188 119L211 51 234 119Z" />
      <path fill="#dfd6be" d="M123 111H141Q179 128 146 149L119 142Q173 130 123 111Z" />
    </>,
  ),
  plate(
    'plate_diver',
    '#1f758d',
    '#79cfbe',
    <>
      <path fill="#eda239" d="M142 215L153 80H202L214 215Z" />
      {repeat(5, (i) => (
        <ellipse fill="#784531" cx={161 + 27 * (i % 2)} cy={113 + i * 22} rx="10" ry="8" />
      ))}
      <path fill="#f7b754" d="M186 106L97 132 72 103 137 65 161 51 207 60 206 91Z" />
      <path d="M162 63L146 27 158 23 174 60ZM188 59L186 21 198 21 199 61Z" />
      <path fill="#eea045" d="M198 64Q250 28 235 60L201 78Z" />
      <ellipse cx="97" cy="111" rx="31" ry="21" fill="#f7dc99" />
      <circle cx="80" cy="105" r="4" />
      <rect x="118" y="59" width="75" height="40" rx="16" stroke="#163349" strokeWidth="7" fill="#69d1ea" />
      <path d="M193 72H219V84H193Z" />
      <path stroke="#fa6942" fill="none" strokeWidth="9" d="M93 130Q126 168 248 113V35" />
      <path d="M126 88L141 66H160L145 88Z" fill="#fff" opacity=".7" />
      {[0, 1, 2].map((i) => (
        <circle key={i} fill="none" stroke={paper} cx={65 - i * 12} cy={77 - i * 20} r={4 + i * 2} />
      ))}
    </>,
  ),
  plate(
    'plate_umbrellas',
    '#8b9dbf',
    '#ffd8cf',
    <>
      {repeat(32, (i) => (
        <path stroke={paper} strokeWidth="2" d={'M' + ((i * 47) % 300) + ' ' + ((i * i * 13) % 166) + 'l-5 12'} />
      ))}
      <path fill="none" stroke={ink} strokeWidth="6" d="M169 101V28Q169 1 146 15L143 24" />
      <path fill="#457549" d="M169 130Q94 123 72 42Q138 57 169 130M178 129Q221 30 277 31Q254 115 178 129" />
      <Blossom x={123} y={65} scale={1.85} />
      <Blossom x={200} y={57} scale={1.6} />
      <Blossom x={244} y={85} />
      <path fill="#dd4237" d="M50 106Q90 83 129 106Q170 83 210 106Q250 83 289 106C263 205 77 205 50 106" />
      <path fill="#ff9463" d="M129 106Q170 83 210 106Q198 191 170 179Q139 181 129 106" />
    </>,
  ),
]

function Pear() {
  const id = useId()
  return (
    <g transform="rotate(13 156 110)">
      <defs>
        <radialGradient id={id} cx=".31" cy=".32" r=".7">
          <stop stopColor="#fff5b2" />
          <stop offset=".32" stopColor="#e8d343" />
          <stop offset=".68" stopColor="#c2a52e" />
          <stop offset=".88" stopColor="#9e6727" />
          <stop offset="1" stopColor="#754325" />
        </radialGradient>
      </defs>
      <path fill="#654629" d="M151 57Q150 23 167 1L173 6Q152 38 160 56" />
      <path fill="#436940" d="M159 28Q110 -12 55 48Q109 72 159 28" />
      <path fill="none" stroke="#aab86a" d="M159 28Q106 26 55 48M111 32L84 28M105 33L79 49M130 29L108 52" />
      <path
        fill={'url(#' + id + ')'}
        d="M157 46C201 46 179 74 211 106C267 175 181 202 150 192C101 198 45 153 103 99C127 75 114 41 157 46"
      />
      {repeat(128, (i) => (
        <circle
          fill="#6c4712"
          opacity=".36"
          cx={153 + Math.sin(i * 8) * (29 + (i % 38))}
          cy={142 + Math.cos(i * 8) * (i % 42)}
          r=".93"
        />
      ))}
      <ellipse fill="#fffbe3" opacity=".27" transform="rotate(26 121 104)" cx="121" cy="104" rx="8" ry="22" />
    </g>
  )
}

function Marble() {
  const id = useId()
  return (
    <>
      <defs>
        <linearGradient id={id} x2=".85" y2=".3">
          <stop stopColor="#31364a" />
          <stop offset=".27" stopColor="#ede4d6" />
          <stop offset=".54" stopColor="#8392a6" />
          <stop offset=".78" stopColor="#fffdf1" />
          <stop offset="1" stopColor="#44495e" />
        </linearGradient>
      </defs>
      {repeat(46, (i) => (
        <ellipse
          fill="none"
          stroke={'url(#' + id + ')'}
          strokeWidth="4.7"
          cx="160"
          cy="102"
          rx="98"
          ry="29"
          transform={'rotate(' + (i * 3.9 - 90) + ' 160 102) skewX(' + Math.sin(i * 0.14) * 6 + ')'}
        />
      ))}
    </>
  )
}

export const studies = [
  plate(
    'plate_pear',
    '#5e665a',
    '#a28e72',
    <>
      <ellipse cx="156" cy="182" rx="112" ry="12" fill="#483528" opacity=".5" />
      <Pear />
    </>,
  ),
  plate('plate_chrome', '#454f71', '#19202c', <Marble />),
  plate(
    'plate_porcelain',
    '#7592ac',
    '#d2c8b7',
    <>
      <ellipse cx="165" cy="187" rx="96" ry="8" opacity=".36" />
      <path fill="#f4f2e5" d="M130 18H199Q182 62 213 80Q268 120 206 179V188H123V179Q64 121 117 80Q148 62 130 18" />
      <path
        fill="#364b71"
        opacity=".27"
        d="M187 19H199Q182 62 213 80Q268 120 206 179H181Q231 115 196 80Q176 62 187 19"
      />
      <ellipse cx="164" cy="18" rx="35" ry="6" fill="#0f4b84" />
      <g stroke="#235999" fill="none">
        <path
          strokeWidth="4"
          d="M135 32Q163 39 194 32M113 83Q165 99 217 83M109 164Q164 181 219 164M122 180Q165 188 207 180"
        />
        <path d="M138 41Q164 48 191 41M125 75Q165 89 204 75M103 155Q165 172 225 155" />
        {repeat(5, (i) => (
          <g
            transform={
              'translate(' +
              (105 + i * 30) +
              ' ' +
              (118 + Math.sin(i * 0.78) * 10) +
              ') scale(' +
              (i === 0 || i === 4 ? 0.6 : 1) +
              ')'
            }
          >
            {repeat(7, (j) => (
              <ellipse cy="-9" rx="3" ry="8" transform={'rotate(' + (j * 360) / 7 + ')'} />
            ))}
            <path d="M-15 28Q7 25 15 17T-10 -22" />
          </g>
        ))}
      </g>
      <ellipse fill="white" opacity=".58" transform="rotate(14 120 107)" cx="120" cy="107" rx="6" ry="21" />
    </>,
  ),
  plate(
    'plate_feather',
    '#55897a',
    '#ddd0aa',
    <g transform="translate(99 172) rotate(34)">
      {repeat(50, (i) => (
        <g transform={'translate(0 ' + -i * 3 + ')'}>
          <path
            stroke={i % 3 ? '#12625b' : '#278e88'}
            strokeWidth="3.6"
            fill="none"
            d={
              'M0 0q' +
              (-24 - (i % 6)) +
              ' -10 ' +
              (-12 - Math.sin(i * 0.063) * 35) +
              ' -46M0 0q23 -6 ' +
              (9 + Math.sin(i * 0.063) * 30) +
              ' -39'
            }
          />
          <path
            stroke="#b0d4a7"
            opacity=".54"
            strokeWidth=".7"
            fill="none"
            d={'M0 0l' + (-15 - (i % 7)) + ' -19M0 0l' + (13 + (i % 9)) + ' -15'}
          />
        </g>
      ))}
      <path fill="#fbebc0" d="M-2 32L0 -180 2 32Z" />
    </g>,
  ),
]
