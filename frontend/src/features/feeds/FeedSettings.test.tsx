import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { preferencesFixture } from '@/test/fixtures'
import { useWorkspace } from '@/stores/workspace'
import type { Feed } from '@/lib/rss-api'
const api=vi.hoisted(()=>({list:vi.fn(),discover:vi.fn(),previewIcon:vi.fn(),add:vi.fn(),update:vi.fn(),archive:vi.fn(),restore:vi.fn(),clearCache:vi.fn(),start:vi.fn()}))
vi.mock('@/lib/rss-api',()=>({rssAPI:api,feedsQueryKey:['rss','feeds']}))
vi.mock('@/lib/preferences',()=>({preferencesAPI:{update:vi.fn()}}))
vi.mock('@/lib/navigation-api',()=>({navigationQueryKey:['navigation'],navigationAPI:{list:vi.fn(async()=>({feeds:[],categories:[],totals:{total:0,unread:0,favorites:0}}))}}))
import { FeedSettings } from './FeedSettings'
import { AddFeedDialog } from './AddFeedDialog'
const feed:Feed={id:'one',title:'测试源',url:'https://example.test/feed',revision:4,archived:false,site_url:'',description:'',last_error:'',category_ids:[],auto_read_skip_favorites:true}
function setup() { return render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}})}><FeedSettings/></QueryClientProvider>) }
beforeEach(()=>{
  vi.resetAllMocks();useWorkspace.setState({preferences:preferencesFixture()})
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
  await userEvent.click(screen.getByRole('radio',{name:/全文/}));await userEvent.click(add)
  expect(await screen.findByRole('alert')).toHaveTextContent('无法连接订阅')
  expect(screen.getByRole('textbox',{name:'订阅或网页地址'})).toHaveValue('https://example.test')
  await userEvent.click(add)
  await waitFor(()=>expect(api.add).toHaveBeenLastCalledWith({url:'https://example.test/full',title:'全文',category_ids:[],reader_open_mode:'global'}, expect.any(Function)))
  await waitFor(()=>expect(screen.queryByRole('button',{name:'添加订阅'})).not.toBeInTheDocument())
})
it('添加订阅时可为单个订阅源选择点击文章的打开方式',async()=>{
  api.discover.mockResolvedValue([{title:'全文',url:'https://example.test/full',type:'rss'}])
  api.add.mockResolvedValue({...feed,reader_open_mode:'feed'})
  setup()
  await userEvent.type(screen.getByRole('textbox',{name:'订阅或网页地址'}),'https://example.test/full')
  await userEvent.click(screen.getByRole('button',{name:'查找订阅'}))
  const group = await screen.findByRole('radiogroup',{name:'点击文章时'})
  expect(within(group).getByRole('radio',{name:'跟随全局设置'})).toBeChecked()
  await userEvent.click(within(group).getByRole('radio',{name:'订阅预览'}))
  await userEvent.click(screen.getByRole('button',{name:'添加订阅'}))
  await waitFor(()=>expect(api.add).toHaveBeenLastCalledWith(expect.objectContaining({reader_open_mode:'feed'}), expect.any(Function)))
})
it('编辑保存携带打开时的 revision；冲突不会自动覆盖或关闭',async()=>{
  api.update.mockRejectedValue(new Error('数据已变更，请重新载入'))
  setup();await userEvent.click(await screen.findByRole('button',{name:'编辑 测试源'}))
  const dialog=screen.getByRole('dialog',{name:'编辑订阅'})
  await userEvent.clear(within(dialog).getByRole('textbox',{name:'名称'}));await userEvent.type(within(dialog).getByRole('textbox',{name:'名称'}),'新名称')
  await userEvent.click(within(dialog).getByRole('button',{name:'保存订阅'}))
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('数据已变更')
  expect(api.update).toHaveBeenCalledWith(expect.objectContaining({revision:4,title:'新名称'}),expect.any(AbortSignal), expect.any(Function))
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
  const website=await screen.findByRole('radio',{name:'网站图标'})
  await waitFor(()=>expect(website).toHaveAttribute('aria-checked','true'))
  await userEvent.click(screen.getByRole('radio',{name:'内置图标'}))
  await userEvent.click(screen.getByRole('button',{name:'添加订阅'}))
  await waitFor(()=>expect(api.add).toHaveBeenCalledWith(expect.objectContaining({use_default_icon:true}), expect.any(Function)))
})

it('编辑时回填自定义图标网址并提交更新后的地址',async()=>{
  api.list.mockResolvedValue({items:[{...feed,custom_icon_url:'https://cdn.example.test/old.ico'}],categories:[]})
  api.update.mockResolvedValue(feed)
  setup()
  await userEvent.click(await screen.findByRole('button',{name:'编辑 测试源'}))
  const dialog=within(screen.getByRole('dialog',{name:'编辑订阅'}))
  const iconURL=dialog.getByRole('textbox',{name:'图标网址'})
  expect(iconURL).toHaveValue('https://cdn.example.test/old.ico')
  await userEvent.clear(iconURL)
  await userEvent.type(iconURL,'https://cdn.example.test/new.png')
  await userEvent.click(dialog.getByRole('button',{name:'保存订阅'}))
  await waitFor(()=>expect(api.update).toHaveBeenCalledWith(
    expect.objectContaining({custom_icon_url:'https://cdn.example.test/new.png',revision:4}),
    expect.any(AbortSignal),
    expect.any(Function),
  ))
})


it('访问受限发现目标前显示目标及风险，并把取消传回调用方', async () => {
  const target = 'http://nas.internal:80 → 192.168.1.7:80'
  const decision = vi.fn()
  api.discover.mockImplementation(async (_url, confirm: (target: string, recurring: boolean) => Promise<boolean>) => {
    decision(await confirm(target, false))
    return []
  })
  setup()
  await userEvent.type(screen.getByRole('textbox', { name: '订阅或网页地址' }), 'http://nas.internal/rss')
  await userEvent.click(screen.getByRole('button', { name: '查找订阅' }))
  const dialog = within(await screen.findByRole('dialog', { name: '允许访问受限订阅地址？' }))
  expect(dialog.getByText(/192\.168\.1\.7:80.*局域网设备/)).toBeInTheDocument()
  expect(decision).not.toHaveBeenCalled()
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(decision).toHaveBeenCalledWith(false))
  expect(api.add).not.toHaveBeenCalled()
})

it('快捷添加时先确认实际地址，再继续添加并保存刷新授权', async () => {
  const url = 'http://localhost:8080/rss'
  const onAdded = vi.fn()
  api.add.mockImplementation(async (_request, confirm: (target: string, recurring: boolean) => Promise<boolean>) => {
    if (!await confirm('http://localhost:8080 → 127.0.0.1:8080', true)) {
      throw new Error('已取消')
    }
    return feed
  })
  const provider = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={provider}>
    <AddFeedDialog open initial={{ url }} onOpenChange={vi.fn()} onAdded={onAdded} />
  </QueryClientProvider>)

  const add = within(screen.getByRole('dialog', { name: '添加订阅' }))
  await userEvent.click(add.getByRole('button', { name: '添加订阅' }))
  const confirmation = within(await screen.findByRole('dialog', { name: '允许访问受限订阅地址？' }))
  expect(confirmation.getByText(/127\.0\.0\.1:8080.*刷新此订阅/)).toBeInTheDocument()
  expect(onAdded).not.toHaveBeenCalled()
  await userEvent.click(confirmation.getByRole('button', { name: '确认访问' }))
  await waitFor(() => expect(onAdded).toHaveBeenCalledWith(url))
  expect(api.add).toHaveBeenCalledTimes(1)
})
