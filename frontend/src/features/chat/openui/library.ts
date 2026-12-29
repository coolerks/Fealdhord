import { createLibrary } from '@openuidev/react-lang'
import { openuiActions } from './actions'
import { chartComponents } from './components-charts'
import { displayComponents } from './components-display'
import { domainComponents } from './components-domain'
import { formComponents } from './components-forms'
import { layoutComponents } from './components-layout'

export const openuiLibrary = createLibrary({
  root: 'Stack',
  components: [
    ...layoutComponents,
    ...displayComponents,
    ...chartComponents,
    ...formComponents,
    ...domainComponents,
  ],
  actions: openuiActions,
  componentGroups: [
    {
      name: 'Layout',
      components: ['Stack', 'Grid', 'Card', 'Tabs', 'TabItem', 'Accordion', 'AccordionItem', 'Collapsible', 'Separator', 'ScrollBox'],
    },
    {
      name: 'Display',
      components: ['Icon', 'Badge', 'MetricCard', 'Callout', 'DataTable', 'ComparisonMatrix', 'Timeline', 'Steps', 'ProgressBar', 'KeyValueList', 'CodeSnippet', 'MarkdownText', 'EmptyState'],
    },
    {
      name: 'Charts',
      components: ['BarChart', 'LineChart', 'AreaChart', 'PieChart', 'RadarChart', 'RadialBarChart', 'ScatterChart', 'ComposedChart'],
    },
    {
      name: 'Forms & Interactions',
      components: ['Form', 'FormField', 'TextInput', 'TextArea', 'SelectField', 'SwitchField', 'CheckboxGroup', 'RadioGroup', 'SegmentedField', 'SliderField', 'RatingField', 'TagInput', 'Button'],
    },
    {
      name: 'Fealdhord Domain',
      components: ['ArticleCard', 'ArticleList', 'FeedCard', 'FeedSubscribeCard', 'FeedSubscribeList', 'MCPMarketCard', 'MCPMarketList', 'SkillMarketCard', 'SkillMarketList', 'HighlightCard', 'ScoreBreakdown', 'BriefingCard', 'WorkspaceFileCard', 'StatsRow', 'DailyDigestCard', 'TopicClusterCard', 'ReadingPaceCard', 'OnThisDayCard', 'RareGemCard'],
    },
  ],
})

export const openuiPromptOptions = {
  preamble:
    'You can embed interactive generative UI inside normal Markdown responses by wrapping OpenUI Lang code in ```openui ... ``` fenced code blocks. Only use ```openui when structured cards, charts, comparison tables, Fealdhord domain cards, or interactive forms clearly improve readability over plain text; write regular prose in normal Markdown outside the fence.',
  additionalRules: [
    'STRICT SYNTAX: Use ONLY line-based assignments `name = Component(arg1, arg2, ...)` with POSITIONAL arguments and `root = Stack([...])` on line 1. To skip an optional positional argument, pass `null` (NEVER `undefined`). NEVER use curly-brace JSX/SwiftUI blocks like `Stack(...) { ... }` or named arguments like `gap="md"` or `title: "..."`.',
    'STRICT COMPONENT NAMES: Use ONLY component names declared in Component Signatures above. NEVER invent unlisted names such as `CardHeader`, `TextContent`, `Markdown`, `Table`, `Metric`, `Article`, or `Text` — use `Card`, `MarkdownText`, `DataTable`, `MetricCard`, `ArticleCard`, `ArticleList` instead.',
    'All `icon` props accept any standard Lucide kebab-case icon name (e.g. `sparkles`, `book-open`, `trending-up`, `bar-chart-3`, `check-circle-2`, `clock`, `star`, `filter`, `rss`, `folder`).',
    'Prefer Stack as root; wrap charts and grouped content cleanly inside Card or Grid.',
    'For interactive decisions or multi-field collection, use Form with FormField + shadcn inputs (SelectField, RadioGroup, CheckboxGroup, SliderField, SwitchField, TextInput, etc.) so submitting sends structured formState back via @ToAssistant.',
    'Declare a reactive variable with $topic = "default" and pass it in a field value slot, for example TextInput("topic", "Topic", "text", $topic). Bind another component to the same variable to display its current value.',
    'Use @Set($topic, "new") and @Reset($topic) in Button actions for local changes. @Reset restores the declared default.',
    'When referencing articles, feeds, or workspace files retrieved from tools, pass their real articleId, feedId, or path to ArticleCard, FeedCard, HighlightCard, or WorkspaceFileCard.',
    'When recommending RSS feeds to subscribe to, prefer FeedSubscribeList + FeedSubscribeCard with verified URLs from feed.discover (shows site favicon and trailing + subscribe button).',
    'When presenting MCP servers or skills from marketplace.search_mcp / marketplace.search_skills, prefer MCPMarketList + MCPMarketCard or SkillMarketList + SkillMarketCard so users can inspect and install directly.',
  ],
  examples: [
    `root = Stack([stats, chart, form], "vertical", "md")
stats = StatsRow([{label: "本周阅读", value: 18, unit: "篇", icon: "book-open", delta: "+20%"}, {label: "平均评分", value: 84, unit: "分", icon: "star"}])
chart = BarChart([{day: "周一", count: 4}, {day: "周二", count: 6}, {day: "周三", count: 8}], "day", [{key: "count", label: "阅读篇数"}], "近期阅读趋势", null, {icon: "bar-chart-3", height: 220})
form = Form("reading_pref", [topicField, limitField], "定制下一期简报", "选择偏好后点击生成", "sliders-horizontal", "生成简报", "请按我选择的条件生成阅读简报")
topicField = FormField("关注主题", SelectField("topics", [{value: "ai", label: "AI 与工程"}, {value: "design", label: "产品设计"}, {value: "rust", label: "Rust 系统"}], true, "搜索或选择主题"))
limitField = FormField("推荐篇数", SliderField("limit", 3, 20, 1, " 篇", 8))`,
  ],
}
