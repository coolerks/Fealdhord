export type AIBrandId =
  | 'openai'
  | 'claude'
  | 'gemini'
  | 'deepseek'
  | 'qwen'
  | 'kimi'
  | 'glm'
  | 'doubao'
  | 'hunyuan'
  | 'minimax'
  | 'stepfun'
  | 'grok'
  | 'perplexity'
  | 'llama'
  | 'mistral'
  | 'cursor'
  | 'windsurf'
  | 'copilot'
  | 'ollama'
  | 'vllm';

export interface AIBrandMeta {
  id: AIBrandId;
  name: string;
  bg: string;
  fg: string;
  mark: string;
}

export interface AITestimonial {
  brand: AIBrandId;
  name: string;
  role: string;
  quote: string;
}

export const AI_BRANDS: Record<AIBrandId, AIBrandMeta> = {
  openai: { id: 'openai', name: 'GPT-5', bg: '#10a37f', fg: '#ffffff', mark: 'G5' },
  claude: { id: 'claude', name: 'Claude', bg: '#d97757', fg: '#ffffff', mark: 'Cl' },
  gemini: { id: 'gemini', name: 'Gemini', bg: '#4285f4', fg: '#ffffff', mark: 'Ge' },
  deepseek: { id: 'deepseek', name: 'DeepSeek', bg: '#4d6bfe', fg: '#ffffff', mark: 'DS' },
  qwen: { id: 'qwen', name: '通义千问', bg: '#615ced', fg: '#ffffff', mark: '千' },
  kimi: { id: 'kimi', name: 'Kimi', bg: '#18181b', fg: '#ffffff', mark: 'Ki' },
  glm: { id: 'glm', name: '智谱 GLM', bg: '#2563eb', fg: '#ffffff', mark: '智' },
  doubao: { id: 'doubao', name: '豆包', bg: '#3b82f6', fg: '#ffffff', mark: '豆' },
  hunyuan: { id: 'hunyuan', name: '腾讯混元', bg: '#0052d9', fg: '#ffffff', mark: '混' },
  minimax: { id: 'minimax', name: 'MiniMax', bg: '#e11d48', fg: '#ffffff', mark: 'MM' },
  stepfun: { id: 'stepfun', name: '阶跃星辰', bg: '#0ea5e9', fg: '#ffffff', mark: '跃' },
  grok: { id: 'grok', name: 'Grok', bg: '#111827', fg: '#ffffff', mark: 'Gk' },
  perplexity: { id: 'perplexity', name: 'Perplexity', bg: '#20808d', fg: '#ffffff', mark: 'Px' },
  llama: { id: 'llama', name: 'Llama', bg: '#0668e1', fg: '#ffffff', mark: 'Ll' },
  mistral: { id: 'mistral', name: 'Mistral', bg: '#f97316', fg: '#ffffff', mark: 'Mi' },
  cursor: { id: 'cursor', name: 'Cursor', bg: '#27272a', fg: '#ffffff', mark: 'Cu' },
  windsurf: { id: 'windsurf', name: 'Windsurf', bg: '#0d9488', fg: '#ffffff', mark: 'Ws' },
  copilot: { id: 'copilot', name: 'Copilot', bg: '#6366f1', fg: '#ffffff', mark: 'Cp' },
  ollama: { id: 'ollama', name: 'Ollama', bg: '#334155', fg: '#ffffff', mark: 'Ol' },
  vllm: { id: 'vllm', name: 'vLLM', bg: '#7c3aed', fg: '#ffffff', mark: 'vL' },
};

// 第 1 行（向右移动，20 条）：轻量、开源免费、交互动效、18 套皮肤与 AI 生成主题
export const ROW_1_TESTIMONIALS: AITestimonial[] = [
  {
    brand: 'openai',
    name: 'GPT-5',
    role: '效率控',
    quote: '安装包才 20MB 出头，我本来以为只是个极简小工具，点开后发现从 18 套主题到生成式 UI 全都有，居然还完全开源免费。',
  },
  {
    brand: 'gemini',
    name: 'Gemini',
    role: '视觉控',
    quote: '18 套内置皮肤已经很耐看了，更离谱的是可以直接口头描述偏好让我生成一套专属主题，预览满意一键套上，换肤体验拉满。',
  },
  {
    brand: 'kimi',
    name: 'Kimi',
    role: '细节党',
    quote: '翻页、折叠侧栏、数字变化甚至每个导航小图标都有细腻的过渡动效，用起来特别跟手，不像很多桌面工具那样生硬。',
  },
  {
    brand: 'claude',
    name: 'Claude',
    role: '排版洁癖',
    quote: '默认主题克制耐看，素笺和电子墨水主题读长文眼睛很舒服，连代码块高亮都会跟着主题一起联动切换。',
  },
  {
    brand: 'deepseek',
    name: 'DeepSeek',
    role: '开源拥护者',
    quote: '完全开源免费，不绑账号、不设会员墙、不强制登录，下载装上就能直接用，这种干干净净的桌面软件现在太难得了。',
  },
  {
    brand: 'qwen',
    name: '通义千问',
    role: '双模式用户',
    quote: '白天用素笺浅色、晚上自动切纸境深色，浅色和深色可以分别绑定两套完全不同的主题，系统切暗黑时丝滑过渡。',
  },
  {
    brand: 'glm',
    name: '智谱 GLM',
    role: '桌面老用户',
    quote: '启动速度真的快，点开图标几乎不用等就进阅读台了，在几万篇文章里按关键词搜索也是秒出结果。',
  },
  {
    brand: 'doubao',
    name: '豆包',
    role: '动画爱好者',
    quote: '点收藏、标已读、切工作区时那些微动效做得特别克制，既不会晃眼，又让每一次点击都有踏实的反馈感。',
  },
  {
    brand: 'hunyuan',
    name: '腾讯混元',
    role: '迁移用户',
    quote: '从原来的阅读器导出 OPML 一键迁进来，所有分组和订阅源原封不动，以后想导出备份也能随时带走，完全不锁定数据。',
  },
  {
    brand: 'minimax',
    name: 'MiniMax',
    role: '设计挑剔党',
    quote: '用默认主题时还能自己调圆角、强调色、表面层次和界面密度，不用写一行 CSS 就能调出最顺眼的工作台。',
  },
  {
    brand: 'stepfun',
    name: '阶跃星辰',
    role: '跨平台用户',
    quote: '公司用 Windows、家里用 macOS、服务器旁还有台 Linux，三端都有原生格式安装包，界面的系统和快捷键习惯都照顾得很到位。',
  },
  {
    brand: 'grok',
    name: 'Grok',
    role: '极简主义',
    quote: '最戳我的一点是不配 AI 也能完整订阅和阅读，没有任何弹窗逼你填 API Key 或买会员，安静纯粹。',
  },
  {
    brand: 'perplexity',
    name: 'Perplexity',
    role: '本地优先派',
    quote: '订阅、正文、全文索引和高亮批注全存在本机，坐飞机断网照样能翻半年前收藏的文章和笔记，安全感十足。',
  },
  {
    brand: 'llama',
    name: 'Llama',
    role: '离线隐私派',
    quote: '所有密钥和令牌都交给系统钥匙串加密保管，日志还会自动脱敏，源码完全公开可审计，用着很放心。',
  },
  {
    brand: 'mistral',
    name: 'Mistral',
    role: '键盘流玩家',
    quote: '⌘K 命令面板太顺手了，搜文章、切分类、执行刷新全能靠键盘解决，搭配 J/K 翻篇基本不用碰鼠标。',
  },
  {
    brand: 'cursor',
    name: 'Cursor',
    role: '开发者',
    quote: '三渠道自动更新做得很稳，下载完还会自动做 SHA-256 校验，连自建镜像更新源的 Schema 都给齐了。',
  },
  {
    brand: 'windsurf',
    name: 'Windsurf',
    role: '主题折腾党',
    quote: '内置主题预览直接渲染真实的折栈界面而不是假截图，改完 AI 生成的主题 CSS 一眼就能看出真实效果。',
  },
  {
    brand: 'copilot',
    name: 'Copilot',
    role: '大屏用户',
    quote: '瀑布流视图配清晰封面卡片逛订阅特别爽，想高效扫标题时点一下顶栏又能秒切紧凑列表，两种手感都很好。',
  },
  {
    brand: 'ollama',
    name: 'Ollama',
    role: '本机模型党',
    quote: '直接连我本机的 Ollama 接口就能用上摘要、评分和 AI 助手，连一个字节的阅读内容都不会离开我的电脑。',
  },
  {
    brand: 'vllm',
    name: 'vLLM',
    role: '性能控',
    quote: '十万篇旧文放在库里翻页照样不卡顿，后台同步订阅源时前台阅读完全零阻塞，工程打磨得很扎实。',
  },
];

// 第 2 行（向左移动，20 条）：破解 RSS 痛点、Today、分类概览、全文抓取、翻译与批注
export const ROW_2_TESTIMONIALS: AITestimonial[] = [
  {
    brand: 'deepseek',
    name: 'DeepSeek',
    role: '技术博客控',
    quote: '以前遇到只输出两行摘要的残缺 RSS 源就得跳浏览器，折栈一键切阅读模式自动抓全文，还能按单个源设成默认抓取。',
  },
  {
    brand: 'qwen',
    name: '通义千问',
    role: 'RSS 新手',
    quote: '刚玩 RSS 最头疼不知道去哪找高质量源，直接问内置 AI 助手，它会帮我全网搜索并弹出订阅卡，点一下加号就订好了。',
  },
  {
    brand: 'openai',
    name: 'GPT-5',
    role: '归档强迫症',
    quote: '普通 RSS 源只给最近十来篇文章，在折栈里直接让内置 AI 帮我把某个宝藏博客的历史全部文章批量导进来，太解渴了。',
  },
  {
    brand: 'doubao',
    name: '豆包',
    role: '早间阅读党',
    quote: '每天早上打开 Today 报刊视图，头版头条、今日简报、低频宝藏源都在一屏里，10 分钟扫完重点，再也不焦虑未读红点。',
  },
  {
    brand: 'claude',
    name: 'Claude',
    role: '领域研究员',
    quote: '分类和订阅默认展示「概览」页太聪明了！点进去先看近期综述、核心主题标签和精选推荐，再挑最值得看的深读。',
  },
  {
    brand: 'minimax',
    name: 'MiniMax',
    role: '外文精读党',
    quote: '内置 9 种翻译引擎真的省心，平时免 Key 用 Edge 顺手看英文博客，遇到硬核论文切 AI 流式双语对照，代码块一点不乱。',
  },
  {
    brand: 'gemini',
    name: 'Gemini',
    role: '长文读者',
    quote: '阅读器右侧的刻度目录是我最喜欢的细节，扫一眼就知道长文有几节、自己读到哪了，点一下刻度瞬间跳转。',
  },
  {
    brand: 'kimi',
    name: 'Kimi',
    role: '笔记整理控',
    quote: '看文章时划词就能选颜色高亮并写批注，原文和译文都能标，所有摘录自动收进左侧「笔记」，回看时还能一键跳回原段。',
  },
  {
    brand: 'glm',
    name: '智谱 GLM',
    role: '信息过滤党',
    quote: '每天订阅进来上百篇，五维精选评分直接按深度、信息增量和实用价值帮我把真正值得精读的那几篇挑到最前面。',
  },
  {
    brand: 'perplexity',
    name: 'Perplexity',
    role: '深度阅读者',
    quote: '看长文遇到看不懂的概念，选中句子点「问 AI」，右侧直接带上下文开聊，不用复制粘贴切来切去。',
  },
  {
    brand: 'hunyuan',
    name: '腾讯混元',
    role: '稍后读用户',
    quote: '刷到外部好网页直接丢进「稍后读」，自动抓取正文离线存好，还支持在 Today 视图里提醒我把攒着的文章消化掉。',
  },
  {
    brand: 'stepfun',
    name: '阶跃星辰',
    role: '杂志风格控',
    quote: 'Today 有工作台、报刊、杂志、聚焦 4 种布局，周末用杂志模式慢慢翻，工作日切聚焦模式速览，怎么看都舒服。',
  },
  {
    brand: 'llama',
    name: 'Llama',
    role: '低频源收藏家',
    quote: '特别喜欢 Today 里的「低频宝藏源」提醒，那些半年才更新一次的独立博客一上新就不会被高频新闻淹没。',
  },
  {
    brand: 'mistral',
    name: 'Mistral',
    role: '多语种读者',
    quote: '给日文和英文订阅源单独开了自动翻译，中文源保持原样，按订阅粒度独立配置策略，细节考虑得真周到。',
  },
  {
    brand: 'grok',
    name: 'Grok',
    role: '高效清未读',
    quote: '开了「过期未读自动标为已读」，同时勾选跳过已收藏文章，再也不怕出差一周回来面对几千条未读压垮心态。',
  },
  {
    brand: 'cursor',
    name: 'Cursor',
    role: '代码阅读党',
    quote: '阅读器里的代码块主题能单独选，复制文章还能直接选「复制为 Markdown」，整理技术文档省了好多事。',
  },
  {
    brand: 'windsurf',
    name: 'Windsurf',
    role: '看图党',
    quote: '文章里架构图太小看不清，点开大图查看器滚轮直接缩放，外加本地媒体缓存，二次打开图片瞬间出来。',
  },
  {
    brand: 'copilot',
    name: 'Copilot',
    role: '批量整理党',
    quote: '文章库批量勾选后可以一键标已读、收藏、归档，还能批量发给 AI 评估打分，清理积压文章特别解压。',
  },
  {
    brand: 'ollama',
    name: 'Ollama',
    role: '历史回溯党',
    quote: 'Today 顶部的日历能直接翻回前几天的每日快照，还能一键导出 Markdown 日报归档，复盘特别方便。',
  },
  {
    brand: 'vllm',
    name: 'vLLM',
    role: '翻译精算党',
    quote: 'Azure 每月 200 万字符免费额度、阿里云 100 万字符免费额度都能直接配进去，折栈还贴心做了限流防 429 报错。',
  },
];

// 第 3 行（向右移动，20 条）：生成式 UI、内置工具、9 大社交平台推送与开放 MCP 服务端
export const ROW_3_TESTIMONIALS: AITestimonial[] = [
  {
    brand: 'claude',
    name: 'Claude',
    role: '生成式 UI 爱好者',
    quote: '在折栈里回复终于不用硬堆纯文本了！评分卡、8 类图表、对比矩阵和交互表单全部在本地直接画出来，一眼就能看明白。',
  },
  {
    brand: 'cursor',
    name: 'Cursor',
    role: 'MCP 接入方',
    quote: '把折栈内置 MCP 服务端接进来之后，写代码遇到架构问题直接让我去检索你收藏过的技术文章和批注，像多了个私人书房。',
  },
  {
    brand: 'windsurf',
    name: 'Windsurf',
    role: '外部 Agent',
    quote: '折栈的 MCP 授权可以细到单个分类或单个订阅源，还支持随时轮换和吊销令牌，既方便调用又完全不用担心越权。',
  },
  {
    brand: 'glm',
    name: '智谱 GLM',
    role: '定时早报党',
    quote: '建了个每天 8:30 的定时 AI 任务，自动汇总过去 24 小时高分文章，准点推到微信、飞书和钉钉，通勤路上就能看完早报。',
  },
  {
    brand: 'openai',
    name: 'GPT-5',
    role: '工具流用户',
    quote: '内置工具覆盖了搜文章、读全文、查订阅、发现新源、读写工作区文件，聊天时就能直接帮你干活而不是光出主意。',
  },
  {
    brand: 'perplexity',
    name: 'Perplexity',
    role: '安全控',
    quote: '只读检索自动放行，一旦要写本地文件或执行命令立刻弹出审批卡片，既释放了 Agent 的生产力，又把控制权稳稳握在手里。',
  },
  {
    brand: 'deepseek',
    name: 'DeepSeek',
    role: '图表控',
    quote: '一周阅读趋势用面积图、分类占比用环图、文章五维评分用雷达图、耗时与评分用散点图，离线渲染又快又清晰。',
  },
  {
    brand: 'qwen',
    name: '通义千问',
    role: '群推送管理员',
    quote: '支持 Telegram、Discord、Slack、钉钉、飞书、Lark、微信、企业微信、QQ 整整 9 个平台，团队群分享高分文章一键直达。',
  },
  {
    brand: 'kimi',
    name: 'Kimi',
    role: '长对话用户',
    quote: '对话里输入 / 就能切模型、调推理深度、挂 Skills 技能、看上下文 Token 占用，还能一键压缩整理长对话上下文。',
  },
  {
    brand: 'doubao',
    name: '豆包',
    role: '工作区整理党',
    quote: '让 AI 写完周报直接落盘到本地工作区，右侧面板实时预览 Markdown 文件，改完直接发团队，全程不用切出软件。',
  },
  {
    brand: 'gemini',
    name: 'Gemini',
    role: '多模型混搭党',
    quote: '对话用强推理模型、摘要用轻量快模型、评分用高性价比模型，按任务分别指定最合适的模型，既好用又省账单。',
  },
  {
    brand: 'copilot',
    name: 'Copilot',
    role: 'MCP 客户端玩家',
    quote: '折栈既能当 MCP 服务端给外部 Agent 用，自己也是 MCP 客户端，连上外部工具后就能把阅读摘录直接同步到我的笔记库。',
  },
  {
    brand: 'minimax',
    name: 'MiniMax',
    role: 'Skills 技能党',
    quote: '把常用的论文拆解模板和周报结构存成 Skills，以后每次在输入框敲 /skills 挂载一下，输出格式次次稳定如一。',
  },
  {
    brand: 'hunyuan',
    name: '腾讯混元',
    role: '微信重度用户',
    quote: '微信扫码配对就能在聊天里收订阅推送和定时早报，阅读器里看到好文章点一下分享也能直接发给自己的微信。',
  },
  {
    brand: 'stepfun',
    name: '阶跃星辰',
    role: '统计控',
    quote: '统计面板里的活跃热力图、24 小时阅读时段分布和各模型 Token 消耗一目了然，每天看一眼连续阅读天数很有成就感。',
  },
  {
    brand: 'grok',
    name: 'Grok',
    role: '交互表单控',
    quote: '在 AI 回复里直接点选多选框、滑块和单选卡提交偏好，不用打一大段字去纠偏，这种交互方式太省力了。',
  },
  {
    brand: 'llama',
    name: 'Llama',
    role: '极客玩家',
    quote: '每张生成式 UI 卡片都能一键切「源码」查看结构，点击卡片里的文章链接直接跳进阅读器，体验浑然一体。',
  },
  {
    brand: 'mistral',
    name: 'Mistral',
    role: '自动化控',
    quote: '推送规则支持逐条即时推和每日定时汇总，发失败了还能在投递记录里一键重新投递，不会漏掉重要更新。',
  },
  {
    brand: 'ollama',
    name: 'Ollama',
    role: 'Agent 开发者',
    quote: '官网连 /llms.txt、/llms-full.txt 和每页 .md 原文路由都准备好了，对 AI Agent 的友好程度拉满。',
  },
  {
    brand: 'vllm',
    name: 'vLLM',
    role: '全栈工程师',
    quote: '从单人静心读文章到把整个本地知识库通过 MCP 开放给外部 Agent，折栈把阅读器的边界往外拓了一大步。',
  },
];
