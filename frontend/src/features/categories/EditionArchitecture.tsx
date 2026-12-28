import { plate } from './EditionArt'

const ink = 'var(--ridge)'
const paper = 'var(--sun)'
const tile = '#233747'
const red = '#a33728'
const gold = '#f5bd59'
const row = (n: number) => Array.from({ length: n }, (_, i) => i)

function Mist() {
  return (
    <>
      <path opacity=".22" d="M-200 101L8 73 40 94 92 52 147 103 199 70 232 90 279 45 324 97V200H-200Z" />
      <path opacity=".33" d="M-100 86Q-28 41 74 125T322 81V200H-100Z" />
      <path fill={paper} opacity=".38" d="M-80 105Q13 99 179 141L-100 117ZM112 110L340 79V108Z" />
    </>
  )
}

function Lake() {
  return (
    <g>
      <path fill={paper} opacity=".43" d="M-100 147H320V222H-100Z" />
      {row(22).map((i) => (
        <path
          key={i}
          opacity=".38"
          stroke={i % 2 ? ink : paper}
          strokeWidth="2"
          d={'M' + (((i * 59) % 342) - 35) + ' ' + (151 + ((i * 13) % 48)) + 'h' + (((i * 37) % 53) + 11)}
        />
      ))}
    </g>
  )
}

function Grove({ y, color = '#405e56' }: { y: number; color?: string }) {
  return (
    <g fill={color} transform={`translate(0 ${y})`}>
      {row(19).map((i) => (
        <path
          key={i}
          transform={`translate(${i * 20 - 50} 0) scale(1 ${0.34 + ((i * 37) % 19) / 21})`}
          d="M-24 0v-16q-8 -6 2 -10q-4 -10 7 -9q-2 -9 8 -8q7 -13 15 -2q14 -3 12 10q12 5 3 13L26 0Z"
        />
      ))}
    </g>
  )
}
function Ripples({ x, y, w, color }: { x: number; y: number; w: number; color: string }) {
  return (
    <g fill={color} opacity=".38">
      {row(12).map((i) => (
        <rect
          key={i}
          x={x + ((i * 17) % 23)}
          y={y + 3.5 * i}
          height={3 - i * 0.17}
          width={w - i * 3 - ((i * 13) % 26)}
        />
      ))}
    </g>
  )
}
// 檐口以中轴为原点，屋面、瓦垄和檐下彩画分别绘制。
const ochre = '#dd8c23'
const jade = '#227568'
function Eaves({
  x = 158,
  y,
  w,
  h,
  color = ochre,
  edge = gold,
  top = 0,
  flare = 11,
}: {
  x?: number
  y: number
  w: number
  h: number
  color?: string
  edge?: string
  top?: number
  flare?: number
}) {
  const wing = w / 2
  const d = `M${-wing} ${-flare}Q${-wing * 0.76} 1 ${-top} ${-h}H${top}Q${wing * 0.76} 1 ${wing} ${-flare}L${wing - 5} -1Q0 7 ${5 - wing} -1Z`
  return (
    <g transform={`translate(${x} ${y})`}>
      <path fill={tile} d={`M${-wing + 5} -2L${-wing * 0.72} 6H${wing * 0.72}L${wing - 5} -2Z`} />
      <path fill={color} d={d} />
      <path opacity=".23" d={`M${top} ${-h}Q${wing * 0.76} 1 ${wing} ${-flare}L${wing - 5} -1L${wing * 0.54} 2Z`} />
      {row(15).map((i) => {
        const n = (i - 7) / 7
        return (
          <path
            key={i}
            stroke={paper}
            strokeWidth=".8"
            opacity=".44"
            fill="none"
            d={`M${n * (top + 2)} ${-h + 1}Q${n * wing * 0.48} -3 ${n * wing * 0.68} 0`}
          />
        )
      })}
      <path
        stroke={edge}
        strokeWidth="2"
        fill="none"
        d={`M${-wing - 1} ${-flare - 4}L${-wing + 4} -2Q0 6 ${wing - 4} -2L${wing + 1} ${-flare - 4}`}
      />
      {top > 0 && <path stroke={edge} strokeWidth="2.4" fill="none" d={`M${-top - 4} ${-h - 3}l4 3H${top}l4 -3`} />}
    </g>
  )
}

function Bays({
  x = 158,
  y,
  w,
  h,
  n = 5,
  frame = red,
  panes = '#ffd897',
}: {
  x?: number
  y: number
  w: number
  h: number
  n?: number
  frame?: string
  panes?: string
}) {
  const bay = w / n
  return (
    <g transform={`translate(${x - w / 2} ${y})`}>
      <rect width={w} height={h} fill={frame} />
      {row(n).map((i) => (
        <g key={i} transform={`translate(${i * bay} 0)`}>
          <rect x={bay * 0.17} width={bay * 0.66} y={h * 0.19} height={h * 0.65} fill={panes} />
          <path stroke={frame} strokeWidth="1.2" d={`M${bay / 2} 2V${h}M0 ${h * 0.46}H${bay}`} />
          <rect x="1" width={bay - 2} height="3" fill={jade} />
        </g>
      ))}
      <rect width={w} height={h} opacity=".18" fill={tile} transform={`translate(${w * 0.8} 0) scale(.2 1)`} />
    </g>
  )
}

function Rail({ x = 158, y, w, color = red }: { x?: number; y: number; w: number; color?: string }) {
  return (
    <g transform={`translate(${x - w / 2} ${y})`}>
      <path stroke={color} strokeWidth="2" d={`M0 0H${w}M0 5H${w}`} />
      {row(13).map((i) => (
        <path key={i} stroke={color} strokeWidth="1.7" d={`M${(i * w) / 12} -2v9`} />
      ))}
      <path stroke={tile} strokeWidth="2.5" d={`M-3 7h${w + 6}`} />
    </g>
  )
}

function Finial({ x = 158, y }: { x?: number; y: number }) {
  return (
    <g fill={gold} transform={`translate(${x} ${y})`}>
      <path d="M-5 1L-2 -5 0 -16 2 -5 5 1Z" />
      <circle cy="-6" r="3.4" />
    </g>
  )
}

function Trees({ y = 172, color = '#235752' }: { y?: number; color?: string }) {
  return (
    <g fill={color}>
      {row(25).map((i) => (
        <ellipse key={i} cx={i * 14 - 16} cy={y + ((i * 37) % 14)} rx={11 + (i % 7)} ry={10 + ((i * 13) % 15)} />
      ))}
    </g>
  )
}

export const architecture = [
  plate(
    'plate_crane',
    '#cf887d',
    '#ffce7d',
    <>
      <Mist />
      <Lake />
      <path stroke={ink} strokeWidth="3" d="M-70 129H94M23 129V160M68 129V159" />
      <path d="M-130 212L35 182 73 163H265L309 183V212Z" />
      <Trees y={184} color="#843e32" />
      <path fill="#edd6a6" d="M74 161H242V170H74ZM110 170H206L227 190H89Z" />
      {row(5).map((i) => {
        const y = 45 + i * 24,
          w = 108 + i * 14
        return (
          <g key={i}>
            <Bays y={y + 1} w={w * 0.57} h={i === 4 ? 21 : 23} n={i === 4 ? 7 : 5} />
            {i < 4 && <Rail y={y + 15} w={w * 0.77} />}
            <Eaves y={y} w={w} h={i ? 10 : 26} top={i ? w * 0.25 : 0} flare={i ? 11 : 14} />
            {[-1, 1].map((side) => (
              <path
                key={side}
                stroke="#b4531f"
                strokeWidth="2.5"
                fill="none"
                d={`M${158 + side * w * 0.33} ${y - 10}q${-side * 6} 15 ${-side * 13} 14`}
              />
            ))}
          </g>
        )
      })}
      <Finial y={19} />
      <path fill={tile} d="M144 52H172V64H144Z" />
      <path stroke={gold} strokeWidth="4" strokeDasharray="4 3" d="M149 58H168" />
      <path fill={tile} d="M150 162V150a8 8 0 0 1 16 0V162Z" />
    </>,
  ),
  plate(
    'plate_penglai',
    '#87afc6',
    '#fee7bf',
    <>
      <path fill="#678ca0" opacity=".56" d="M-200 132Q-18 105 56 125L121 143H-200Z" />
      <Lake />
      <path fill="#754c40" d="M-20 217L31 179 48 175 67 139 110 122 279 107 330 201Z" />
      <path
        fill="#b56847"
        d="M39 179L67 135 300 107V163L276 160 260 181 222 174 206 185 174 182 145 198 101 184 84 189 73 176Z"
      />
      <path
        fill="#df9663"
        d="M48 168L64 140 118 122 95 148 71 151 61 165ZM121 132L175 118 164 135 141 142 105 171ZM199 126L269 115 224 130 216 145 179 151Z"
      />
      <path
        fill="#804735"
        d="M57 180L95 160 117 143 101 165 85 169 86 181ZM134 192L155 161 185 149 170 161 166 174ZM202 185L235 144 258 139 234 154 229 175Z"
      />
      <path
        fill="#4f5039"
        d="M60 143Q70 125 82 131Q97 121 113 128L142 122 161 127 122 130 93 140ZM182 126Q195 111 216 119Q238 100 258 117L302 110V127L252 121Z"
      />
      <path stroke={paper} strokeWidth="3" fill="none" d="M-28 184q19 -10 41 0q16 -18 31 -5l26 2M-13 193h68m12 0h23" />
      <g transform="translate(121 0)">
        <Grove y={119} color="#56684c" />
      </g>
      <path fill="#f5e3bd" d="M63 107L129 95H313V121L125 126 63 142Z" />
      <path fill="#a89378" d="M63 107L129 95V126L63 142Z" />
      {row(20).map((i) => (
        <path
          key={i}
          fill={i < 6 ? '#a89378' : '#f5e3bd'}
          d={`M${63 + i * 12} ${Math.max(88, 101 - i * 2.2)}h8v10h-8Z`}
        />
      ))}
      <g transform="translate(2 0)">
        <path fill="#EEE1BD" d="M92 63H211V99H92Z" />
        <Bays x={151} y={68} w={101} h={31} panes="#432d29" n={7} />
        <path fill="#402f29" d="M102 42H201V68H102Z" />
        {row(7).map((i) => (
          <path key={i} stroke="#bf4f30" strokeWidth="4" d={`M${103 + 16 * i} 43v23`} />
        ))}
        <Rail x={151} y={61} w={121} />
        <Eaves x={151} y={78} w={161} h={10} top={56} color="#3f4a50" edge="#8f9890" flare={8} />
        <Eaves x={151} y={43} w={155} h={24} top={39} color="#38454d" edge="#87918b" flare={9} />
        <path fill="#202f36" stroke="#e4b971" d="M134 47h34v14h-34Z" />
        <text x="151" y="58" fontSize="10" textAnchor="middle" fill="#efc77b" fontFamily="serif">
          閣萊蓬
        </text>
      </g>
      <Bays x={260} y={83} w={53} h={22} panes="#462f29" />
      <Eaves x={260} y={83} w={88} h={18} top={21} color={tile} edge="#919284" flare={7} />
      <path stroke="#384957" strokeWidth="1.5" fill="none" d="M8 65q6 -1 11 5q4 -9 13 -9M32 51q5 0 8 4q3 -6 9 -6" />
    </>,
  ),
  plate(
    'plate_corner',
    '#869db7',
    '#ffdfbb',
    <>
      <Lake />
      <Grove y={131} color="#555358" />
      <g transform="translate(161 0)">
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1) skewY(-5)`}>
            <path fill={side === 1 ? '#753538' : '#b3513e'} d="M0 122H260V168H0Z" />
            <path fill={side === 1 ? '#55484b' : '#806862'} d="M0 152H260V170H0Z" />
            {row(4).map((i) => (
              <path key={i} stroke="#3e3541" opacity=".42" d={`M0 ${153 + i * 4}h260`} />
            ))}
            <path fill="#d0b69a" d="M0 118H260V126H0Z" />
            <path fill="#453c42" d="M0 123H260V126H0Z" />
            {row(15).map((i) => (
              <path key={i} fill="#c5a98a" d={`M${i * 15} 112h10v9h-10Z`} />
            ))}
            <Bays x={31} y={82} w={62} h={36} panes="#492833" />
            <path fill="#20494c" d="M0 93H66V98H0Z" />
          </g>
        ))}
      </g>
      <Bays x={161} y={41} w={74} h={44} panes="#553031" />
      <Eaves x={161} y={45} w={116} h={22} top={12} flare={12} />
      <Finial x={161} y={23} />
      <Eaves x={161} y={70} w={167} h={19} top={31} flare={15} />
      {[-1, 1].map((side) => (
        <g key={side}>
          <Eaves x={161 + side * 55} y={88} w={98} h={18} top={15} flare={15} />
          <Eaves x={161 + side * 39} y={66} w={59} h={15} top={10} flare={9} />
        </g>
      ))}
      <path fill="#723539" stroke={gold} strokeWidth="3" d="M134 70L161 45 188 70Z" />
      <path stroke="#f2af51" strokeWidth="2" fill="none" d="M146 67L161 53 176 67ZM156 64l5 -5 5 5Z" />
      <Eaves x={161} y={94} w={110} h={25} top={24} flare={13} />
      <Ripples x={44} y={172} w={231} color="#934b42" />
    </>,
  ),
  plate(
    'plate_harvest',
    '#629ec5',
    '#fbe2c6',
    <>
      <Grove y={164} color="#284744" />
      {row(3).map((i) => {
        const w = 123 - i * 16,
          y = 169 - i * 13
        return (
          <g key={i} transform={`translate(158 ${y})`}>
            <ellipse rx={w} ry="13" fill="#a09c99" />
            <ellipse cy="-5" rx={w} ry="13" fill="#ece2cd" />
            {row(33).map((j) => (
              <path
                key={j}
                stroke="#fff6df"
                strokeWidth="2.4"
                d={`M${w * Math.cos((j * Math.PI) / 32)} ${13 * Math.sin((j * Math.PI) / 32) - 15}v12`}
              />
            ))}
            <path stroke="#fff6df" strokeWidth="2" fill="none" d={`M${-w} -11a${w} 13 0 0 0 ${2 * w} 0`} />
          </g>
        )
      })}
      <path fill="#972d24" d="M93 100H223V139Q158 152 93 139Z" />
      {row(13).map((i) => (
        <g
          key={i}
          transform={`translate(${158 + 61 * Math.sin((i - 6) * 0.22)} ${113 + 5 * Math.cos((i - 6) * 0.22)}) scale(${Math.cos((i - 6) * 0.22)} 1)`}
        >
          <rect width="10" x="-5" height="24" fill="#53232a" stroke="#cf4930" />
          <path stroke="#db9357" strokeWidth=".7" d="M-4 6h8M-4 16h8M0 6v10" />
        </g>
      ))}
      {[2, 1, 0].map((i) => {
        const w = 51 + i * 16,
          t = i ? w - 23 : 0,
          h = i ? 14 : 29
        return (
          <g key={i} transform={`translate(158 ${49 + 26 * i})`}>
            <path fill="#103a52" d={`M${-w} 0h${2 * w}l-10 6v12Q0 32 ${10 - w} 18V6Z`} />
            <path stroke="#4da7a1" strokeWidth="4" fill="none" d={`M${9 - w} 11Q0 25 ${w - 9} 11`} />
            <path
              stroke="#ffce73"
              strokeWidth="2.5"
              strokeDasharray="2 4"
              fill="none"
              d={`M${9 - w} 11Q0 25 ${w - 9} 11`}
            />
            <path
              fill="#154885"
              d={`M${-w} 0Q${-t - 12} -6 ${-t} ${-h}H${t}Q${t + 12} -6 ${w} 0A${w} 9 0 0 1 ${-w} 0`}
            />
            {row(45).map((j) => {
              const a = ((j - 22) * Math.PI) / 44,
                k = Math.sin(a),
                c = Math.cos(a)
              return (
                <path
                  key={j}
                  fill="none"
                  stroke={j < 19 ? '#649dd2' : '#3369a6'}
                  strokeWidth="1"
                  d={`M${t * k} ${-h + (i ? 7 * c : 0)}Q${(t + 12) * k} ${-6 + 12 * c} ${w * k} ${9 * c}`}
                />
              )
            })}
            <path stroke="#83bad4" fill="none" strokeWidth="2" d={`M${-w} 0a${w} 9 0 0 0 ${2 * w} 0`} />
          </g>
        )
      })}
      <Finial y={21} />
      <rect x="150" y="60" width="16" height="34" fill="#152e61" stroke={gold} strokeWidth="1.5" />
      <text fontSize="9" x="158" y="70" textAnchor="middle" fill={gold}>
        祈
        <tspan x="158" dy="10">
          年
        </tspan>
        <tspan x="158" dy="10">
          殿
        </tspan>
      </text>
      <path fill="#c1b7ad" stroke="#fff5dc" strokeWidth="3" d="M142 147H174L196 188H120Z" />
      {row(11).map((i) => (
        <path key={i} stroke="#fef6e7" strokeWidth="1.7" d={`M${142 - 2 * i} ${148 + i * 3.8}h${32 + i * 4}`} />
      ))}
    </>,
  ),
  plate(
    'plate_incense',
    '#b58e69',
    '#ffe9af',
    <>
      <Mist />
      <path fill="#536746" d="M-130 201L-5 146 97 109 218 106 307 149V212Z" />
      <Trees y={152} color="#82722d" />
      <path fill="#b15a3d" d="M91 116H225L234 187H83Z" />
      <path fill="#643635" d="M158 116H225L234 187H158Z" />
      <path
        stroke="#fee1aa"
        strokeWidth="5"
        fill="none"
        d="M40 186H89L127 148H97L133 116M275 186H230L191 148H220L185 116"
      />
      <Bays y={41} w={75} h={77} panes="#422923" />
      {[43, 71, 99, 114].map((y, i) => (
        <g key={i}>
          <Eaves y={y} w={116 + i * 10} top={i ? 34 : 0} h={i ? 11 : 23} edge={jade} flare={8} />
          {i < 2 && <Rail y={y + 13} w={93} />}
        </g>
      ))}
      <Finial y={20} />
      <path fill="#f2dfbc" d="M83 117H233V124H83Z" />
      <Trees y={197} />
      <Bays y={171} w={95} h={26} />
      <Eaves y={169} w={141} top={32} h={14} edge={jade} />
    </>,
  ),
  plate(
    'plate_boat',
    '#9bcacb',
    '#ffedce',
    <>
      <Mist />
      <Grove y={146} color="#577466" />
      <Lake />
      <Ripples x={42} y={154} w={225} color="#fff6df" />
      <g stroke="#887e71" strokeWidth="1" fill="#fff5dc">
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(${i ? 81 : 104} ${i ? 88 : 43})`}>
            <rect width={i ? 165 : 135} height="46" fill="#cabfa9" />
            {row(i ? 11 : 9).map((j) => (
              <g key={j} transform={`translate(${j * 15} 0)`}>
                <path fill="#44555b" d="M1 40V15a6.5 8 0 0 1 13 0V40Z" />
                <path fill={['#7fa3b1', '#ab7965', '#7c9b91'][j % 3]} d="M3 37V16a4.5 6 0 0 1 9 0V37Z" />
                <path stroke="#e2ce99" d="M2 18h11M7.5 10V37M2 29h11" />
                <path d="M-2 7H2V39H-2ZM-3 5H3V10H-3Z" />
                <path d="M-1 -5V-14H1V-5M4 -5V-12H6V-5M9 -5V-12H11V-5" />
              </g>
            ))}
            <path d={`M-5 -5h${i ? 175 : 145}l-3 9H-2Z`} />
            <path stroke="#fff5dc" strokeWidth="3" d={`M-4 -13h${i ? 173 : 143}`} />
          </g>
        ))}
        <path d="M21 98Q45 128 110 126H269L258 152H76Q36 149 21 98Z" />
        <path fill="#ada795" d="M33 119Q60 142 102 139H265L258 151H77Q49 149 33 119Z" />
        <path fill="none" stroke="#ffefd2" strokeWidth="3" d="M44 134Q62 145 102 145H260" />
        <path d="M135 151a36 36 0 0 1 72 0Z" />
        <path fill="#687b77" d="M140 151a31 31 0 0 1 62 0Z" />
        {row(15).map((i) => (
          <path
            key={i}
            stroke="#fff0d1"
            strokeWidth="2.5"
            transform={`rotate(${(i * 180) / 14} 171 151)`}
            d="M140 151H171"
          />
        ))}
        <path d="M160 151a11 11 0 0 1 22 0Z" />
      </g>
    </>,
  ),
  plate(
    'plate_dazheng',
    '#77acbf',
    '#fff0cc',
    <>
      <Mist />
      <Trees y={144} />
      <path fill="#235752" d="M-20 151H314V169H-20Z" />
      <path fill="#dbc7a9" d="M52 146H264L290 184H25Z" />
      <path fill="#948a7c" d="M40 166H276V181H40Z" />
      <path fill="#fff1cc" d="M132 151H184L212 187H104Z" />
      {row(7).map((i) => (
        <path key={i} stroke="#ae9f8b" d={`M${130 - i * 4} ${155 + i * 5}h${56 + i * 8}`} />
      ))}
      <Bays y={96} w={158} h={54} n={7} panes="#663124" />
      <Bays y={65} w={110} h={25} />
      <Eaves y={70} w={176} h={46} edge={jade} />
      <Finial y={24} />
      <path stroke={gold} fill="none" strokeDasharray="2 1" d="M70 56Q117 60 158 24Q199 60 246 56" />
      <Eaves y={101} w={217} h={23} top={52} edge={jade} />
      {[121, 195].map((x) => (
        <g key={x} transform={`translate(${x} 108)`}>
          <rect x="-7" width="14" height="45" fill="#c63d21" />
          <path stroke={gold} strokeWidth="5" fill="none" d="M-7 42C20 31 -23 26 3 16Q15 9 1 6" />
          <path fill="#ffe596" d="M-11 9L-6 4 -9 -3 0 2 8 -4 5 6 -2 12Z" />
        </g>
      ))}
      <Rail x={86} y={151} w={77} color="#ffeccd" />
      <Rail x={230} y={151} w={77} color="#ffeccd" />
    </>,
  ),
  plate(
    'plate_jianshan',
    '#c1c8bb',
    '#f9dfbb',
    <>
      <Mist />
      <Grove y={142} color="#696f4b" />
      <Lake />
      <Ripples x={68} y={152} w={148} color="#393c39" />
      <path fill="#f7ecd6" d="M0 139V105L97 94 217 105V146Z" />
      <path fill="#323637" d="M-20 110L103 86V94L-20 116Z" />
      <g transform="translate(178 80) skewY(19)">
        <path fill="#f3e8d1" d="M0 0H119V27L0 68Z" />
        {row(6).map((i) => (
          <circle key={i} cx={11 + 20 * i} cy="18" r="7" fill="#515449" stroke="#b6b098" strokeWidth="2" />
        ))}
        <path fill="#2c3131" d="M0 0V-11H119V1Z" />
      </g>
      <g transform="translate(77 51) skewY(5)">
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(0 ${i * 41})`}>
            <rect width="110" height="40" fill="#f6ead1" />
            <Bays x={55} y={1} w={98} h={35} n={8} frame="#392e29" panes="#b5b7a2" />
            <Rail x={55} y={31} w={113} color="#392f28" />
          </g>
        ))}
      </g>
      <path fill="#e9d6b7" d="M187 60L221 48V130L187 143Z" />
      <path fill="#3b332d" d="M192 67L215 59V85L192 94ZM192 108L215 100V129L192 137Z" />
      <path fill="#222e34" d="M48 73Q62 89 92 82L182 90Q213 86 235 69L225 91 189 104 65 93Z" />
      <path fill="#45494a" d="M51 37Q87 52 103 23L197 31 225 58 187 65 61 53Z" />
      {row(27).map((i) => (
        <path key={i} stroke="#787971" d={`M${102 + i * 3.5} ${23 + i * 0.3}l${i * 1.1 - 29} 29`} />
      ))}
      <path
        fill="#1e282b"
        d="M50 36Q66 51 93 51L181 59Q212 59 238 35L225 57 186 69 63 55ZM95 15L104 21 193 28 204 21 198 33 101 25Z"
      />
      <path
        fill="#4f5350"
        d="M5 151L21 127 37 130 57 100 63 123 77 119 95 141 196 144 215 128 231 134 245 116 278 151Z"
      />
      <path fill="#919281" d="M21 127L37 130 57 100 44 139 29 144 38 135ZM216 129L230 134 245 116 240 142Z" />
      {[25, 44, 64, 199, 231, 256].map((x, i) => (
        <g key={x} transform={`translate(${x} ${178 + (i % 3) * 7})`}>
          <path stroke="#596849" d="M0 0q4 -10 2 -17" />
          <ellipse rx="18" ry="4" fill="#66794f" />
          {i % 2 === 0 && <path fill="#e08f89" d="M2 -13Q-6 -15 -6 -23L0 -20 3 -28 6 -20 11 -24Q9 -14 2 -13" />}
        </g>
      ))}
    </>,
  ),
  plate(
    'plate_bridge',
    '#86b6c2',
    '#ffedc0',
    <>
      <Mist />
      <Grove y={142} color="#657859" />
      <Lake />
      {[
        [93, 80, 59],
        [223, 80, 59],
        [158, 58, 81],
        [61, 96, 76],
        [255, 96, 76],
      ].map(([x, y, w]) => (
        <g key={x}>
          {[-0.31, -0.13, 0.13, 0.31].map((k) => (
            <path key={k} stroke={Math.abs(k) > 0.2 ? red : '#7e352d'} strokeWidth="4" d={`M${x + w * k} ${y}v36`} />
          ))}
          <path stroke="#30504b" strokeWidth="5" d={`M${x - w * 0.36} ${y + 6}h${w * 0.72}`} />
          <Finial x={x} y={y - w * 0.32} />
          <Eaves x={x} y={y} w={w} h={w * 0.32} flare={10} />
        </g>
      ))}
      <path
        fill="#938674"
        d="M-20 140L158 92 318 138V156H280a14 21 0 0 0 -28 0H240a17 29 0 0 0 -34 0H194a34 43 0 0 0 -68 0H112a17 29 0 0 0 -34 0H66a14 21 0 0 0 -28 0H-20Z"
      />
      <path
        fill="#d5c7aa"
        d="M-20 140L158 92 318 138V156H280a18 25 0 0 0 -36 0H240a21 34 0 0 0 -42 0H194a39 49 0 0 0 -78 0H112a21 34 0 0 0 -42 0H66a18 25 0 0 0 -36 0H-20Z"
      />
      {row(6).map((i) => (
        <path
          key={i}
          opacity=".38"
          stroke="#937d60"
          d={`M${-10 + i * 32} ${153 - i * 9}h${44 - i * 5}m${280 - i * 60} 0h36`}
        />
      ))}
      <path fill="none" stroke="#64544b" strokeWidth="4" d="M0 136L127 98H189L312 136" />
      <path fill="none" stroke="#fff1d0" strokeWidth="3" d="M0 125L127 87H189L312 125M0 133L127 95H189L312 133" />
      {row(27).map((i) => (
        <path
          key={i}
          stroke="#fff0cc"
          strokeWidth="3"
          d={`M${2 + i * 12} ${83 + Math.max(0, Math.abs(i - 13) * 12 - 31) * 0.3}v13`}
        />
      ))}
      {[19, 61, 107, 182, 233, 272].map((x) => (
        <g key={x}>
          {row(7).map((i) => (
            <path
              key={i}
              stroke="#676052"
              opacity=".52"
              strokeWidth="2"
              d={`M${x + ((i * 7) % 9)} ${157 + i * 4}h${20 - i * 2}`}
            />
          ))}
        </g>
      ))}
    </>,
  ),
  plate(
    'plate_leifeng',
    '#da7564',
    '#ffcf75',
    <>
      <Mist />
      <Lake />
      <path fill="#85452f" d="M152 48L158 7 164 48Z" />
      {row(6).map((i) => (
        <ellipse key={i} cx="158" cy={20 + i * 4} rx={2 + i * 0.9} ry="1.5" fill={gold} />
      ))}
      {row(5).map((i) => {
        const y = 60 + i * 22
        return (
          <g key={i}>
            <Bays y={y} w={62 + i * 6} h={21} n={7} frame="#60352a" panes="#ffac53" />
            <Rail y={y + 14} w={77 + i * 6} color="#87472f" />
            <Eaves
              y={y}
              w={93 + i * 7}
              h={i ? 10 : 22}
              top={i ? 29 + i * 3 : 0}
              flare={5}
              color="#315a54"
              edge="#d89c58"
            />
          </g>
        )
      })}
      <path d="M60 198L92 176 130 164 210 162 305 137V211Z" />
      <Trees y={187} color="#463e3b" />
      <path d="M1 169H66L55 175H14ZM31 168V125L52 164Z" />
    </>,
  ),
]
