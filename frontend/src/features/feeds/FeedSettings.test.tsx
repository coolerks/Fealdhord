import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { preferencesFixture } from '@/test/fixtures'
import { useWorkspace } from '@/stores/workspace'
import type { Feed } from '@/lib/rss-api'
const api=vi.hoisted(()=>({refreshIcons:vi.fn(),list:vi.fn(),discover:vi.fn(),previewIcon:vi.fn(),add:vi.fn(),update:vi.fn(),archive:vi.fn(),restore:vi.fn(),clearCache:vi.fn(),start:vi.fn()}))
vi.mock('@/lib/rss-api',()=>({rssAPI:api,feedsQueryKey:['rss','feeds']}))
vi.mock('@/lib/preferences',()=>({preferencesAPI:{update:vi.fn()}}))
vi.mock('@/lib/navigation-api',()=>({navigationQueryKey:['navigation'],navigationAPI:{list:vi.fn(async()=>({feeds:[],categories:[],totals:{total:0,unread:0,favorites:0}}))}}))
import { FeedSettings } from './FeedSettings'
import { computeIconRefreshStats } from './RefreshIconsButton'
const feed:Feed={id:'one',title:'测试源',url:'https://example.test/feed',revision:4,archived:false,site_url:'',description:'',last_error:'',category_ids:[],auto_read_skip_favorites:true}
function setup() { return render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}})}><FeedSettings/></QueryClientProvider>) }
beforeEach(()=>{
  vi.resetAllMocks();useWorkspace.setState({preferences:preferencesFixture()})
  api.refreshIcons.mockResolvedValue({running:false,total:0,updated:0,kept:0})
  api.list.mockResolvedValue({items:[feed],categories:[]})
  api.previewIcon.mockResolvedValue('')
})
it('网页发现多个源后必须选择，再添加；失败保留输入供重试',async()=>{
  api.discover.mockResolvedValue([{title:'全文',url:'https://example.test/full',type:'rss'},{title:'摘要',url:'https://example.test/short',type:'atom'}])
  api.add.mockRejectedValueOnce(new Error('无法连接订阅')).mockResolvedValueOnce(feed)
  setup();await userEvent.type(screen.getByRole('textbox',{name:'订阅或网页地址'}),'https://example.test')
  await userEvent.click(screen.getByRole('button',{name:'查找订阅'}))
  const add=await screen.findByRole('button',{name:'添加订阅'})
  expect(add).toBeDisabled();expect(api.add).not.toHaveBeenCalled()
  const full = screen.getByRole('tab',{name:/全文/})
  await userEvent.click(full)
  expect(full).toHaveAttribute('aria-selected','true')
  await userEvent.click(full)
  expect(add).toBeDisabled()
  await userEvent.click(full)
  await userEvent.click(add)
  expect(await screen.findByRole('alert')).toHaveTextContent('无法连接订阅')
  expect(screen.getByRole('textbox',{name:'订阅或网页地址'})).toHaveValue('https://example.test')
  await userEvent.click(add)
  await waitFor(()=>expect(api.add).toHaveBeenLastCalledWith({url:'https://example.test/full',title:'全文',category_ids:[],reader_open_mode:'global'}))
  await waitFor(()=>expect(screen.queryByRole('button',{name:'添加订阅'})).not.toBeInTheDocument())
})
it('添加订阅时可为单个订阅源选择点击文章的打开方式',async()=>{
  api.discover.mockResolvedValue([{title:'全文',url:'https://example.test/full',type:'rss'}])
  api.add.mockResolvedValue({...feed,reader_open_mode:'feed'})
  setup()
  await userEvent.type(screen.getByRole('textbox',{name:'订阅或网页地址'}),'https://example.test/full')
  await userEvent.click(screen.getByRole('button',{name:'查找订阅'}))
  const group = await screen.findByRole('tablist',{name:'点击文章时'})
  expect(within(group).getByRole('tab',{name:'跟随全局设置'})).toHaveAttribute('aria-selected', 'true')
  await userEvent.click(within(group).getByRole('tab',{name:'订阅预览'}))
  await userEvent.click(screen.getByRole('button',{name:'添加订阅'}))
  await waitFor(()=>expect(api.add).toHaveBeenLastCalledWith(expect.objectContaining({reader_open_mode:'feed'})))
})
it('编辑保存携带打开时的 revision；冲突不会自动覆盖或关闭',async()=>{
  api.update.mockRejectedValue(new Error('数据已变更，请重新载入'))
  setup();await userEvent.click(await screen.findByRole('button',{name:'编辑 测试源'}))
  const dialog=screen.getByRole('dialog',{name:'编辑订阅'})
  await userEvent.clear(within(dialog).getByRole('textbox',{name:'名称'}));await userEvent.type(within(dialog).getByRole('textbox',{name:'名称'}),'新名称')
  await userEvent.click(within(dialog).getByRole('button',{name:'保存订阅'}))
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('数据已变更')
  expect(api.update).toHaveBeenCalledWith(expect.objectContaining({revision:4,title:'新名称'}),expect.any(AbortSignal))
})
it('归档先确认并保留文章，归档源可以恢复',async()=>{
  api.archive.mockResolvedValue({...feed,archived:true,revision:5})
  setup();await userEvent.click(await screen.findByRole('button',{name:'归档 测试源'}))
  expect(api.archive).not.toHaveBeenCalled()
  const dialog=screen.getByRole('dialog',{name:'归档“测试源”？'})
  expect(within(dialog).getByText(/从常规浏览中隐藏文章/)).toBeInTheDocument()
  api.list.mockResolvedValue({items:[{...feed,archived:true,revision:5}],categories:[]})
  await userEvent.click(within(dialog).getByRole('button',{name:'确认归档'}))
  await waitFor(()=>expect(api.archive).toHaveBeenCalledWith({id:'one',revision:4}))
  await userEvent.click(screen.getByRole('switch',{name:'显示已归档订阅'}))
  await userEvent.click(await screen.findByRole('button',{name:'恢复订阅'}))
  await waitFor(()=>expect(api.restore).toHaveBeenCalledWith({id:'one',revision:5}))
})

it('有网站图标时默认选中，用户仍可改用默认图标',async()=>{
  api.discover.mockResolvedValue([{title:'测试源',url:feed.url,type:'rss'}])
  api.previewIcon.mockResolvedValue('data:image/x-icon;base64,AA==')
  api.add.mockResolvedValue(feed)
  setup()
  await userEvent.type(screen.getByRole('textbox',{name:'订阅或网页地址'}),feed.url)
  await userEvent.click(screen.getByRole('button',{name:'查找订阅'}))
  const website=await screen.findByRole('tab',{name:'网站图标'})
  await waitFor(()=>expect(website).toHaveAttribute('aria-selected','true'))
  await userEvent.click(screen.getByRole('tab',{name:'内置图标'}))
  await userEvent.click(screen.getByRole('button',{name:'添加订阅'}))
  await waitFor(()=>expect(api.add).toHaveBeenCalledWith(expect.objectContaining({use_default_icon:true})))
})

it('编辑时回填自定义图标网址并提交更新后的地址',async()=>{
  api.list.mockResolvedValue({items:[{...feed,custom_icon_url:'https://cdn.example.test/old.ico'}],categories:[]})
  api.update.mockResolvedValue(feed)
  setup()
  await userEvent.click(await screen.findByRole('button',{name:'编辑 测试源'}))
  const dialog=within(screen.getByRole('dialog',{name:'编辑订阅'}))
  const iconURL=dialog.getByRole('textbox',{name:'图标网址'})
  expect(iconURL).toHaveValue('https://cdn.example.test/old.ico')
  const user = userEvent.setup()
  await user.clear(iconURL)
  await user.paste('https://cdn.example.test/new.png')
  expect(iconURL).toHaveValue('https://cdn.example.test/new.png')
  await userEvent.click(dialog.getByRole('button',{name:'保存订阅'}))
  await waitFor(()=>expect(api.update).toHaveBeenCalledWith(
    expect.objectContaining({custom_icon_url:'https://cdn.example.test/new.png',revision:4}),
    expect.any(AbortSignal),
  ))
})

it('打开时不常驻历史结果；选择模式刷新图标后实时更新列表并可关闭结果条', async () => {
  const data = 'data:image/png;base64,AA=='
  let startedCommand = ''
  api.refreshIcons.mockImplementation(async command => {
    if (command.startsWith('start:')) {
      startedCommand = command
      return { run_id: 2, mode: 'missing', current_title: '测试源', running: true, cancelled: false, failed: false, total: 2, updated: 0, kept: 0 }
    }
    if (startedCommand) {
      api.list.mockResolvedValue({ items: [{ ...feed, icon_data: data }], categories: [] })
      return { run_id: 2, mode: 'missing', running: false, cancelled: false, failed: false, total: 2, updated: 1, kept: 1 }
    }
    // 模拟之前已结束的历史记录，初次进入页面不应显示
    return { run_id: 1, running: false, cancelled: false, failed: false, total: 5, updated: 3, kept: 2 }
  })
  const view = setup()
  await screen.findByText('测试源')
  expect(screen.queryByText(/图标刷新完成/)).not.toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: '刷新图标' }))
  const dialog = await screen.findByRole('dialog', { name: '刷新图标' })
  expect(within(dialog).getByRole('tab', { name: /仅补全缺失 \(1\)/ })).toHaveAttribute('aria-selected', 'true')
  await userEvent.click(within(dialog).getByRole('button', { name: '开始刷新' }))

  expect(startedCommand).toBe('start:missing')
  await screen.findByText(/图标刷新完成 · 已更新 1，保留 1/, {}, { timeout: 3000 })
  await waitFor(() => expect(view.container.querySelector('img.feed-icon')?.getAttribute('src')).toBe(data))
  await userEvent.click(screen.getByRole('button', { name: '关闭' }))
  await waitFor(() => expect(screen.queryByText(/图标刷新完成/)).not.toBeInTheDocument())
})

it('编辑订阅支持单源重新获取网站图标并提交 refresh_site_icon', async () => {
  const freshSVG = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='
  api.list.mockResolvedValue({ items: [{ ...feed, icon_data: 'data:image/png;base64,OLD==' }], categories: [] })
  api.previewIcon.mockResolvedValue(freshSVG)
  api.update.mockResolvedValue({ ...feed, icon_data: freshSVG })
  setup()
  await userEvent.click(await screen.findByRole('button', { name: '编辑 测试源' }))
  const dialog = within(screen.getByRole('dialog', { name: '编辑订阅' }))
  await userEvent.click(dialog.getByRole('button', { name: '重新获取' }))
  await dialog.findByText('已获取最新网站图标，保存后生效。')
  await userEvent.click(dialog.getByRole('button', { name: '保存订阅' }))
  await waitFor(() => expect(api.update).toHaveBeenCalledWith(
    expect.objectContaining({ id: 'one', revision: 4, refresh_site_icon: true, use_default_icon: false }),
    expect.any(AbortSignal),
  ))
})

it('重新获取响应迟到时不覆盖后来选择的内置图标', async () => {
  let finish!: (value: string) => void
  api.list.mockResolvedValue({ items: [{ ...feed, icon_data: 'data:image/png;base64,OLD==' }], categories: [] })
  api.previewIcon.mockImplementation(() => new Promise<string>(resolve => { finish = resolve }))
  setup()
  await userEvent.click(await screen.findByRole('button', { name: '编辑 测试源' }))
  const dialog = within(screen.getByRole('dialog', { name: '编辑订阅' }))
  await userEvent.click(dialog.getByRole('button', { name: '重新获取' }))
  const builtin = dialog.getByRole('tab', { name: '内置图标' })
  await userEvent.click(builtin)
  expect(builtin.getAttribute('aria-selected')).toBe('true')
  await act(async () => finish('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='))
  expect(dialog.queryByText('已获取最新网站图标，保存后生效。')).toBeNull()
  expect(builtin.getAttribute('aria-selected')).toBe('true')
})

it('批量刷新计数仅在明确全量覆盖时包含主动选择默认图标的源', () => {
  expect(computeIconRefreshStats([feed, { ...feed, id: 'two', icon_pinned: true }]))
    .toEqual({ total: 2, missing: 1, keepCustom: 1 })
})
