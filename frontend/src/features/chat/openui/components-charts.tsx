import { useId } from 'react'
import { defineComponent } from '@openuidev/react-lang'
import {
  Area,
  AreaChart as RechartsAreaChart,
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  ComposedChart as RechartsComposedChart,
  Label,
  Line,
  LineChart as RechartsLineChart,
  Pie,
  PieChart as RechartsPieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart as RechartsRadarChart,
  RadialBar,
  RadialBarChart as RechartsRadialBarChart,
  Scatter,
  ScatterChart as RechartsScatterChart,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { z } from 'zod/v4'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { OpenUIIcon } from './icon'

const DEFAULT_CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

const seriesSchema = z.object({
  key: z.string().describe('Data property key'),
  label: z.string().optional().describe('Human-readable series label'),
  color: z.string().optional().describe('Optional CSS color override'),
})

const dataRowSchema = z.record(z.string(), z.union([z.string(), z.number()]))

function safeChartColor(index: number, custom?: string): string {
  if (custom && /^(#[0-9a-fA-F]{3,8}|var\(--[a-zA-Z0-9-]+\)|hsl\([^)]+\)|oklch\([^)]+\)|rgb\([^)]+\))$/.test(custom.trim())) {
    return custom.trim()
  }
  return DEFAULT_CHART_COLORS[index % DEFAULT_CHART_COLORS.length]
}

function buildChartConfig(series: Array<{ key: string; label?: string; color?: string }>): ChartConfig {
  const config: ChartConfig = {}
  series.forEach((s, idx) => {
    config[s.key] = {
      label: s.label || s.key,
      color: safeChartColor(idx, s.color),
    }
  })
  return config
}

function ChartFrame({
  title,
  subtitle,
  icon,
  children,
}: {
  title?: string
  subtitle?: string
  icon?: string
  children: React.ReactNode
}) {
  return (
    <section className="min-w-0 rounded-xl border border-border/80 bg-card p-3.5 shadow-xs">
      {(title || subtitle || icon) && (
        <header className="mb-3 flex items-start gap-2">
          {icon && (
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-muted/70 text-muted-foreground">
              <OpenUIIcon name={icon} className="size-3.5" />
            </span>
          )}
          <div className="min-w-0">
            {title && <h4 className="text-xs font-semibold text-foreground">{title}</h4>}
            {subtitle && <p className="mt-0.5 text-[11px] text-muted-foreground">{subtitle}</p>}
          </div>
        </header>
      )}
      {children}
    </section>
  )
}

export const BarChartComponent = defineComponent({
  name: 'BarChart',
  description: 'Vertical or horizontal bar chart supporting grouped or stacked multi-series data.',
  props: z.object({
    data: z.array(dataRowSchema).describe('Array of category rows'),
    xKey: z.string().describe('Category axis key'),
    series: z.array(seriesSchema).describe('One or more numeric series'),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
    layout: z.enum(['vertical', 'horizontal']).optional().describe('vertical (default upright bars) or horizontal bars'),
    stacked: z.boolean().optional(),
    showLegend: z.boolean().optional(),
    height: z.number().int().min(160).max(460).optional(),
  }),
  component: ({ props }) => {
    const data = props.data ?? []
    const series = props.series ?? []
    if (data.length === 0 || series.length === 0) return null
    const config = buildChartConfig(series)
    const horizontal = props.layout === 'horizontal'
    const height = Math.min(460, Math.max(160, props.height ?? 240))

    return (
      <ChartFrame title={props.title} subtitle={props.subtitle} icon={props.icon}>
        <ChartContainer config={config} className="w-full aspect-auto" style={{ height }}>
          <RechartsBarChart
            accessibilityLayer
            data={data}
            layout={horizontal ? 'vertical' : 'horizontal'}
            margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
          >
            <CartesianGrid vertical={horizontal} horizontal={!horizontal} strokeDasharray="3 3" />
            {horizontal ? (
              <>
                <XAxis type="number" tickLine={false} axisLine={false} tickMargin={6} />
                <YAxis type="category" dataKey={props.xKey} tickLine={false} axisLine={false} width={84} tickMargin={6} />
              </>
            ) : (
              <>
                <XAxis dataKey={props.xKey} tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} width={44} tickMargin={4} />
              </>
            )}
            <ChartTooltip content={<ChartTooltipContent />} />
            {(props.showLegend ?? series.length > 1) && <ChartLegend content={<ChartLegendContent />} />}
            {series.map((s, idx) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label || s.key}
                fill={safeChartColor(idx, s.color)}
                stackId={props.stacked ? 'stack' : undefined}
                radius={props.stacked ? 2 : 4}
              />
            ))}
          </RechartsBarChart>
        </ChartContainer>
      </ChartFrame>
    )
  },
})

export const LineChartComponent = defineComponent({
  name: 'LineChart',
  description: 'Multi-series line chart for trends over time or ordered categories.',
  props: z.object({
    data: z.array(dataRowSchema),
    xKey: z.string(),
    series: z.array(seriesSchema),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
    curve: z.enum(['monotone', 'linear', 'step']).optional(),
    showDots: z.boolean().optional(),
    showLegend: z.boolean().optional(),
    height: z.number().int().min(160).max(460).optional(),
  }),
  component: ({ props }) => {
    const data = props.data ?? []
    const series = props.series ?? []
    if (data.length === 0 || series.length === 0) return null
    const config = buildChartConfig(series)
    const height = Math.min(460, Math.max(160, props.height ?? 240))
    const curveType = props.curve === 'step' ? 'stepAfter' : props.curve ?? 'monotone'

    return (
      <ChartFrame title={props.title} subtitle={props.subtitle} icon={props.icon}>
        <ChartContainer config={config} className="w-full aspect-auto" style={{ height }}>
          <RechartsLineChart accessibilityLayer data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey={props.xKey} tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} width={44} tickMargin={4} />
            <ChartTooltip content={<ChartTooltipContent />} />
            {(props.showLegend ?? series.length > 1) && <ChartLegend content={<ChartLegendContent />} />}
            {series.map((s, idx) => (
              <Line
                key={s.key}
                type={curveType}
                dataKey={s.key}
                name={s.label || s.key}
                stroke={safeChartColor(idx, s.color)}
                strokeWidth={2}
                dot={props.showDots ? { r: 3 } : false}
                activeDot={{ r: 4 }}
              />
            ))}
          </RechartsLineChart>
        </ChartContainer>
      </ChartFrame>
    )
  },
})

export const AreaChartComponent = defineComponent({
  name: 'AreaChart',
  description: 'Gradient-filled area chart supporting single or stacked time-series trends.',
  props: z.object({
    data: z.array(dataRowSchema),
    xKey: z.string(),
    series: z.array(seriesSchema),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
    stacked: z.boolean().optional(),
    curve: z.enum(['monotone', 'linear', 'step']).optional(),
    showLegend: z.boolean().optional(),
    height: z.number().int().min(160).max(460).optional(),
  }),
  component: function AreaChartView({ props }) {
    const uid = useId().replace(/:/g, '')
    const data = props.data ?? []
    const series = props.series ?? []
    if (data.length === 0 || series.length === 0) return null
    const config = buildChartConfig(series)
    const height = Math.min(460, Math.max(160, props.height ?? 240))
    const curveType = props.curve === 'step' ? 'stepAfter' : props.curve ?? 'monotone'

    return (
      <ChartFrame title={props.title} subtitle={props.subtitle} icon={props.icon}>
        <ChartContainer config={config} className="w-full aspect-auto" style={{ height }}>
          <RechartsAreaChart accessibilityLayer data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
            <defs>
              {series.map((s, idx) => {
                const color = safeChartColor(idx, s.color)
                return (
                  <linearGradient key={s.key} id={`area-${uid}-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={color} stopOpacity={0.03} />
                  </linearGradient>
                )
              })}
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey={props.xKey} tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} width={44} tickMargin={4} />
            <ChartTooltip content={<ChartTooltipContent />} />
            {(props.showLegend ?? series.length > 1) && <ChartLegend content={<ChartLegendContent />} />}
            {series.map((s, idx) => (
              <Area
                key={s.key}
                type={curveType}
                dataKey={s.key}
                name={s.label || s.key}
                stroke={safeChartColor(idx, s.color)}
                fill={`url(#area-${uid}-${idx})`}
                strokeWidth={2}
                stackId={props.stacked ? 'stack' : undefined}
              />
            ))}
          </RechartsAreaChart>
        </ChartContainer>
      </ChartFrame>
    )
  },
})

export const PieChartComponent = defineComponent({
  name: 'PieChart',
  description: 'Pie or Donut chart showing proportional breakdown with optional center total metric.',
  props: z.object({
    data: z.array(
      z.object({
        name: z.string(),
        value: z.number(),
        color: z.string().optional(),
      }),
    ),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
    donut: z.boolean().optional().describe('Render as donut ring when true'),
    centerValue: z.string().optional().describe('Primary metric text inside donut center'),
    centerLabel: z.string().optional().describe('Caption under donut center value'),
    showLegend: z.boolean().optional(),
    height: z.number().int().min(180).max(420).optional(),
  }),
  component: ({ props }) => {
    const data = props.data ?? []
    if (data.length === 0) return null
    const config: ChartConfig = {}
    data.forEach((item, idx) => {
      config[item.name] = { label: item.name, color: safeChartColor(idx, item.color) }
    })
    const isDonut = props.donut ?? Boolean(props.centerValue || props.centerLabel)
    const height = Math.min(420, Math.max(180, props.height ?? 240))

    return (
      <ChartFrame title={props.title} subtitle={props.subtitle} icon={props.icon}>
        <ChartContainer config={config} className="w-full aspect-auto" style={{ height }}>
          <RechartsPieChart>
            <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="name" />} />
            {(props.showLegend ?? true) && <ChartLegend content={<ChartLegendContent nameKey="name" />} />}
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={isDonut ? '54%' : 0}
              outerRadius="82%"
              paddingAngle={isDonut ? 2 : 0}
              strokeWidth={2}
            >
              {data.map((entry, idx) => (
                <Cell key={`${entry.name}-${idx}`} fill={safeChartColor(idx, entry.color)} />
              ))}
              {isDonut && (props.centerValue || props.centerLabel) && (
                <Label
                  content={({ viewBox }) => {
                    if (!viewBox || !('cx' in viewBox) || !('cy' in viewBox)) return null
                    const cx = Number(viewBox.cx)
                    const cy = Number(viewBox.cy)
                    return (
                      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                        {props.centerValue && (
                          <tspan x={cx} y={cy - (props.centerLabel ? 4 : 0)} className="fill-foreground text-lg font-bold">
                            {props.centerValue}
                          </tspan>
                        )}
                        {props.centerLabel && (
                          <tspan x={cx} y={cy + 14} className="fill-muted-foreground text-[11px]">
                            {props.centerLabel}
                          </tspan>
                        )}
                      </text>
                    )
                  }}
                />
              )}
            </Pie>
          </RechartsPieChart>
        </ChartContainer>
      </ChartFrame>
    )
  },
})

export const RadarChartComponent = defineComponent({
  name: 'RadarChart',
  description: 'Multi-dimensional radar chart for comparing scores, attributes, or reading profiles.',
  props: z.object({
    data: z.array(dataRowSchema),
    angleKey: z.string().describe('Dimension label key'),
    series: z.array(seriesSchema),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
    showLegend: z.boolean().optional(),
    height: z.number().int().min(200).max(420).optional(),
  }),
  component: ({ props }) => {
    const data = props.data ?? []
    const series = props.series ?? []
    if (data.length === 0 || series.length === 0) return null
    const config = buildChartConfig(series)
    const height = Math.min(420, Math.max(200, props.height ?? 260))

    return (
      <ChartFrame title={props.title} subtitle={props.subtitle} icon={props.icon}>
        <ChartContainer config={config} className="w-full aspect-auto" style={{ height }}>
          <RechartsRadarChart data={data}>
            <PolarGrid />
            <PolarAngleAxis dataKey={props.angleKey} tick={{ fontSize: 11 }} />
            <ChartTooltip content={<ChartTooltipContent />} />
            {(props.showLegend ?? series.length > 1) && <ChartLegend content={<ChartLegendContent />} />}
            {series.map((s, idx) => {
              const color = safeChartColor(idx, s.color)
              return (
                <Radar
                  key={s.key}
                  name={s.label || s.key}
                  dataKey={s.key}
                  stroke={color}
                  fill={color}
                  fillOpacity={0.28}
                  strokeWidth={2}
                />
              )
            })}
          </RechartsRadarChart>
        </ChartContainer>
      </ChartFrame>
    )
  },
})

export const RadialBarChartComponent = defineComponent({
  name: 'RadialBarChart',
  description: 'Radial bar / circular gauge chart for progress, goal completion, or score comparison.',
  props: z.object({
    data: z.array(
      z.object({
        name: z.string(),
        value: z.number(),
        color: z.string().optional(),
      }),
    ),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
    showLegend: z.boolean().optional(),
    height: z.number().int().min(180).max(420).optional(),
  }),
  component: ({ props }) => {
    const data = (props.data ?? []).map((item, idx) => ({
      ...item,
      fill: safeChartColor(idx, item.color),
    }))
    if (data.length === 0) return null
    const config: ChartConfig = {}
    data.forEach(item => {
      config[item.name] = { label: item.name, color: item.fill }
    })
    const height = Math.min(420, Math.max(180, props.height ?? 240))

    return (
      <ChartFrame title={props.title} subtitle={props.subtitle} icon={props.icon}>
        <ChartContainer config={config} className="w-full aspect-auto" style={{ height }}>
          <RechartsRadialBarChart data={data} innerRadius="28%" outerRadius="92%" startAngle={90} endAngle={-270}>
            <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="name" />} />
            {(props.showLegend ?? true) && <ChartLegend content={<ChartLegendContent nameKey="name" />} />}
            <RadialBar dataKey="value" background cornerRadius={6} />
          </RechartsRadialBarChart>
        </ChartContainer>
      </ChartFrame>
    )
  },
})

export const ScatterChartComponent = defineComponent({
  name: 'ScatterChart',
  description: '2D scatter or bubble chart for correlation and quadrant analysis.',
  props: z.object({
    series: z.array(
      z.object({
        name: z.string(),
        color: z.string().optional(),
        points: z.array(
          z.object({
            x: z.number(),
            y: z.number(),
            z: z.number().optional().describe('Optional bubble radius weight'),
            label: z.string().optional(),
          }),
        ),
      }),
    ),
    xLabel: z.string().optional(),
    yLabel: z.string().optional(),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
    showLegend: z.boolean().optional(),
    height: z.number().int().min(180).max(440).optional(),
  }),
  component: ({ props }) => {
    const series = props.series ?? []
    if (series.length === 0) return null
    const config: ChartConfig = {}
    series.forEach((s, idx) => {
      config[s.name] = { label: s.name, color: safeChartColor(idx, s.color) }
    })
    const hasZ = series.some(s => s.points.some(p => typeof p.z === 'number'))
    const height = Math.min(440, Math.max(180, props.height ?? 250))

    return (
      <ChartFrame title={props.title} subtitle={props.subtitle} icon={props.icon}>
        <ChartContainer config={config} className="w-full aspect-auto" style={{ height }}>
          <RechartsScatterChart margin={{ top: 10, right: 14, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" dataKey="x" name={props.xLabel || 'X'} tickLine={false} axisLine={false} />
            <YAxis type="number" dataKey="y" name={props.yLabel || 'Y'} tickLine={false} axisLine={false} width={44} />
            {hasZ && <ZAxis type="number" dataKey="z" range={[40, 260]} />}
            <ChartTooltip cursor={{ strokeDasharray: '3 3' }} content={<ChartTooltipContent />} />
            {(props.showLegend ?? series.length > 1) && <ChartLegend content={<ChartLegendContent />} />}
            {series.map((s, idx) => (
              <Scatter key={s.name} name={s.name} data={s.points} fill={safeChartColor(idx, s.color)} />
            ))}
          </RechartsScatterChart>
        </ChartContainer>
      </ChartFrame>
    )
  },
})

export const ComposedChartComponent = defineComponent({
  name: 'ComposedChart',
  description: 'Combined bar + line + area chart with optional right Y-axis for multi-metric analysis.',
  props: z.object({
    data: z.array(dataRowSchema),
    xKey: z.string(),
    series: z.array(
      z.object({
        key: z.string(),
        label: z.string().optional(),
        type: z.enum(['bar', 'line', 'area']),
        color: z.string().optional(),
        rightAxis: z.boolean().optional().describe('Plot this series on the secondary right Y-axis'),
      }),
    ),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    icon: z.string().optional(),
    showLegend: z.boolean().optional(),
    height: z.number().int().min(180).max(460).optional(),
  }),
  component: ({ props }) => {
    const data = props.data ?? []
    const series = props.series ?? []
    if (data.length === 0 || series.length === 0) return null
    const config = buildChartConfig(series)
    const hasRightAxis = series.some(s => s.rightAxis)
    const height = Math.min(460, Math.max(180, props.height ?? 250))

    return (
      <ChartFrame title={props.title} subtitle={props.subtitle} icon={props.icon}>
        <ChartContainer config={config} className="w-full aspect-auto" style={{ height }}>
          <RechartsComposedChart accessibilityLayer data={data} margin={{ top: 8, right: hasRightAxis ? 12 : 10, left: 4, bottom: 4 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey={props.xKey} tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis yAxisId="left" tickLine={false} axisLine={false} width={44} />
            {hasRightAxis && <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} width={44} />}
            <ChartTooltip content={<ChartTooltipContent />} />
            {(props.showLegend ?? true) && <ChartLegend content={<ChartLegendContent />} />}
            {series.map((s, idx) => {
              const color = safeChartColor(idx, s.color)
              const axisId = s.rightAxis ? 'right' : 'left'
              if (s.type === 'bar') {
                return <Bar key={s.key} yAxisId={axisId} dataKey={s.key} name={s.label || s.key} fill={color} radius={4} />
              }
              if (s.type === 'area') {
                return (
                  <Area
                    key={s.key}
                    yAxisId={axisId}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label || s.key}
                    stroke={color}
                    fill={color}
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                )
              }
              return (
                <Line
                  key={s.key}
                  yAxisId={axisId}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label || s.key}
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                />
              )
            })}
          </RechartsComposedChart>
        </ChartContainer>
      </ChartFrame>
    )
  },
})

export const chartComponents = [
  BarChartComponent,
  LineChartComponent,
  AreaChartComponent,
  PieChartComponent,
  RadarChartComponent,
  RadialBarChartComponent,
  ScatterChartComponent,
  ComposedChartComponent,
]
