import { useLocale, useUI } from '@/i18n'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatedGlyph } from '@/components/animated-glyph'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Kbd } from '@/components/ui/kbd'
import { Textarea } from '@/components/ui/textarea'
import { defaultZone, FlagField, Selection, TextField, time, toggle, zones } from '@/features/notifications/notification-fields'
import { native } from '@/lib/native'
import { BUILTIN_INBOX_CHANNEL_ID, notify } from '@/lib/notifications'
import { navigationAPI, navigationQueryKey } from '@/lib/navigation-api'
import { NotificationVerification } from './NotificationVerification'
import { ConfirmDialog, SettingCard, SettingEmpty, SettingRow, SettingSection, StatusBadge } from './settings-primitives'
import * as api from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/api'
import type { Channel, ChannelInput, PairingStatus, Rule, WeChatBinding } from '../../../bindings/github.com/coolerks/Fealdhord/internal/notification/models'

const key = ['notifications']
const pairingCommand = '配对'
const pairingInstructions: Record<string, string> = {
  telegram: '在 Telegram 里给机器人发送「配对」。要绑定群聊，请在机器人能接收消息的群里发送。',
  qq: '私聊发送「配对」，或在普通 QQ 群、QQ 频道的文字子频道中 @机器人并发送「配对」。',
  discord: '在 Discord 里私信机器人「配对」。',
  slack: '在 Slack 应用中启用 Socket Mode 并订阅 message.im，再私聊机器人发送「配对」。',
  dingtalk: '用同一企业内部应用的 Client ID 和 Client Secret 连接。在「应用能力 → 机器人」将消息接收模式设为 Stream 模式，发布版本后确认应用对你的账号可见。连接就绪后，私聊机器人发送「配对」。',
  feishu: '长连接就绪后，请私聊机器人，单独发送「配对」。',
  lark: '长连接就绪后，请私聊机器人，单独发送「配对」。',
  wecom: '点「开始配对」建立长连接。连接就绪后，在企业微信私聊智能机器人，单独发送「配对」。',

}
const wecomBotDocs = 'https://open.work.weixin.qq.com/help2/pc/cat?doc_id=21657'
const wecomBotSteps = '在企业微信的**智能专区 → 智能机器人**创建机器人，选择 **API 模式**和**长连接**，复制 **Bot ID** 和 **Secret** 填入折栈。通过机器人详情中的链接或二维码打开私聊。回到折栈点**下一步 → 开始配对**，连接就绪后在私聊发送`配对`，再勾选收件目标。请为折栈使用独立的机器人，同一个 Bot ID 只能有一个连接。'
const terminalWeChatStatuses = ['connected', 'expired', 'verify_code_blocked', 'binded_redirect']
const larkAppSteps = (portal: string, url: string) =>
  `在 [${portal}](${url}) 创建企业自建应用并开启机器人。在权限管理中开通**获取用户发给机器人的单聊消息**（\`im:message.p2p_msg:readonly\`）和**以应用的身份发消息**（\`im:message:send_as_bot\`）。在折栈填入 **AppID** 和 **AppSecret**，点**下一步**，再点**开始配对**建立长连接。回到开放平台，在**事件与回调**中选择**使用长连接接收事件**，添加\`im.message.receive_v1\`，设置应用可用范围并发布。回到折栈确认长连接就绪，再私聊机器人发送\`配对\`。`
const larkWebhookSteps = '在目标群的 **设置 → 群机器人** 里添加自定义机器人，把 **Webhook 网址**填到下方；如果开启了签名校验，把**加签密钥**也填上。需要发送图片的话，可再填上用于上传图片的应用 **AppID** 和 **AppSecret**。'
const platforms: { value: string; label: string; steps: string; docs?: string; webhookDocs?: string; webhookSteps?: string }[] = [
  {
    value: 'telegram', label: 'Telegram',
    docs: 'https://core.telegram.org/bots/tutorial#obtain-your-bot-token',
    steps: '在 Telegram 里搜索`@BotFather`并发送`/newbot`，按提示创建机器人后，把收到的 **Bot Token** 填到下方。点**下一步**开始配对，然后去跟这个机器人私聊，点**开始**并发送`配对`；如果想推送到群里，把机器人拉进群再在群里发送`配对`（需把机器人设为管理员或关闭隐私模式，让它能收到群消息）。',
  },
  {
    value: 'discord', label: 'Discord',
    docs: 'https://docs.discord.com/developers/quick-start/getting-started',
    webhookDocs: 'https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks',
    steps: '去 [Discord Developer Portal](https://discord.com/developers/applications) 创建一个应用，在 **Bot** 页面复制 **Bot Token** 填到下方，并把机器人邀请进你所在的服务器（服务器设置需允许成员私信）。点**下一步**开始配对后，在 Discord 里私信机器人发送`配对`。',
    webhookSteps: '在 Discord 打开想收通知的文字频道，进入 **编辑频道 → 集成 → Webhook**，新建一个 Webhook 并复制网址，填到下方 **Webhook URL** 即可。',
  },
  {
    value: 'slack', label: 'Slack',
    docs: 'https://docs.slack.dev/apis/events-api/using-socket-mode/',
    webhookDocs: 'https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/',
    steps: '在 [Slack 应用后台](https://api.slack.com/apps) 做三件事：1）在 **OAuth & Permissions** 给机器人加上`im:history`、`im:write`、`chat:write`权限，安装到工作区拿到 **xoxb-** 开头的 **Bot Token**；2）打开 **Socket Mode**，生成一个带`connections:write`权限的 **xapp-** 令牌；3）在 **Event Subscriptions** 开启订阅并添加`message.im`。把两个令牌填到下方，点**下一步**开始配对后，去 Slack 私聊机器人发送`配对`。',
    webhookSteps: '在 [Slack 应用后台](https://api.slack.com/apps) 启用 **Incoming Webhooks**，把它添加到工作区并选好要收消息的频道，把生成的 **Webhook 网址**填到下方即可。',
  },
  {
    value: 'dingtalk', label: '钉钉',
    docs: 'https://open-dingtalk.github.io/developerpedia/docs/explore/tutorials/stream/bot/nodejs/create-bot/',
    webhookDocs: 'https://open.dingtalk.com/document/group/custom-robot-access',
    steps: '在 [钉钉开发者后台](https://open-dev.dingtalk.com/) 创建企业内部应用，启用机器人，消息接收模式选 **Stream 模式**。在应用的**权限管理**中开通**企业内机器人发送消息权限**，用于主动发送通知和收件校验码。发布应用，并把收件人加入应用可见范围。从**应用信息**复制 **Client ID**（原 AppKey）和 **Client Secret**（原 AppSecret），分别填入下方同名字段。点**下一步**，再点**开始配对**。连接就绪后，在钉钉私聊机器人发送`配对`。',
    webhookSteps: '在钉钉群设置里添加一个**自定义**群机器人，把 **Webhook 网址**填到下方；如果安全设置选了**加签**，把**加签密钥**也一起填上。',
  },
  {
    value: 'feishu', label: '飞书',
    docs: 'https://open.feishu.cn/document/home/develop-a-bot-in-5-minutes/step-1-create-app-and-enable-robot-capabilities',
    webhookDocs: 'https://open.feishu.cn/document/client-docs/bot-v3/add-custom-bot?lang=zh-CN',
    steps: larkAppSteps('飞书开放平台', 'https://open.feishu.cn/app'), webhookSteps: larkWebhookSteps,
  },
  {
    value: 'lark', label: 'Lark',
    docs: 'https://open.larksuite.com/document/home/develop-a-bot-in-5-minutes/step-1-create-app-and-enable-robot-capabilities',
    webhookDocs: 'https://open.larksuite.com/document/uAjLw4CM/ukTMukTMukTM/bot-v3/use-custom-bots-in-a-group',
    steps: larkAppSteps('Lark 开放平台', 'https://open.larksuite.com/app'), webhookSteps: larkWebhookSteps,
  },
  {
    value: 'wechat', label: '微信',
    steps: '先点下方的**生成微信二维码**，用手机微信扫码并确认授权（如果微信弹出验证码，把它填回这里的**微信验证码**框并确认）。授权后点**下一步**，用刚才扫码的微信号在`微信 ClawBot`聊天窗口里发送`配对`。',
  },
  {
    value: 'wecom', label: '企业微信',
    docs: 'https://hiflow.tencent.com/docs/applications/wwx-app/',
    webhookDocs: 'https://cloud.tencent.com/document/product/1759/128391',
    steps: '去 [企业微信管理后台](https://work.weixin.qq.com/) 建一个自建应用，并把要收消息的同事加到应用的**可见范围**里。把 **CorpID**、**应用 Secret** 和 **AgentID** 填到下方，点**下一步**后选**跳过配对**，在下一页直接填写成员 **UserID**（一行一个）。',
    webhookSteps: '在企业微信的目标群里打开 **群设置 → 群机器人 → 添加机器人**，把复制到的 **Webhook 网址**填到下方即可。',
  },
  {
    value: 'qq', label: 'QQ',
    docs: 'https://bot.qq.com/',
    steps: '去 [QQ 开放平台](https://q.qq.com/) 创建机器人，把拿到的 **AppID** 和 **AppSecret** 填到下方，并在平台的**事件订阅与回调地址**里把接收方式选为 **WebSocket**。还在开放平台沙箱里测试时，接入环境选**沙箱（未上线测试）**，上线后选**正式环境**。点**下一步**开始配对后，私聊机器人发送`配对`，或在测试群、文字子频道里 **@机器人** 并发送`配对`。',
  },
]
function CopyableKbd({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => { if (timer.current !== undefined) window.clearTimeout(timer.current) }, [])
  return (
    <SimpleTooltip content={copied ? '已复制' : `点击复制 ${value}`}>
      <button
        type="button"
        aria-label={`复制 ${value}`}
        className="mx-0.5 inline-flex align-baseline rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        onClick={() => {
          void native.copy(value).then(() => {
            setCopied(true)
            void notify(`已复制 ${value}`)
            if (timer.current !== undefined) window.clearTimeout(timer.current)
            timer.current = window.setTimeout(() => setCopied(false), 1400)
          }).catch(() => {
            void notify('复制失败', undefined, true)
          })
        }}
      >
        <Kbd
          className={
            copied
              ? 'border-emerald-500/50 bg-emerald-500/12 px-1.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300'
              : 'border-border bg-muted px-1.5 py-0.5 text-xs font-semibold text-foreground transition-colors hover:border-blue-500/40 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400'
          }
        >
          {value}
        </Kbd>
      </button>
    </SimpleTooltip>
  )
}
function renderHighlightedSteps(text: string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^)]+\))/gu).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-semibold text-blue-600 dark:text-blue-400">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <CopyableKbd key={index} value={part.slice(1, -1)} />
    }
    const link = /^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/u.exec(part)
    if (link) {
      const [, label, url] = link
      return (
        <a
          key={index}
          href={url}
          className="font-medium text-foreground underline decoration-muted-foreground/70 underline-offset-4 transition-colors hover:text-blue-600 hover:decoration-blue-600 dark:hover:text-blue-400 dark:hover:decoration-blue-400"
          onClick={event => {
            event.preventDefault()
            void native.openURL(url).catch(() => { void notify('无法打开网页', undefined, true) })
          }}
        >
          {label}
        </a>
      )
    }
    return part
  })
}
const recipientFields: Record<string, { label: string; example: string }> = {
  telegram: { label: 'Telegram 用户 ID 或会话 ID', example: '123456789\n-100123456789' },
  discord: { label: 'Discord 用户 ID', example: '123456789012345678' },
  slack: { label: 'Slack 工作区成员 ID', example: 'U012ABCDEF' },
  dingtalk: { label: '钉钉企业成员 UserID', example: 'user123' },
  feishu: { label: '飞书成员 ID', example: 'ou_xxxxx\nuser_id:employee123' },
  lark: { label: 'Lark 成员 ID', example: 'ou_xxxxx\nuser_id:employee123' },
  wecom: { label: '企业微信成员 UserID', example: 'zhangsan' },
  qq: { label: 'QQ 私聊 OpenID、群 OpenID 或子频道 ID', example: 'c2c:xxxxx\ngroup:xxxxx\nchannel:12345' },
}
const blankChannel: ChannelInput = {
  id: '', name: '', platform: 'telegram', target: '', mode: '', targets: [], recipients: [], address: '', signing: '', context: '', media_app_id: '', media_secret: '', enabled: true, verified: false, revision: 0,
}
const blankRule: Rule = {
  id: '', name: '', mode: 'instant', categories: [], channels: [BUILTIN_INBOX_CHANNEL_ID], body: false, image: false,
  enabled: true, revision: 0, next_at: 0, timezone: defaultZone, send_at: '20:00', window_start: '00:00', window_end: '20:00',
}

export function NotificationSettings() {
  const uiText = useUI()
  const locale = useLocale()
  const guideTitle = useRef<HTMLHeadingElement>(null)
  const statusLabels: Record<string, { label: string; tone: 'active' | 'muted' | 'warning' | 'error' }> = {
    accepted: { label: uiText('delivery_accepted'), tone: 'active' },
    unknown: { label: uiText('delivery_unknown'), tone: 'warning' },
    pending: { label: uiText('delivery_pending'), tone: 'muted' },
    sending: { label: uiText('delivery_sending'), tone: 'muted' },
    failed: { label: uiText('delivery_failed'), tone: 'error' },
    cancelled: { label: uiText('delivery_cancelled'), tone: 'muted' },
  }
  const client = useQueryClient()
  const channels = useQuery({ queryKey: [...key, 'channels'], queryFn: () => api.ListChannels(), retry: false })
  const rules = useQuery({ queryKey: [...key, 'rules'], queryFn: () => api.ListRules(), retry: false })
  const navigation = useQuery({ queryKey: navigationQueryKey, queryFn: () => navigationAPI.list() })
  const [channel, setChannel] = useState<ChannelInput>()
  const [recipientText, setRecipientText] = useState('')
  const [channelStep, setChannelStep] = useState(1)
  const [pairing, setPairing] = useState<PairingStatus>()
  const [slackAppToken, setSlackAppToken] = useState('')
  const pairedTargets = recipientText.split(/[\s,，]+/u).filter(Boolean)
  const pairingID = pairing?.id
  const pairingPoll = useQuery({
    queryKey: [...key, 'pairing', pairingID],
    queryFn: () => api.RecipientPairingStatus(pairingID!),
    enabled: Boolean(pairingID) && channelStep === 2,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: query => query.state.status === 'error' ||
      ['failed', 'expired'].includes(query.state.data?.state ?? '') ? false : 750,
  })
  useEffect(() => {
    if (!pairingID) return
    return () => { void api.CancelRecipientPairing(pairingID) }
  }, [pairingID])
  const [rule, setRule] = useState<Rule>()
  const preview = useQuery({
    queryKey: [...key, 'rule-preview', rule?.timezone, rule?.send_at, rule?.window_start, rule?.window_end],
    queryFn: () => api.PreviewRule(rule!),
    enabled: rule?.mode === 'daily',
    retry: false,
  })
  const [wechat, setWeChat] = useState<WeChatBinding>()
  const [pin, setPin] = useState('')
  const [verifiedPin, setVerifiedPin] = useState<{ value: string; attempt: number }>()
  const wechatPoll = useQuery({
    queryKey: [...key, 'wechat', wechat?.id, verifiedPin?.attempt, channelStep],
    queryFn: async ({ signal }) => {
      const request = api.PollWeChatBinding(wechat!.id, verifiedPin?.value ?? '', channelStep === 2)
      const cancel = () => { void request.cancel() }
      if (signal.aborted) cancel()
      else signal.addEventListener('abort', cancel, { once: true })
      try { return await request } finally { signal.removeEventListener('abort', cancel) }
    },
    enabled: Boolean(wechat?.id) && channel?.platform === 'wechat' && channelStep < 3,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: query => query.state.status === 'error' || terminalWeChatStatuses.includes(query.state.data?.status ?? '') ||
      query.state.data?.status.includes('need_verifycode') ||
      (channelStep === 1 && query.state.data?.status === 'await_message') ? false : 1200,
  })
  const wechatID = wechat?.id
  useEffect(() => {
    if (!wechatID) return
    return () => { void api.CancelWeChatBinding(wechatID) }
  }, [wechatID])

  const [showHistory, setShowHistory] = useState(false)
  const [confirmation, setConfirmation] = useState<{ title: string; description: string; label: string; destructive: boolean; run: () => Promise<unknown> }>()
  const deliveries = useQuery({ queryKey: [...key, 'deliveries'], queryFn: () => api.ListDeliveries(), enabled: showHistory, refetchInterval: showHistory ? 5000 : false })
  const mutation = useMutation({
    mutationFn: (work: () => Promise<unknown>) => work(),
    onSettled: () => client.invalidateQueries({ queryKey: key, predicate: query => query.queryKey[1] !== 'wechat' }),
  })
  const channelOptions = (channels.data ?? []).filter(value => value.enabled && value.verified).map(value => ({ label: value.id === BUILTIN_INBOX_CHANNEL_ID ? uiText('scheduled_inbox') : value.name, value: value.id }))
  const categoryOptions = (navigation.data?.categories ?? []).map(value => ({ label: value.name, value: value.id }))

  function askDelete(name: string, run: () => Promise<unknown>) {
    mutation.reset()
    setConfirmation({ title: uiText('cat_ask', { name }), description: uiText('delivery_cancel'), label: uiText('common_delete'), destructive: true, run })
  }

  const busy = mutation.isPending
  const currentWeChat = wechatPoll.data ?? wechat
  const bindingStatus = currentWeChat?.status
  const wechatMode = channel?.platform === 'wechat'
  const bindingMode = wechatMode && !channel.id
  const pairStatus = pairingPoll.data ?? pairing
  const appMode = channel?.mode === 'app'
  const wecomBotMode = channel?.platform === 'wecom' && channel.mode === 'bot'
  const platform = platforms.find(item => item.value === channel?.platform)
  const larkPairing = channel?.platform === 'feishu' || channel?.platform === 'lark'
  const webhookMode = Boolean(platform?.webhookDocs && !appMode && !wecomBotMode)
  const platformDocs = wecomBotMode ? wecomBotDocs : webhookMode ? platform?.webhookDocs : platform?.docs
  const platformSteps = wecomBotMode ? wecomBotSteps : webhookMode ? platform?.webhookSteps : platform?.steps
  const savedRecipients = channels.data?.find(value => value.id === channel?.id)?.recipients ?? []
  const wechatOptions = channel?.platform === 'wechat' ? [
    ...(channel.target ? [{ value: channel.target, label: uiText('delivery_current') }] : []),
    ...(channels.data ?? []).filter(value => value.id !== channel.id && value.platform === 'wechat' && value.enabled)
      .map(value => ({ value: `binding:${value.id}`, label: value.name })),
  ] : []

  function recipientLabel(value: string) {
    if (!value) return uiText('delivery_group')
    return wechatOptions.find(item => item.value === value)?.label ?? value
  }

  const setChannelField = <K extends keyof ChannelInput,>(field: K, value: ChannelInput[K]) =>
    setChannel(previous => previous && { ...previous, [field]: value })
  const setRuleField = <K extends keyof Rule,>(field: K, value: Rule[K]) =>
    setRule(previous => previous && { ...previous, [field]: value })

  function editChannel(value: Channel) {
    const targets = value.recipients?.map(recipient => recipient.target) ?? (value.target ? [value.target] : [])
    mutation.reset()
    setChannel({ ...value, targets, address: '', signing: '', context: '', media_app_id: '', media_secret: '' })
    setRecipientText(targets.join('\n'))
    setChannelStep(3)
  }

  function openVerification(value: Channel) {
    editChannel({ ...value, recipients: (value.recipients ?? []).filter(recipient =>
      !recipient.verified) })
    setWeChat(undefined)
    setChannelStep(4)
  }

  function closeChannelDialog() {
    void client.cancelQueries({ queryKey: [...key, 'wechat'] })
    setPairing(undefined)
    setSlackAppToken('')
    setWeChat(undefined)
    setPin('')
    setVerifiedPin(undefined)
    setChannel(undefined)
    mutation.reset()
  }

  return <div className="space-y-6">
    <SettingSection
      title={uiText('common_channels')}
      actions={
        <Button size="sm" variant="outline" disabled={busy} onClick={() => {
          mutation.reset()
          setRecipientText('')
          setChannelStep(1)
          setChannel(blankChannel)
        }}>
          <AnimatedGlyph meaning="plus" />{uiText('delivery_add')}
        </Button>
      }
    >
      <SettingCard>
        {(channels.data ?? []).length === 0 ? (
          <SettingEmpty icon={<AnimatedGlyph meaning="send" />} title={uiText('delivery_none')} />
        ) : (channels.data ?? []).map(value => (
          <SettingRow key={value.id}>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate font-medium">{value.id === BUILTIN_INBOX_CHANNEL_ID ? uiText('scheduled_inbox') : value.name}</span>
                {value.builtin ? (
                  <StatusBadge tone="active">{uiText('common_builtin')}</StatusBadge>
                ) : (
                  <StatusBadge tone={value.verified ? (value.enabled ? 'active' : 'muted') : 'warning'}>
                    {value.verified ? (value.enabled ? uiText('palette_enabled') : uiText('common_disabled')) : uiText('delivery_verify')}
                  </StatusBadge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {value.builtin
                  ? uiText('delivery_inbox')
                  : platforms.find(item => item.value === value.platform)?.label ?? value.platform}
              </p>
            </div>
            {!value.builtin && (
              <div className="flex shrink-0 flex-wrap items-center gap-1">
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => editChannel(value)}>{uiText('menu_edit')}</Button>
                {value.recipients?.some(recipient => !recipient.verified) ? (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => openVerification(value)}>{uiText('delivery_verifyAction')}</Button>
                ) : value.recipients?.length ? (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => mutation.mutate(() => api.TestChannel(value.id))}>{uiText('delivery_test')}</Button>
                ) : null}
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => askDelete(value.name, () => api.DeleteChannel(value.id, value.revision))}>{uiText('common_delete')}</Button>
              </div>
            )}
          </SettingRow>
        ))}
      </SettingCard>
    </SettingSection>

    <SettingSection
      title={uiText('delivery_rules')}
      actions={
        <Button size="sm" variant="outline" disabled={!channelOptions.length || busy} onClick={() => { mutation.reset(); setRule(blankRule) }}>
          <AnimatedGlyph meaning="plus" />{uiText('delivery_addRule')}
        </Button>
      }
    >
      <SettingCard>
        {(rules.data ?? []).length === 0 ? (
          <SettingEmpty icon={<AnimatedGlyph meaning="bell" />} title={channelOptions.length ? uiText('delivery_noRule') : uiText('delivery_first')} />
        ) : (rules.data ?? []).map(value => (
          <SettingRow key={value.id}>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate font-medium">{value.name}</span>
                <StatusBadge tone={value.enabled ? 'active' : 'muted'}>
                  {value.enabled ? (value.mode === 'daily' ? uiText('delivery_daily') : uiText('delivery_instant')) : uiText('palette_paused')}
                </StatusBadge>
              </div>
              {value.enabled && value.mode === 'daily' && value.next_at > 0 && (
                <p className="text-xs text-muted-foreground tabular-nums">{uiText('delivery_next')} {time(value.next_at, locale)}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => { mutation.reset(); setRule(value) }}>{uiText('menu_edit')}</Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => askDelete(value.name, () => api.DeleteRule(value.id, value.revision))}>{uiText('common_delete')}</Button>
            </div>
          </SettingRow>
        ))}
      </SettingCard>
    </SettingSection>

    <SettingSection
      title={uiText('delivery_history')}
      actions={
        <Button size="sm" variant="outline" aria-expanded={showHistory} onClick={() => setShowHistory(value => !value)}>
          <AnimatedGlyph meaning="history" />{uiText('delivery_history')}
        </Button>
      }
    >
      {showHistory && (
        <SettingCard>
          {deliveries.isError && <div className="p-3.5"><FieldError>{uiText('delivery_historyError')}</FieldError></div>}
          {deliveries.data?.length === 0 && <SettingEmpty icon={<AnimatedGlyph meaning="history" />} title={uiText('delivery_noLog')} />}
          {(deliveries.data ?? []).map(value => {
            const badge = statusLabels[value.state] ?? { label: value.state, tone: 'muted' as const }
            return (
              <SettingRow key={value.id}>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate font-medium">
                    {channels.data?.find(item => item.id === value.channel_id)?.name ?? uiText('common_channels')}
                    {value.recipient_target && ` · ${value.recipient_target}`}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">{time(value.created_at, locale)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                  {['failed', 'unknown'].includes(value.state) && (
                    <Button size="sm" variant="ghost" onClick={() => {
                      mutation.reset()
                      setConfirmation({
                        title: uiText('delivery_retry'),
                        label: uiText('delivery_resend'),
                        destructive: false,
                        run: () => api.RetryDelivery(value.id),
                        description: value.state === 'unknown' ? uiText('delivery_duplicate') : uiText('delivery_reuse'),
                      })
                    }}>{uiText('delivery_again')}</Button>
                  )}
                </div>
              </SettingRow>
            )
          })}
        </SettingCard>
      )}
    </SettingSection>

    {mutation.error && !confirmation && !channel && !rule && <FieldError>{mutation.error.message}</FieldError>}
    {(channels.isError || rules.isError) && <FieldError>{uiText('delivery_error')}</FieldError>}

    <Dialog open={Boolean(channel)} onOpenChange={open => { if (!open && !busy) closeChannelDialog() }}>
      {channel && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{channelStep === 4 ? uiText('delivery_verifyAction') : channel.id ? uiText('channel_edit') : uiText('delivery_add')}</DialogTitle>
          </DialogHeader>
          <ol aria-label={uiText('channel_steps')} className={`grid shrink-0 gap-2 text-xs text-muted-foreground ${webhookMode ? 'grid-cols-3' : 'grid-cols-4'}`}>
            {[uiText('channel_credentials'), uiText('channel_targets'), uiText('channel_confirm'), uiText('delivery_verifyAction')].map((label, index) =>
              webhookMode && index === 1 ? null : (
                <li key={label} aria-current={channelStep === index + 1 ? 'step' : undefined}
                  className={channelStep === index + 1 ? 'font-semibold text-foreground' : undefined}>
                  {index + 1}. {label}
                </li>
              ))}
          </ol>
          {channelStep === 4 ? (
            <DialogBody>
              <NotificationVerification channel={channel} pairingID={pairingID ?? ''} label={recipientLabel} onClose={closeChannelDialog} />
            </DialogBody>
          ) : <>
          <DialogBody>
          <FieldGroup>
            {channelStep !== 2 && <>
              <TextField id="channel-name" label={uiText('channel_name')} value={channel.name} disabled={busy} onChange={value => setChannelField('name', value)} />
              <Selection
                id="channel-platform" label={uiText('channel_platform')} options={platforms} value={channel.platform}
                disabled={Boolean(channel.id || wechat) || busy || channelStep === 3}
                onChange={value => {
                  const selectedPlatform = platforms.find(item => item.value === value)
                  const mode = value === 'wecom' ? 'bot' : selectedPlatform?.webhookDocs ? 'app' : ''
                  setChannel({ ...blankChannel, platform: value, name: channel.name, mode })
                  setSlackAppToken('')
                  setRecipientText('')
                }}
                labelAction={platform && (
                  <div className="flex items-center gap-1">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button type="button" variant="ghost" size="xs" className="text-muted-foreground">{uiText('channel_help')}</Button>
                      </DialogTrigger>
                      <DialogContent onOpenAutoFocus={event => {
                        if (!guideTitle.current) return
                        event.preventDefault()
                        guideTitle.current.focus()
                      }}>
                        <DialogHeader>
                          <DialogTitle ref={guideTitle} tabIndex={-1}>{uiText('channel_guide', { name: platform.label })}</DialogTitle>
                          <DialogDescription className="leading-relaxed">
                            {renderHighlightedSteps(`${platformSteps}最后保存渠道；如果弹出**验证收件**，去对应的聊天里找到发来的**四位校验码**，填回来就完成了。`)}
                          </DialogDescription>
                        </DialogHeader>
                      </DialogContent>
                    </Dialog>
                    {platformDocs && (
                      <Button asChild variant="ghost" size="xs" className="text-muted-foreground">
                        <a href={platformDocs} onClick={event => {
                          event.preventDefault()
                          void native.openURL(platformDocs).catch(() => { void notify(uiText('channel_docFail'), undefined, true) })
                        }}>{uiText('channel_docs')}</a>
                      </Button>
                    )}
                  </div>
                )}
              />
              {platform?.webhookDocs && (
                <Selection
                  id="channel-mode"
                  label={uiText('channel_mode')}
                  options={[
                    { value: 'webhook', label: uiText('channel_webhook') },
                    ...(channel.platform === 'wecom' ? [{ value: 'bot', label: uiText('channel_bot') }] : []),
                    ...(channel.platform !== 'wecom' || appMode ? [{ value: 'app', label: uiText('channel_app') }] : []),
                  ]}
                  value={channel.mode || 'webhook'}
                  disabled={Boolean(channel.id) || channelStep === 3}
                  onChange={value => {
                    setChannel({ ...blankChannel, platform: channel.platform, name: channel.name, mode: value === 'webhook' ? '' : value })
                    setRecipientText('')
                  }}
                />
              )}
              {channel.platform === 'qq' && (
                <Selection
                  id="qq-environment"
                  label={uiText('channel_qq')}
                  options={[{ value: 'production', label: uiText('channel_prod') }, { value: 'sandbox', label: uiText('channel_sandbox') }]}
                  value={channel.mode === 'sandbox' ? 'sandbox' : 'production'}
                  disabled={busy || Boolean(channel.id) || channelStep === 3}
                  onChange={value => {
                    setChannelField('mode', value === 'sandbox' ? value : '')
                    setRecipientText('')
                  }}
                />
              )}
              {channel.id && !wechatMode && (
                <p className="text-xs text-muted-foreground">{uiText('channel_retain')}</p>
              )}
              {channel.platform !== 'wechat' && (
                <TextField
                  id="channel-secret"
                  label={webhookMode ? 'Webhook URL' : channel.platform === 'telegram' || channel.platform === 'discord' ? 'Bot Token'
                    : channel.platform === 'slack' ? 'Slack Bot Token' : wecomBotMode ? 'Bot ID' : channel.platform === 'wecom' ? 'CorpID' : channel.platform === 'dingtalk' ? 'Client ID' : 'AppID'}
                  value={channel.address}
                  type="password"
                  onChange={value => setChannelField('address', value)}
                />
              )}
              {(['qq', 'dingtalk', 'feishu', 'lark'].includes(channel.platform) || (channel.platform === 'wecom' && (appMode || wecomBotMode))) && (
                <TextField
                  id="channel-signing"
                  label={webhookMode ? uiText('channel_sign') : wecomBotMode ? 'Secret' : channel.platform === 'wecom' ? uiText('channel_appSecret') : channel.platform === 'dingtalk' ? 'Client Secret' : 'AppSecret'}
                  type="password"
                  value={channel.signing}
                  onChange={value => setChannelField('signing', value)}
                />
              )}
              {appMode && ['dingtalk', 'wecom'].includes(channel.platform) && (
                <TextField
                  id="channel-context"
                  label={channel.platform === 'wecom' ? uiText('channel_agent') : uiText('channel_robot')}
                  value={channel.context}
                  onChange={value => setChannelField('context', value)}
                />
              )}
              {webhookMode && ['feishu', 'lark'].includes(channel.platform) && (
                <>
                  <TextField id="channel-media-app" label={uiText('channel_mediaApp')} value={channel.media_app_id} onChange={value => setChannelField('media_app_id', value)} />
                  <TextField id="channel-media-secret" label={uiText('channel_mediaSecret')} type="password" value={channel.media_secret} onChange={value => setChannelField('media_secret', value)} />
                </>
              )}
              {channelStep === 1 && appMode && channel.platform === 'slack' && (
                <TextField id="slack-pairing-app-token" label={uiText('channel_token')} type="password"
                  value={slackAppToken} onChange={setSlackAppToken} />
              )}
            </>}
            {channelStep === 3 && (
              <fieldset className="min-w-0 space-y-2.5 rounded-lg border border-border p-3">
                <legend className="px-1 text-xs font-medium text-muted-foreground">{uiText('channel_allow')}</legend>
                {webhookMode ? (
                  <p className="text-[13px] text-muted-foreground">{uiText('channel_whole')}</p>
                ) : bindingMode && !channel.targets?.length ? (
                  <p className="text-[13px] text-muted-foreground">{uiText('channel_later')}</p>
                ) : wechatMode ? (
                  <Selection
                    id="wechat-recipients"
                    label={uiText('channel_wechat')}
                    options={wechatOptions}
                    value={channel.targets ?? []}
                    onChange={value => setChannelField('targets', toggle(channel.targets, value))}
                  />
                ) : (
                  <Field>
                    <FieldLabel htmlFor="channel-recipients">{recipientFields[channel.platform]?.label}</FieldLabel>
                    <Textarea
                      id="channel-recipients"
                      value={recipientText}
                      onChange={event => setRecipientText(event.target.value)}
                      placeholder={recipientFields[channel.platform]?.example}
                      rows={3}
                    />
                  </Field>
                )}
                {!webhookMode && savedRecipients.length > 0 && (
                  <div className="divide-y divide-border rounded-md border border-border">
                    {savedRecipients.map(recipient => (
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs" key={recipient.id}>
                        <span className="min-w-0 break-all">{recipientLabel(recipient.target)}</span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <StatusBadge tone={recipient.verified ? 'active' : 'warning'}>{recipient.verified ? uiText('channel_verified') : uiText('delivery_verify')}</StatusBadge>
                          {recipient.verified && (
                            <Button variant="ghost" size="xs" disabled={busy}
                              onClick={() => mutation.mutate(() => api.TestRecipient(channel.id, recipient.id))}>{uiText('delivery_test')}</Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </fieldset>
            )}
            {wechatMode && channelStep < 3 && (
              <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-muted/25 p-4 text-center">
                {wechat?.image && !wechatPoll.isError && !terminalWeChatStatuses.includes(bindingStatus ?? '') && (
                  <img src={wechat.image} width={192} height={192} alt={uiText('pair_qr')} className="rounded-lg border border-border bg-white p-2" />
                )}
                {!wechatPoll.isError && bindingStatus === 'wait' && <p className="text-[13px] text-muted-foreground">{uiText('pair_scan')}</p>}
                {!wechatPoll.isError && bindingStatus === 'scaned' && <StatusBadge tone="active">{uiText('pair_confirm')}</StatusBadge>}
                {!wechatPoll.isError && bindingStatus === 'await_message' && <p className="text-[13px] text-muted-foreground">{channelStep === 1 ? uiText('pair_scanned') : uiText('pair_chat', { command: pairingCommand })}</p>}
                {bindingStatus === 'connected' && <p role="status" className="text-[13px] font-medium">{uiText('pair_received')}</p>}
                {['expired', 'verify_code_blocked'].includes(bindingStatus ?? '') && <FieldError>{uiText('pair_expired')}</FieldError>}
                {bindingStatus === 'binded_redirect' && <FieldError>{uiText('pair_linked')}</FieldError>}
                {!wechatPoll.isError && bindingStatus?.includes('need_verifycode') && (
                  <div className="flex w-full items-end gap-2 text-left">
                    <TextField id="wechat-pin" label={uiText('pair_pin')} value={pin} onChange={setPin} />
                    <Button size="sm" disabled={!/^\d{1,12}$/.test(pin.trim())} onClick={() => {
                      setVerifiedPin(previous => ({ value: pin.trim(), attempt: (previous?.attempt ?? 0) + 1 }))
                    }}>{uiText('pair_verify')}</Button>
                  </div>
                )}
                {(channelStep === 1 && !channel.id && !['await_message', 'connected'].includes(bindingStatus ?? '')) && (
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => mutation.mutate(async () => {
                    if (wechatID) {
                      await client.cancelQueries({ queryKey: [...key, 'wechat', wechatID] })
                      await api.CancelWeChatBinding(wechatID)
                    }
                    setPin('')
                    setVerifiedPin(undefined)
                    setWeChat(await api.StartWeChatBinding())
                  })}>{wechat ? uiText('pair_regen') : uiText('pair_generate')}</Button>
                )}
                {channelStep === 2 && channel.id && (!wechat || wechatPoll.isError || terminalWeChatStatuses.includes(bindingStatus ?? '') && bindingStatus !== 'connected') && (
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => mutation.mutate(async () => {
                    setWeChat(await api.ResumeWeChatBinding(channel))
                  })}>{wechat ? uiText('pair_retry') : uiText('pair_start')}</Button>
                )}
                {wechatPoll.isError && <FieldError>{wechatPoll.error.message}</FieldError>}
              </div>
            )}
            {channelStep === 2 && !wechatMode && (
              <div className="space-y-3 rounded-lg border border-border p-3">
                {channel.platform === 'wecom' && !wecomBotMode ? (
                  <p className="text-sm text-muted-foreground">主动发送通知无需配置消息回调。点击「跳过配对」，填写应用可见范围内的成员 UserID，也就是企业微信通讯录里的「账号」。</p>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">{pairingInstructions[channel.platform]}</p>
                    {pairStatus?.state === 'connecting' && <p role="status" className="text-sm">{uiText('pair_connecting')}</p>}
                    {channel.platform === 'qq' && pairStatus?.bot_name && (
                      <p className="text-xs text-muted-foreground">QQ 机器人 · {pairStatus.bot_name}</p>
                    )}
                    {pairStatus?.state === 'listening' && (
                      <p role="status" className="text-sm">
                        {pairStatus.targets?.length ? uiText('pair_select') :
                          channel.platform === 'qq' ? (pairStatus.received_message
                            ? '已收到 QQ 消息。请单独发送「配对」。'
                            : 'QQ 网关已连接，尚未收到聊天消息') : larkPairing || wecomBotMode
                            ? (pairStatus.received_message ? '已收到私聊消息，请单独发送「配对」。' : '长连接已建立，尚未收到私聊消息。')
                            : uiText('pair_waiting')}
                      </p>
                    )}
                    {channel.platform === 'qq' && pairStatus?.state === 'listening' && !pairStatus.received_message && !pairStatus.targets?.length && (
                      <p className="text-xs text-muted-foreground">
                        {channel.mode === 'sandbox'
                          ? '请从 QQ 开放平台配置的沙箱账号和测试会话发送。'
                          : '如果手机提示「未连接灵魂」，请点手机上的「查看指引」，核对当前聊天是否对应上方机器人。'}
                      </p>
                    )}
                    {larkPairing && ['listening', 'expired'].includes(pairStatus?.state ?? '') && !pairStatus?.received_message && (
                      <p className="text-xs text-muted-foreground">
                        请在开放平台确认已开通「获取用户发给机器人的单聊消息」并发布权限变更。配对期间请暂停使用同一 AppID 的其他长连接客户端。
                      </p>
                    )}
                    {pairStatus?.state === 'expired' && (
                      <FieldError>{channel.platform === 'qq' && !pairStatus.targets?.length ? (pairStatus.received_message
                        ? '已收到 QQ 消息，但未识别到「配对」。本次配对已结束。'
                        : 'QQ 网关未送达聊天消息，本次配对已结束。') : larkPairing && !pairStatus.targets?.length && !pairStatus.received_message
                        ? '配对已超时，未收到私聊消息。可在开放平台的「日志检索 → 事件日志检索」核对投递记录。' : uiText('pair_timeout')}</FieldError>
                    )}
                    {pairStatus?.state === 'failed' && <FieldError>{pairStatus.detail}</FieldError>}
                    {pairingPoll.isError && <FieldError>{uiText('pair_unavailable')}</FieldError>}
                    {(!pairStatus || ['failed', 'expired'].includes(pairStatus.state) || pairingPoll.isError) && (
                      <Button variant="outline" size="sm" disabled={busy} onClick={() => mutation.mutate(async () => {
                        if (pairingID) await api.CancelRecipientPairing(pairingID)
                        setPairing(await api.StartRecipientPairing(channel, slackAppToken))
                      })}>{pairStatus ? uiText('pair_retry') : uiText('pair_start')}</Button>
                    )}
                    {(pairStatus?.targets ?? []).map(target => (
                      <label key={target} className="flex items-center gap-2 text-sm">
                        <Checkbox checked={pairedTargets.includes(target)} onCheckedChange={checked => {
                          setRecipientText((checked ? [...pairedTargets, target] : pairedTargets.filter(value => value !== target)).join('\n'))
                        }} />
                        <span className="wrap-anywhere">{target}</span>
                      </label>
                    ))}
                  </>
                )}
              </div>
            )}
            {channelStep === 3 && <FlagField id="channel-enable" label={uiText('channel_enabled')} value={channel.enabled} onChange={value => setChannelField('enabled', value)} />}
            {mutation.error && <FieldError>{mutation.error.message}</FieldError>}
          </FieldGroup>
          </DialogBody>
            <DialogFooter>
              <Button variant="outline" size="sm" disabled={busy} onClick={closeChannelDialog}>{uiText('list_cancel')}</Button>
              {channelStep > 1 && (
                <Button variant="outline" size="sm" disabled={busy} onClick={() => {
                  mutation.reset()
                  setPairing(undefined)
                  setChannelStep(channelStep === 3 && !webhookMode ? 2 : 1)
                }}>{uiText('channel_prev')}</Button>
              )}
              {channelStep < 3 ? (
                <Button size="sm" disabled={busy || (channelStep === 1 && bindingMode && !['await_message', 'connected'].includes(bindingStatus ?? ''))}
                  onClick={() => {
                    mutation.reset()
                    if (channelStep === 1) {
                      if (currentWeChat?.target) setWeChat(currentWeChat)
                      setChannelStep(webhookMode ? 3 : 2)
                      return
                    }
                    if (currentWeChat?.target) {
                      const target = currentWeChat.target
                      setChannel({ ...channel, target, targets: bindingStatus === 'connected' ? [...new Set([...(channel.targets ?? []), target])] : channel.targets })
                      setWeChat(currentWeChat)
                    }
                    if (wecomBotMode) setPairing(undefined)
                    setSlackAppToken('')
                    setChannelStep(3)
                  }}>
                  {channelStep === 1 ? uiText('channel_next') : (bindingStatus === 'connected' || (pairStatus?.targets ?? []).some(target => pairedTargets.includes(target))) ? uiText('channel_next') : uiText('channel_skip')}
                </Button>
              ) : (
                <Button size="sm" disabled={busy} onClick={() => mutation.mutate(async () => {
                  const targets = webhookMode ? [] : wechatMode ? channel.targets : pairedTargets
                  const config = { ...channel, targets }
                  const saved = wechatID && (bindingMode || bindingStatus === 'connected')
                    ? await api.CompleteWeChatBinding(wechatID, config)
                    : await api.SaveChannel(config)
                  if (saved.recipients?.some(recipient => !recipient.verified)) openVerification(saved)
                  else closeChannelDialog()
                })}>{uiText('channel_save')}</Button>
              )}
            </DialogFooter>
          </>}
        </DialogContent>
      )}
    </Dialog>

    <Dialog open={Boolean(rule)} onOpenChange={open => { if (!open && !busy) { setRule(undefined); mutation.reset() } }}>
      {rule && (
        <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{rule.id ? uiText('delivery_editRule') : uiText('delivery_create')}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <FieldGroup>
            <TextField id="notification-rule-name" label={uiText('delivery_name')} value={rule.name} onChange={value => setRuleField('name', value)} />
            <Selection id="notification-rule-channels" label={uiText('delivery_channels')} options={channelOptions} value={rule.channels ?? []} onChange={value => setRuleField('channels', toggle(rule.channels, value))} />
            <Selection id="notification-rule-categories" label={uiText('categories')} options={categoryOptions} value={rule.categories ?? []} placeholder={uiText('shell_categories')} onChange={value => setRuleField('categories', toggle(rule.categories, value))} />
            <Selection id="notification-rule-mode" label={uiText('delivery_mode')} options={[{ value: 'instant', label: uiText('delivery_instant') }, { value: 'daily', label: uiText('delivery_daily') }]} value={rule.mode} onChange={value => setRuleField('mode', value)} />
            {rule.mode === 'daily' && (
              <>
                <Selection id="notification-rule-timezone" label={uiText('delivery_zone')} value={rule.timezone} options={zones} onChange={value => setRuleField('timezone', value)} />
                <div className="grid grid-cols-3 gap-2">
                  <TextField id="notification-rule-start" label={uiText('delivery_start')} type="time" value={rule.window_start} onChange={value => setRuleField('window_start', value)} />
                  <TextField id="notification-rule-end" label={uiText('delivery_end')} type="time" value={rule.window_end} onChange={value => setRuleField('window_end', value)} />
                  <TextField id="notification-rule-at" label={uiText('delivery_at')} type="time" value={rule.send_at} onChange={value => setRuleField('send_at', value)} />
                </div>
                {preview.data && (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {uiText('delivery_next')} {time(preview.data.next_at, locale)} · {uiText('delivery_window')} {time(preview.data.start, locale)} {uiText('common_to')} {time(preview.data.end, locale)}
                  </p>
                )}
              </>
            )}
            <FlagField id="notification-rule-body" label={uiText('delivery_body')} value={rule.body} onChange={value => setRuleField('body', value)} />
            <FlagField id="notification-rule-image" label={uiText('delivery_image')} value={rule.image} onChange={value => setRuleField('image', value)} />
            <FlagField id="notification-rule-enabled" label={uiText('delivery_enable')} value={rule.enabled} onChange={value => setRuleField('enabled', value)} />
            {mutation.error && <FieldError>{mutation.error.message}</FieldError>}
            </FieldGroup>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => { setRule(undefined); mutation.reset() }}>{uiText('list_cancel')}</Button>
            <Button size="sm" disabled={busy} onClick={() => mutation.mutate(async () => { await api.SaveRule(rule); setRule(undefined) })}>{uiText('delivery_save')}</Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>

    <ConfirmDialog
      open={Boolean(confirmation)}
      title={confirmation?.title ?? ''}
      description={confirmation?.description}
      confirmLabel={confirmation?.label ?? uiText('delivery_confirm')}
      destructive={confirmation?.destructive ?? true}
      busy={busy}
      error={confirmation && mutation.error ? mutation.error.message : undefined}
      onOpenChange={open => { if (!open) { setConfirmation(undefined); mutation.reset() } }}
      onConfirm={() => {
        if (!confirmation) return
        mutation.mutate(async () => {
          await confirmation.run()
          setConfirmation(undefined)
        })
      }}
    />
  </div>
}
