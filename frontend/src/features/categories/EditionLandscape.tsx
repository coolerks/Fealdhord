import { useUI } from '@/i18n'
import { architecture } from './EditionArchitecture'
import { abstract, brush, pelican, creatures, curious, nature, studies } from './EditionArt'
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react'
import { Images } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'

const light = 'var(--sun)'
const ink = 'var(--ridge)'

function Dawn() {
  return (
    <>
      <circle cx="410" cy="83" r="36" fill="var(--sun)" />
      <g fill="var(--ridge)">
        <path
          opacity=".22"
          d="M0 138L78 110 117 119 168 90 179 96 211 84 225 89 253 74 268 80 274 77 322 100 370 110 447 91 474 97 540 65V220H0Z"
        />
        <path
          opacity=".33"
          d="M0 124L130 90 167 117 198 108 245 123 271 119 330 141 356 127 390 128 421 112 444 106 478 83 490 87 540 69V220H0Z"
        />
        <path
          opacity=".48"
          d="M0 90L83 114 124 110 170 131 211 124 255 135 270 134 303 146 353 157 373 176 540 197V220H0Z"
        />
        <path
          opacity=".66"
          d="M186 220L302 185 323 170 363 159 383 145 427 134 449 122 460 123 502 104 526 101 540 95V220Z"
        />
        <path d="M0 143Q144 135 226 176L258 181 314 202 372 219 417 220H0ZM327 220L396 193 409 184 452 177 479 161 512 155 540 140V220Z" />
      </g>
      <g fill="none" stroke="var(--ridge)" strokeWidth="1.4" strokeLinecap="round">
        <path d="M309 57q5 -1 8 3 2 -5 7 -6M335 44q3 0 5 2 2 -3 5 -4M342 68q3 -1 6 2 1 -3 4 -4" />
      </g>
    </>
  )
}

function Pine({ x, y, h }: { x: number; y: number; h: number }) {
  return (
    <path
      transform={'translate(' + x + ' ' + y + ') scale(' + h / 100 + ')'}
      d="M-2 0V-15L-25-12-12-34-21-31-9-53-15-51-5-73-10-71 0-100 10-71 5-73 15-51 9-53 21-31 12-34 25-12 2-15V0Z"
    />
  )
}

function Grove({ x, y, h = 52, count = 7 }: { x: number; y: number; h?: number; count?: number }) {
  return Array.from({ length: count }, (_, i) => (
    <Pine key={i} x={x + i * h * 0.24} y={y} h={h * (0.75 + 0.24 * Math.sin(i * 11))} />
  ))
}

function Birds({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={'translate(' + x + ' ' + y + ')'}
      fill="none"
      stroke={ink}
      strokeWidth="1.6"
      strokeLinecap="round"
      d="M0 0q6 -1 9 4 2 -6 8 -7M26 -9q4 -2 6 2 2 -4 6 -4M39 8q3 -1 5 2 1 -4 5 -4"
    />
  )
}

function Stars() {
  return Array.from({ length: 36 }, (_, i) => (
    <circle key={i} fill={light} cx={200 + ((i * 137) % 340)} cy={16 + ((i * i * 17) % 103)} r={i % 4 ? 0.95 : 1.7} />
  ))
}

function Balloon({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>
      <path d="M-6 0C-12 -15 -33 -26 -33 -48A33 32 0 1 1 33 -48C33 -26 12 -15 6 0ZM-6 6H6L4 14H-4Z" />
      <path
        fill={light}
        opacity=".86"
        d="M-3 0C-14 -29 -31 -62 0 -80Q-12 -60 -1 0M3 0C14 -29 31 -62 0 -80Q12 -60 1 0"
      />
    </g>
  )
}

type Scene = { name: Parameters<ReturnType<typeof useUI>>[0]; tint: string; glow: string; art: ReactNode }

// 540 × 220 画布，主体落在右半边，为简报文字留出渐隐区。
const collection: Scene[] = [
  brush[0],
  creatures[0],
  abstract[0],
  studies[0],
  { name: 'plate_dawn', tint: '', glow: '', art: <Dawn /> },
  curious[0],
  nature[0],
  brush[1],
  abstract[1],
  {
    name: 'plate_falls',
    tint: '#227374',
    glow: '#c1ead3',
    art: (
      <>
        <path opacity=".3" d="M0 40L310 65 342 130 380 88 430 96 540 13V220H0Z" />
        <path opacity=".68" d="M0 62L355 74 380 108H464L480 61 540 55V220H0Z" />
        <path fill={light} d="M390 108H445L438 122 448 202H374L396 194 400 126Z" />
        <path opacity=".28" d="M410 108L402 186 414 126ZM424 111L428 191 432 111Z" />
        <path d="M0 118L305 112 338 126 356 176 395 211 540 205V220H0ZM428 220L457 149 495 121 540 78V220Z" />
        <Grove x={465} y={79} h={54} />
        <Grove x={268} y={129} h={82} />
        <path fill={light} opacity=".7" d="M350 205Q357 184 384 192Q407 167 430 194Q461 181 473 205Z" />
      </>
    ),
  },
  studies[1],
  creatures[1],
  nature[1],
  curious[1],
  {
    name: 'plate_aurora',
    tint: '#275682',
    glow: '#64dbbd',
    art: (
      <>
        <path fill="#0b234b" opacity=".65" d="M0 0H540V220H0Z" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
          <path
            key={n}
            fill="none"
            stroke={n < 5 ? '#63edc3' : '#7bc6ff'}
            strokeWidth="9"
            opacity={0.32 - n * 0.03}
            transform={'translate(0 ' + -8 * n + ')'}
            d="M140 15Q287 217 382 88T560 83"
          />
        ))}
        <Stars />
        <path d="M0 146L249 101 297 140 324 129 360 171 394 157 422 166 468 109 481 119 514 92 540 107V220H0Z" />
        <path
          fill={light}
          opacity=".6"
          d="M440 143L468 109 481 119 514 92 540 107 515 103 506 119 500 116 483 134 467 121Z"
        />
        <Grove x={279} y={220} count={18} h={85} />
      </>
    ),
  },
  brush[2],
  abstract[2],
  curious[2],
  studies[2],
  {
    name: 'plate_jelly',
    tint: '#355582',
    glow: '#57c5ca',
    art: (
      <>
        <path opacity=".54" d="M0 0H540V220H0Z" />
        <path fill={light} opacity=".15" d="M430 0L281 220H334L458 0ZM480 0L353 220H369L492 0Z" />
        {[
          ['410', '100', '1'],
          ['320', '149', '.5'],
          ['506', '131', '.42'],
        ].map(([x, y, k]) => (
          <g key={x} transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'} fill={light}>
            <path opacity=".76" d="M-46 0A46 46 0 0 1 46 0Q34 14 23 0Q11 14 0 0Q-11 14 -23 0Q-36 14 -46 0Z" />
            {[-32, -16, 0, 16, 32].map((dx) => (
              <path
                key={dx}
                fill="none"
                stroke={light}
                strokeWidth="2"
                opacity=".75"
                transform={'translate(' + dx + ' 3)'}
                d={'M0 0q-19 28 0 48t-9 ' + (49 - Math.abs(dx))}
              />
            ))}
          </g>
        ))}
      </>
    ),
  },
  nature[2],
  creatures[2],
  pelican,
  studies[3],
  {
    name: 'plate_sky',
    tint: '#9c74b2',
    glow: '#ffbb88',
    art: (
      <>
        <path opacity=".25" d="M0 150Q206 92 337 151T540 122V220H0Z" />
        <path opacity=".5" d="M0 141Q294 123 380 190Q445 152 540 165V220H0Z" />
        <Balloon x={317} y={125} scale={0.46} />
        <Balloon x={438} y={134} />
        <Balloon x={504} y={143} scale={0.34} />
        <path d="M202 220Q300 190 424 205Q496 181 540 181V220Z" />
      </>
    ),
  },
  curious[3],
  nature[3],
  abstract[3],
  creatures[3],
  {
    name: 'plate_whale',
    tint: '#237c99',
    glow: '#98e7d6',
    art: (
      <>
        <Birds x={460} y={58} />
        <path opacity=".32" d="M0 155Q72 142 144 155T288 155T432 155T576 155V220H0Z" />
        <path d="M400 175Q423 127 382 116Q355 111 347 87Q402 91 414 109Q435 78 480 85Q472 108 445 116Q415 121 430 175Z" />
        <path opacity=".65" d="M0 166Q200 198 325 165T540 166V220H0Z" />
        <path d="M0 197Q181 147 360 190T540 185V220H0Z" />
        <path stroke={light} fill="none" strokeWidth="3" d="M375 161Q397 156 404 173Q427 147 456 168M391 181H467" />
      </>
    ),
  },
]

// 每三幅原有插画穿插一幅古建筑，避免连续出现同类题材。
export const scenes = collection.flatMap((scene, i) => {
  const building = architecture[Math.floor(i / 3)]
  return i % 3 === 2 && building ? [scene, building] : [scene]
})

const storageKey = 'fealdhord.overview.next-scene'

function nextScene() {
  try {
    const n = Number(localStorage.getItem(storageKey))
    if (Number.isInteger(n) && n >= 0 && n < scenes.length) return n
  } catch {
    /* 本地存储不可用时仍可手动切换。 */
  }
  return 0
}

export function EditionLandscape() {
  const uiText = useUI()
  const id = useId()
  const [index, setIndex] = useState(nextScene)
  const scene = scenes[index]
  const next = (index + 1) % scenes.length
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, String(next))
    } catch {
      /* 不影响阅读。 */
    }
  }, [next])
  const style = scene.tint ? ({ '--tint': scene.tint, '--glow': scene.glow } as CSSProperties) : undefined
  return (
    <>
      <svg
        aria-hidden="true"
        className="edition-landscape"
        data-tinted={scene.tint ? true : undefined}
        style={style}
        viewBox="0 0 540 220"
        preserveAspectRatio="xMaxYMid slice"
      >
        <defs>
          <linearGradient id={id + 'sky'} x2="0" y2="1">
            <stop stopColor="var(--sky)" />
            <stop offset=".63" stopColor="var(--horizon)" />
          </linearGradient>
          <filter id={id + 'grain'}>
            <feTurbulence baseFrequency=".64" numOctaves="3" stitchTiles="stitch" />
          </filter>
        </defs>
        <path fill={'url(#' + id + 'sky)'} d="M0 0H540V220H0Z" />
        <g fill={ink}>{scene.art}</g>
        <path filter={'url(#' + id + 'grain)'} opacity=".17" d="M0 0H540V220H0Z" />
      </svg>
      <SimpleTooltip content={uiText(scene.name) + ' · ' + (index + 1) + '/' + scenes.length + ' · ' + uiText('overview_art')}>
        <Button
          size="icon-sm"
          variant="ghost"
          className="edition-switch"
          aria-label={uiText('overview_art')}
          aria-description={uiText(scene.name) + ' · ' + (index + 1) + '/' + scenes.length}
          onClick={() => setIndex(next)}
        >
          <Images />
          <span className="sr-only" aria-live="polite">
            {uiText(scene.name)}
          </span>
        </Button>
      </SimpleTooltip>
    </>
  )
}
