import { plate } from './EditionArt'

const ink = 'var(--ridge)'
const paper = 'var(--sun)'
const tile = '#233747'
const red = '#a33728'
const gold = '#f5bd59'
const row = (n: number) => Array.from({ length: n }, (_, i) => i)

// 屋脊在 (0, 0)，檐口在 y=32，承重木构从 y=34 向下延伸。
function Roof({ color = tile, flat = false }: { color?: string; flat?: boolean }) {
  return (
    <>
      <path fill={red} d="M-70 27H70L61 38H-61Z" />
      <path
        fill={color}
        d={
          flat
            ? 'M-88 12Q-62 25 -45 0H45Q62 25 88 12L75 30Q0 37 -75 30Z'
            : 'M-88 12Q-56 32 0 0Q56 32 88 12L75 30Q0 37 -75 30Z'
        }
      />
      <g fill="none" stroke={paper} opacity=".42" strokeWidth=".9">
        <path d="M-84 19Q0 35 84 19M-75 29Q0 36 75 29" />
        {row(15).map((i) => (
          <path
            key={i}
            d={
              'M' +
              (i - 7) * 7 +
              ' ' +
              (flat ? 4 : 6 + Math.abs(i - 7) * 1.6) +
              'l' +
              (i - 7) * 2 +
              ' ' +
              (flat ? 21 : 20 - Math.abs(i - 7) * 1.7)
            }
          />
        ))}
      </g>
      <path fill={color} d={flat ? 'M-54 -5Q-48 0 -36 -1H36Q48 0 54 -5L49 4H-49Z' : 'M-4 5L0 -10 4 5Z'} />
      <path
        stroke={gold}
        strokeWidth="1.4"
        fill="none"
        d="M-88 13Q-59 32 -1 1M1 1Q59 32 88 13"
        opacity={flat ? 0 : 1}
      />
      {[-1, 1].map((s) => (
        <g key={s} transform={'scale(' + s + ' 1)'}>
          <path fill={color} d="M70 20Q85 20 90 7Q90 23 77 26Z" />
          <path fill={gold} d="M-78 29H-76V36L-73 41H-81L-78 36Z" />
        </g>
      ))}
    </>
  )
}

function Hall({ open = false }: { open?: boolean }) {
  return (
    <>
      {!open && <path fill="#542e26" d="M-55 36H55V81H-55Z" />}
      {!open &&
        row(5).map((i) => (
          <g key={i} transform={'translate(' + (i * 22 - 52) + ' 42)'}>
            <rect width="16" height="27" fill={gold} />
            <path d="M5 0V27M11 0V27M0 8H16M0 21H16" stroke={red} strokeWidth="1.4" />
          </g>
        ))}
      {[-57, -30, 30, 57].map((x) => (
        <g key={x} transform={'translate(' + x + ' 33)'}>
          <path fill={red} d="M-4 0H4V50H-4ZM-11 0H11L6 8H-6Z" />
          <path fill={gold} d="M-5 6H5V9H-5ZM-5 42H5V45H-5Z" />
        </g>
      ))}
      <path fill={tile} d="M-70 81H70V87H-70Z" />
      <path stroke={red} strokeWidth="3" d="M-66 72H66M-65 77H65" />
      {row(11).map((i) => (
        <rect key={i} x={i * 13 - 66} y="69" width="2" height="12" fill={red} />
      ))}
    </>
  )
}

function Lantern({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <path d="M0 0V38" stroke={red} strokeWidth="2" />
      <rect x="-9" y="9" width="18" height="20" rx="8" fill="#e24823" />
      <ellipse cy="19" rx="4" ry="10" fill="#ff8f36" />
      <path d="M-5 9H5M-5 29H5" stroke={gold} strokeWidth="2" />
    </g>
  )
}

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

export const architecture = [
  plate(
    '荷风水榭',
    '#88aba1',
    '#f9d8ae',
    <>
      <Mist />
      <Lake />
      <path d="M0 145H228V151H0ZM91 151H96V174H91ZM170 151H175V169H170Z" />
      <g transform="translate(153 58)">
        <Hall open />
        <Roof />
      </g>
      <path
        fill="none"
        stroke={ink}
        opacity=".42"
        strokeWidth="3"
        d="M104 160H214M123 167H192M98 176H149M157 181H187"
      />
      {row(9).map((i) => (
        <ellipse
          key={i}
          cx={40 + i * 32}
          cy={186 + Math.sin(i * 2) * 10}
          rx={15 + i}
          ry="5"
          fill={i % 2 ? '#417d64' : '#275e55'}
        />
      ))}
      <path fill="#e07a87" d="M225 181Q203 179 200 164L216 171 221 154 229 171 244 162Q241 180 225 181Z" />
    </>,
  ),
  plate(
    '松间浮屠',
    '#99a7bb',
    '#f6c896',
    <>
      <Mist />
      <path d="M-140 210Q15 183 129 164L205 162 331 193V216Z" />
      <g transform="translate(168 15)">
        <path d="M-2 22V-14H2V22Z" />
        {row(5).map((i) => (
          <g key={i} transform={'translate(0 ' + i * 28 + ') scale(' + (0.39 + i * 0.1) + ' .52)'}>
            <Hall />
            <Roof />
          </g>
        ))}
      </g>
      <Pine x={70} y={190} />
      <Pine x={269} y={210} />
    </>,
  ),
  plate(
    '烟雨廊桥',
    '#698e98',
    '#ead8bc',
    <>
      <Mist />
      <Lake />
      <path fill="#554639" d="M-80 97H330V158H252C229 76 81 76 54 158H-80Z" />
      <path stroke="#b2a895" strokeWidth="10" fill="none" d="M44 157C70 70 240 70 262 157" />
      <path fill="none" stroke={ink} strokeWidth="2" d="M48 158Q151 221 259 158" opacity=".6" />
      {row(14).map((i) => (
        <rect key={i} x={i * 25 - 13} y="63" width="5" height="38" fill={red} />
      ))}
      <path fill={tile} d="M-100 49H320V68H-100Z" />
      <g transform="translate(152 19) scale(.9)">
        <Hall open />
        <Roof flat />
      </g>
      <path stroke={red} strokeWidth="4" d="M-55 87H320M-55 94H320" />
      {row(28).map((i) => (
        <path key={i} stroke={paper} opacity=".45" d={'M' + ((i * 53) % 330) + ' ' + ((i * i * 17) % 182) + 'l-9 17'} />
      ))}
    </>,
  ),
  plate(
    '月洞春深',
    '#d4c7b5',
    '#f8e9d6',
    <>
      <Mist />
      <g transform="translate(188 88) scale(.67)">
        <Hall open />
        <Roof />
      </g>
      <path fill="#f0e6d3" fillRule="evenodd" d="M-150 36H345V212H-150ZM158 48a75 75 0 1 0 .1 0Z" />
      <circle cx="158" cy="123" r="75" fill="none" stroke="#565353" strokeWidth="7" />
      <path fill={tile} d="M-150 27Q171 39 310 22V34Q141 51 -150 39Z" />
      <path d="M-5 179Q54 161 55 81L97 41 63 88 62 111 125 77 61 121 41 184Z" />
      {row(23).map((i) => (
        <circle
          key={i}
          fill={i % 3 ? '#cb6471' : '#f4a4a4'}
          cx={52 + ((i * 31) % 79)}
          cy={47 + ((i * i * 11) % 49)}
          r={3 + (i % 5)}
        />
      ))}
      <path fill="#908579" d="M100 202L168 146H205L157 202Z" />
    </>,
  ),
  plate(
    '金殿初雪',
    '#617c9b',
    '#d7e2ed',
    <>
      <Mist />
      <path fill="#a94536" d="M-80 124H337V183H-80Z" />
      <path fill="#f9f6ed" d="M-80 120H337V127H-80ZM-80 179H321V210H-80Z" />
      <g transform="translate(150 26) scale(1.46 1.32)">
        <Hall />
        <Roof flat color="#cb8426" />
        <g transform="translate(0 17) scale(1.09 .65)">
          <Roof flat color="#e5a13a" />
        </g>
        <path stroke="#fff" strokeWidth="3" d="M-86 13Q-62 25 -45 0H45Q62 25 86 13" fill="none" />
        <Lantern x={-68} y={37} />
        <Lantern x={68} y={37} />
      </g>
      {row(6).map((i) => (
        <rect
          key={i}
          fill={i % 2 ? '#afa899' : '#fffaf0'}
          x={79 - i * 6}
          y={141 + i * 7}
          width={143 + i * 12}
          height="7"
        />
      ))}
      {row(64).map((i) => (
        <circle key={i} fill="white" cx={(i * 113) % 310} cy={(i * i * 7) % 197} r={1 + (i % 3) * 0.55} />
      ))}
    </>,
  ),
  plate(
    '乌篷人家',
    '#879fa1',
    '#ece4c9',
    <>
      <Lake />
      {[
        [0, 61, 85],
        [69, 37, 78],
        [141, 79, 66],
        [204, 48, 110],
      ].map(([x, y, w]) => (
        <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
          <rect width={w} height={146 - y} fill="#f8f2df" />
          <path d={'M-6 0L' + w * 0.46 + ' -25 ' + (w + 4) + ' 0V7H-6Z'} fill={tile} />
          <path stroke="#514e48" strokeWidth="7" d="M10 16V36M20 16V36M30 16V36M40 16V36" />
          <rect x="14" y={101 - y} width="29" height="45" fill="#50403b" />
          <Lantern x={w - 12} y={12} />
        </g>
      ))}
      <path fill={tile} d="M-80 141H340V148H-80ZM82 167Q151 180 227 163L211 178H101ZM122 169Q148 116 184 168Z" />
      <path stroke={tile} strokeWidth="3" d="M104 156L53 184" />
    </>,
  ),
  plate(
    '绝壁悬阁',
    '#617f88',
    '#f2c28d',
    <>
      <Mist />
      <path d="M170 -25H310V217H193L230 151 207 125 224 73 192 53Z" />
      <path fill={paper} opacity=".52" d="M241 48L261 21 238 191 226 206Z" />
      <path stroke="#542e24" strokeWidth="6" d="M92 111L204 201M143 116L218 171M61 123H231" />
      <g transform="translate(143 39) scale(.95)">
        <Hall />
        <Roof flat />
        <Lantern x={-70} y={32} />
      </g>
      <path fill={paper} opacity=".52" d="M-100 170Q112 143 235 207H-100Z" />
      <Pine x={44} y={199} />
    </>,
  ),
  plate(
    '长安夜市',
    '#23365b',
    '#9e5747',
    <>
      <path fill="#1f2842" opacity=".48" d="M-100 -50H350V250H-100Z" />
      <g transform="translate(153 18) scale(.95 .85)">
        <Hall />
        <Roof flat />
        <g transform="translate(0 20) scale(1.32 .7)">
          <Roof flat />
        </g>
      </g>
      <path fill="#71332c" d="M-80 83H322V196H-80Z" />
      <path fill="#ffd58b" d="M116 196V145A37 37 0 1 1 190 145V196Z" />
      <path fill="#241e32" d="M-80 78H330V91H-80ZM-80 174H94L45 218H-80ZM217 175H325V221H261Z" />
      {row(4).map((i) => (
        <g key={i} transform={'translate(' + (18 + i * 25) + ' ' + (105 + i * 9) + ')'}>
          <Lantern x={0} y={0} />
          <Lantern x={270 - i * 50} y={0} />
        </g>
      ))}
      <path stroke={tile} fill="none" strokeWidth="2" d="M0 94L113 143M199 142L312 96" />
    </>,
  ),
  plate(
    '檐下风铃',
    '#679fae',
    '#ffdbc1',
    <>
      <Mist />
      <g transform="translate(26 -26) scale(2.6 2.5)">
        <Roof flat />
      </g>
      <path d="M0 61H192L54 126V212H7Z" fill={red} />
      <path d="M61 113L126 77H61Z" fill={gold} />
      <path fill="none" stroke={ink} strokeWidth="2" d="M226 54V130" />
      <path fill="#916333" d="M216 97Q215 77 226 77Q237 77 236 97L246 109H206Z" />
      <ellipse fill="#583923" cx="226" cy="110" rx="20" ry="4" />
      <path fill={red} d="M222 129L230 126Q216 165 190 181L198 164Z" />
      <Lantern x={92} y={101} />
    </>,
  ),
  plate(
    '曲水流觞',
    '#72958d',
    '#f8e0ad',
    <>
      <Mist />
      <Lake />
      <g transform="translate(204 27) scale(.8 1.28)">
        <Hall open />
        <Roof />
      </g>
      <g transform="translate(95 75) scale(.81 .81)">
        <Hall open />
        <Roof flat />
      </g>
      <path fill={tile} d="M0 145H284V151H0Z" />
      {row(7).map((i) => (
        <path
          key={i}
          fill="none"
          stroke="#426346"
          strokeWidth="2"
          strokeDasharray="7 2"
          d={'M' + (66 + i * 9) + ' -9q-4 60 -41 ' + (87 - i * 8)}
        />
      ))}
      <path d="M0 18Q62 20 149 -20H0Z" />
      <path opacity=".34" d="M51 153H233L212 170 163 178 153 164 111 188Z" />
    </>,
  ),
]
