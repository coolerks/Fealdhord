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

function Pine({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <path d="M-12 0Q8 -29 -4 -58L-36 -71 -3 -64 11 -94 4 -56 32 -68 0 -48Q15 -20 3 0Z" />
      {[
        [14, -91, 30],
        [-23, -71, 32],
        [28, -65, 24],
        [-8, -47, 24],
      ].map(([a, b, r]) => (
        <g key={a}>
          <ellipse cx={a} cy={b} rx={r} ry="7" fill="#254c48" />
          <ellipse cx={a - 6} cy={b - 5} rx={r * 0.69} ry="8" fill="#426957" />
        </g>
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

function Willow() {
  return (
    <g fill="none" stroke="#517a43">
      <path strokeWidth="6" d="M297 0Q265 26 199 15" />
      {row(12).map((i) => (
        <path
          key={i}
          strokeWidth="2.4"
          strokeDasharray="8 2"
          d={`M${209 + i * 7} 16q5 26 -18 ${21 + ((i * 37) % 65)}`}
        />
      ))}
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
    '黄鹤楼',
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
    '蓬莱阁',
    '#5e96af',
    '#f1d8ac',
    <>
      <Lake />
      <path opacity=".25" d="M-120 147L-4 99 50 126 107 147Z" />
      <path fill="#845443" d="M10 207L55 179 65 153 100 129 217 111 310 100V213Z" />
      <path fill="#bf8156" d="M65 153L124 131 89 180 102 154 58 187ZM140 134L198 127 134 202 151 161 107 193Z" />
      <path fill="#e7d8b9" d="M60 121L314 96V112L60 141Z" />
      <g transform="translate(0 -10)">
        <Bays x={174} y={69} w={92} h={30} panes="#4c3332" />
        <Rail x={174} y={87} w={116} />
        <Bays x={174} y={102} w={112} h={23} panes="#e7b890" />
        <Eaves x={174} y={101} w={154} h={11} top={45} color="#44525a" edge="#7c8987" />
        <Eaves x={174} y={67} w={139} h={26} top={31} color="#394c57" edge="#798584" />
        <rect x="157" y="70" width="34" height="13" fill="#2d2e29" />
        <path stroke={gold} strokeWidth="5" strokeDasharray="5 4" d="M163 76H188" />
      </g>
      <g transform="translate(39 78) scale(.65)">
        <Pine x={76} y={100} />
      </g>
      <path
        fill="none"
        stroke={paper}
        strokeWidth="3"
        d="M-50 182Q-14 166 5 185Q37 155 62 186M-30 201Q62 190 108 201"
      />
      <path stroke={ink} fill="none" strokeWidth="1.6" d="M42 52q6 -2 10 4q3 -7 10 -6M68 37q5 -1 8 4q4 -7 9 -5" />
    </>,
  ),
  plate(
    '故宫角楼',
    '#849bad',
    '#ffdec5',
    <>
      <Lake />
      <path fill="#ac4130" d="M-130 124L156 105 314 122V145L156 171 -130 145Z" />
      <path fill="#722c2c" d="M156 108L314 122V145L156 171Z" />
      <path fill="none" stroke={paper} strokeWidth="6" d="M-80 120L155 103 320 120" />
      <Bays y={85} w={139} h={40} n={9} panes="#452d2d" />
      <Bays y={51} w={92} h={46} panes="#503735" />
      <Eaves y={92} w={216} h={19} top={42} flare={16} />
      <Eaves y={72} w={168} h={18} top={28} flare={13} />
      <Eaves y={49} w={119} h={27} top={16} />
      {[-1, 1].map((side) => (
        <g key={side}>
          <Eaves x={158 + side * 48} y={78} w={68} h={17} top={13} flare={7} />
          <Eaves x={158 + side * 59} y={98} w={79} h={16} top={12} flare={8} />
          <path fill="#733630" stroke={gold} strokeWidth="3" d={`M158 46l${side * 20} 12H158Z`} />
        </g>
      ))}
      <Eaves y={103} w={104} h={23} top={12} />
      <Finial y={22} />
      <path fill="#9f4433" opacity=".39" d="M12 160L155 174 293 150 155 198Z" />
      {row(54).map((i) => (
        <circle key={i} fill="#fff" cx={(i * 113) % 310} cy={(i * i * 7) % 171} r={0.8 + (i % 3) * 0.5} />
      ))}
    </>,
  ),
  plate(
    '天坛祈年殿',
    '#438ad3',
    '#cef0f3',
    <>
      <Trees y={155} />
      <path fill="#235752" d="M-20 162H314V179H-20Z" />
      <Bays y={100} w={142} h={46} n={9} panes="#3c2642" />
      {[0, 1, 2].map((i) => {
        const y = 55 + i * 26,
          w = 55 + i * 17,
          h = i ? 21 : 37
        return (
          <g key={i} transform={`translate(158 ${y})`}>
            <ellipse cy={6} rx={w - 8} ry={10} fill="#084965" />
            <path
              fill="#174d93"
              stroke="#0e326a"
              strokeWidth="1.6"
              d={`M${-w} 0Q${-w * 0.5} -7 0 ${-h}Q${w * 0.5} -7 ${w} 0Q0 13 ${-w} 0`}
            />
            {row(19).map((j) => (
              <path
                key={j}
                fill="none"
                stroke="#70abc5"
                strokeWidth=".75"
                d={`M0 ${-h}Q${((j - 9) * w) / 21} -7 ${((j - 9) * w) / 10} ${6 - Math.abs(j - 9) * 0.6}`}
              />
            ))}
            <path fill="none" stroke="#4fa6a1" strokeWidth="4" d={`M${-w + 5} 3Q0 15 ${w - 5} 3`} />
            <path fill="none" stroke={gold} strokeWidth="1.7" d={`M${-w} 0Q0 13 ${w} 0`} />
          </g>
        )
      })}
      <Finial y={20} />
      <rect x="147" y="67" width="22" height="28" fill="#163358" stroke={gold} strokeWidth="2" />
      <path stroke={gold} strokeWidth="6" strokeDasharray="4 3" d="M158 72V92" />
      {row(3).map((i) => (
        <g key={i} transform={`translate(158 ${146 + 15 * i}) scale(${1 + i * 0.21} 1)`}>
          <rect x="-94" y="0" width="188" height="14" fill="#b8c3ca" />
          <Rail x={0} w={190} y={-6} color="#fffaf0" />
        </g>
      ))}
      <path fill="#fffaf2" d="M141 143H175L202 193H114Z" />
      {row(9).map((i) => (
        <path key={i} stroke="#9cabba" strokeWidth="2" d={`M${147 - 2 * i} ${149 + 5 * i}h${22 + 4 * i}`} />
      ))}
    </>,
  ),
  plate(
    '颐和园佛香阁',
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
    '颐和园清晏舫',
    '#8bcfc4',
    '#f6e8ba',
    <>
      <Mist />
      <Trees y={110} />
      <Lake />
      <g fill="#fff4da" stroke="#70878a" strokeWidth="1.3">
        {[57, 97].map((y, i) => (
          <g key={y} transform={`translate(${i ? 76 : 91} ${y})`}>
            <rect width={i ? 165 : 135} height="39" />
            {row(i ? 11 : 9).map((j) => (
              <g key={j} transform={`translate(${j * 15} 0)`}>
                <path fill={['#78aaa8', '#c38c70', '#6290a2'][j % 3]} d="M2 32V13a5.5 6 0 0 1 11 0V32Z" />
                <path stroke="#ffefcc" d="M2 14H13M7.5 7V32" />
              </g>
            ))}
            <path d={`M-5 0v-5h${i ? 175 : 145}v5Z`} />
          </g>
        ))}
        <Rail y={44} w={141} color="#fff6d8" />
        <Rail y={85} w={170} color="#fff6d8" />
        <path d="M28 115Q55 134 98 131H260L250 150H64Q43 149 28 115Z" />
        <path fill="#b2c4bd" d="M43 133Q61 142 122 139H255L249 150H66Z" />
        <path d="M132 149a27 27 0 0 1 54 0Z" />
        <path fill="#879c93" d="M137 149a22 22 0 0 1 44 0Z" />
        {row(11).map((i) => (
          <path key={i} stroke="#fff3da" strokeWidth="2" transform={`rotate(${i * 18} 159 149)`} d="M137 149H159" />
        ))}
      </g>
      <path opacity=".26" fill="#fff8da" d="M62 154H254L217 162 242 167H77L115 160Z" />
      <Willow />
    </>,
  ),
  plate(
    '沈阳故宫大政殿',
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
    '拙政园见山楼',
    '#bdd2c5',
    '#fbedd2',
    <>
      <Mist />
      <Trees y={112} />
      <Lake />
      <path fill="#fff6db" d="M80 70H208V142H80Z" />
      <Bays x={145} y={73} w={111} h={28} frame={tile} panes="#d6c6a6" />
      <Rail x={145} y={95} w={125} color="#573c34" />
      <Eaves x={145} y={70} w={167} h={27} top={36} color={tile} edge="#637378" />
      <Bays x={145} y={110} w={108} h={32} frame="#58382c" panes="#bdcbc0" />
      <Eaves x={145} y={109} w={156} h={10} top={50} color={tile} edge="#687475" />
      <g transform="translate(203 89) skewY(23)">
        <Bays x={44} y={0} w={88} h={31} frame={tile} panes="#ebdfca" />
        <path d="M-6 2L4 -9H95V2Z" fill={tile} />
      </g>
      <path d="M15 161L54 108 67 120 83 88 94 137 119 146 170 141 216 144 243 123 287 151 280 158Z" />
      <path fill="#83958c" d="M49 145L83 88 70 132 87 121 81 143ZM219 151L243 123 237 147Z" />
      <Pine x={44} y={151} />
      <Willow />
      {row(9).map((i) => (
        <g key={i} transform={`translate(${34 + i * 28} ${169 + ((i * 23) % 19)})`}>
          <ellipse rx="16" ry="4" fill={jade} />
          {i % 3 === 1 && <path fill="#ef948a" d="M0 0Q-8 -2 -9 -11L-3 -8 0 -15 4 -8 9 -11Q8 -2 0 0" />}
        </g>
      ))}
    </>,
  ),
  plate(
    '扬州五亭桥',
    '#91bfcd',
    '#ffdfa2',
    <>
      <Mist />
      <Trees y={110} />
      <Lake />
      {[
        [85, 84, 57],
        [231, 84, 57],
        [158, 61, 83],
        [58, 102, 65],
        [258, 102, 65],
      ].map(([x, y, w]) => (
        <g key={x}>
          <path stroke={red} strokeWidth="5" d={`M${x - w * 0.29} ${y}v38M${x + w * 0.29} ${y}v38M${x} ${y}v38`} />
          <Finial x={x} y={y - 24} />
          <Eaves x={x} y={y} w={w} h={24} flare={7} />
        </g>
      ))}
      <path
        fill="#b7a996"
        stroke="#776d65"
        strokeWidth="3"
        d="M8 132L158 94 308 132V153H292a15 18 0 0 0 -30 0H249a22 27 0 0 0 -44 0H194a36 42 0 0 0 -72 0H111a22 27 0 0 0 -44 0H54a15 18 0 0 0 -30 0H8Z"
      />
      <path stroke="#fff1cd" strokeWidth="5" fill="none" d="M8 130L158 92 308 130" />
      {row(23).map((i) => (
        <path key={i} stroke="#fff1cd" strokeWidth="3" d={`M${15 + 13 * i} ${83 + Math.abs(i - 11) * 3.3}v10`} />
      ))}
      <path
        fill="none"
        stroke={ink}
        opacity=".4"
        strokeWidth="9"
        strokeDasharray="3 2"
        d="M116 155Q158 213 200 155M64 155Q87 186 112 155M205 155Q228 186 251 155"
      />
      <g transform="translate(274 -5) scale(-.8 .65)">
        <Willow />
      </g>
    </>,
  ),
  plate(
    '雷峰塔',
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
