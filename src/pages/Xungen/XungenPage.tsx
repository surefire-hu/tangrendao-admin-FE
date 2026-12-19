// 寻根内容: the surname and 侨乡 pages of the 寻根 小程序. The AI writes a
// draft; nothing is shown to users until it is checked and published here.
// The distribution map needs real figures and their source — never the AI's.
import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Drawer, Form, Input, InputNumber, Modal, Space, Table, Tabs, Tag, Typography, message } from 'antd'
import { CheckOutlined, EditOutlined, RobotOutlined, UndoOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { apiClient } from '../../api/client'
import { useIsMobile } from '../../hooks/useIsMobile'

const { Text } = Typography

type Kind = 'surnames' | 'hometowns'
interface Row {
  id: number
  name: string
  status: 'draft' | 'published'
  ai_note: string
  updated_at: string
  source: string
  // surnames
  pinyin?: string; junwang?: string; tanghao?: string; origin?: string
  famous?: { name: string; note: string }[]
  distribution?: Record<string, number>; distribution_source?: string
  rank?: number | null; rank_source?: string
  // hometowns
  slug?: string; province?: string; aliases?: string[]; story?: string; italy?: string; order?: number
}

const famousToText = (f: Row['famous']) => (f || []).map(x => `${x.name}｜${x.note}`).join('\n')
const textToFamous = (t: string) => (t || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
  const [name, ...rest] = l.split(/[｜|]/)
  return { name: name.trim(), note: rest.join('｜').trim() }
})

// Surnames people looked up in 寻根 and found no page for — most wanted first.
type Miss = { id: number; name: string; count: number; users: number; last_seen: string }
function Misses() {
  const [rows, setRows] = useState<Miss[]>([])
  const [loading, setLoading] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    try { setRows((await apiClient.get<Miss[]>('/xungen/admin/misses/')).data) }
    catch { message.error('加载失败') }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  async function dismiss(name: string) {
    await apiClient.delete('/xungen/admin/misses/', { data: { name } })
    setRows(r => r.filter(x => x.name !== name))
  }
  return (
    <>
      <Alert type="info" showIcon style={{ marginBottom: 12 }}
        message="用户在寻根里搜过、但还没有资料的姓。先补找的人多的；补好的姓发布后会自动从这里消失。不是真姓（打错字、名字）的可以忽略。" />
      <Table rowKey="id" loading={loading} dataSource={rows} size="middle" pagination={{ pageSize: 50 }} scroll={{ x: 'max-content' }} columns={[
        { title: '姓', dataIndex: 'name', width: 90, render: (n: string) => <Typography.Text strong style={{ fontSize: 18 }}>{n}</Typography.Text> },
        { title: '多少人找过', dataIndex: 'users', width: 120 },
        { title: '搜了几次', dataIndex: 'count', width: 110, responsive: ['sm'] },
        { title: '最近一次', dataIndex: 'last_seen', responsive: ['md'], render: (d: string) => new Date(d).toLocaleString('zh-CN') },
        { title: '', width: 90, render: (_: unknown, r: Miss) => <Button size="small" onClick={() => dismiss(r.name)}>忽略</Button> },
      ]} />
    </>
  )
}

export function XungenPage() {
  const isMobile = useIsMobile()
  const [tab, setTab] = useState<Kind | 'misses'>('surnames')
  const kind: Kind = tab === 'misses' ? 'surnames' : tab
  const setKind = (k: string) => setTab(k as Kind | 'misses')
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState<Row | null>(null)
  const [saving, setSaving] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const [draftOpen, setDraftOpen] = useState(false)
  const [form] = Form.useForm()
  const [draftForm] = Form.useForm()

  const load = useCallback(async () => {
    setLoading(true)
    try { setRows((await apiClient.get<Row[]>(`/xungen/admin/${kind}/`)).data) }
    catch { message.error('加载失败') }
    finally { setLoading(false) }
  }, [kind])
  useEffect(() => { void load() }, [load])

  function open(r: Row) {
    setEditing(r)
    form.setFieldsValue({
      ...r,
      famous: famousToText(r.famous),
      distribution: r.distribution && Object.keys(r.distribution).length ? JSON.stringify(r.distribution) : '',
      aliases: (r.aliases || []).join('、'),
    })
  }

  function values() {
    const v = form.getFieldsValue()
    if (kind === 'hometowns') return { ...v, aliases: String(v.aliases || '').split(/[、,，]/).map((x: string) => x.trim()).filter(Boolean) }
    let distribution = {}
    if (String(v.distribution || '').trim()) {
      try { distribution = JSON.parse(v.distribution) } catch { throw new Error('分布数据不是合法的 JSON，如 {"浙": 5, "闽": 3}') }
    }
    return { ...v, famous: textToFamous(v.famous), distribution }
  }

  async function save(status?: Row['status']) {
    if (!editing) return
    setSaving(true)
    try {
      const body = { ...values(), ...(status ? { status } : {}) }
      const r = await apiClient.patch<Row>(`/xungen/admin/${kind}/${editing.id}/`, body)
      message.success(status === 'published' ? '已发布，用户现在能看到' : status === 'draft' ? '已撤回为待审核' : '已保存')
      setEditing(r.data)
      void load()
    } catch (e: any) {
      const d = e?.response?.data
      message.error(e?.message && !d ? e.message : (d && typeof d === 'object' ? String(Object.values(d)[0]) : '保存失败'))
    } finally {
      setSaving(false)
    }
  }

  async function draft() {
    const v = draftForm.getFieldsValue()
    setDrafting(true)
    try {
      const body = kind === 'surnames'
        ? { names: String(v.names || '').split(/[\s,，、]+/).filter(Boolean) }
        : { slug: v.slug, name: v.name, province: v.province }
      const r = await apiClient.post<Row[]>(`/xungen/admin/${kind}/draft/`, body)
      message.success(`AI 写好了 ${r.data.length} 篇草稿，请检查后发布`)
      setDraftOpen(false)
      draftForm.resetFields()
      void load()
    } catch (e: any) {
      message.error(e?.response?.data?.detail || 'AI 起草失败，请重试')
    } finally {
      setDrafting(false)
    }
  }

  const columns = [
    { title: kind === 'surnames' ? '姓' : '侨乡', dataIndex: 'name', width: 110,
      render: (n: string, r: Row) => <Text strong style={{ fontSize: 16 }}>{n}{r.province ? <Text type="secondary" style={{ fontSize: 12 }}> {r.province}</Text> : null}</Text> },
    { title: '状态', dataIndex: 'status', width: 90,
      render: (s: string) => s === 'published' ? <Tag color="green">已发布</Tag> : <Tag color="orange">待审核</Tag> },
    { title: kind === 'surnames' ? '郡望 / 堂号' : '内容', render: (_: unknown, r: Row) => kind === 'surnames'
        ? <Text>{[r.junwang, r.tanghao].filter(Boolean).join(' · ') || '—'}</Text>
        : <Text type="secondary" ellipsis style={{ maxWidth: isMobile ? 180 : 420 }}>{r.story || '—'}</Text> },
    ...(kind === 'surnames' ? [{ title: '排名', dataIndex: 'rank', width: 70, responsive: ['md' as const], render: (r: number | null) => r ? `第 ${r}` : '—' }] : []),
    ...(kind === 'surnames' ? [{ title: '分布图', width: 90, responsive: ['md' as const],
      render: (_: unknown, r: Row) => r.distribution && Object.keys(r.distribution).length ? <Tag color="blue">有数据</Tag> : <Text type="secondary">—</Text> }] : []),
    { title: 'AI 的疑问', dataIndex: 'ai_note', width: 260, responsive: ['md' as const], render: (t: string) => t ? <Text type="warning" ellipsis style={{ maxWidth: 240 }}>{t}</Text> : null },
    { title: '更新', dataIndex: 'updated_at', width: 110, responsive: ['md' as const], render: (d: string) => dayjs(d).format('MM-DD HH:mm') },
    { title: '', width: 80, render: (_: unknown, r: Row) => <Button size="small" icon={<EditOutlined />} onClick={() => open(r)}>审核</Button> },
  ]

  return (
    <div>
      <Space wrap style={{ marginBottom: 16, justifyContent: 'space-between', width: '100%' }}>
        <Tabs activeKey={tab} onChange={setKind} items={[{ key: 'surnames', label: '姓氏' }, { key: 'hometowns', label: '侨乡' }, { key: 'misses', label: '用户在找的姓' }]} />
        {tab !== 'misses' && <Button type="primary" icon={<RobotOutlined />} onClick={() => setDraftOpen(true)}>AI 起草</Button>}
      </Space>
      {tab === 'misses' ? <Misses /> : <>
      <Alert type="info" showIcon style={{ marginBottom: 12 }}
        message="AI 写的是草稿：核对事实（起源、郡望、名人、侨史）后再发布。已发布的内容 AI 不会再改。分布图只能填有出处的真实数据。" />
      <Table rowKey="id" loading={loading} dataSource={rows} columns={columns} pagination={{ pageSize: 50 }} size="middle" scroll={{ x: 'max-content' }} />
      </>}

      <Drawer open={!!editing} width={isMobile ? '100%' : 640} onClose={() => setEditing(null)}
        title={editing ? `${editing.name} ${editing.status === 'published' ? '（已发布）' : '（待审核）'}` : ''}
        extra={editing && (
          <Space>
            <Button loading={saving} onClick={() => save()}>保存</Button>
            {editing.status === 'published'
              ? <Button icon={<UndoOutlined />} loading={saving} onClick={() => save('draft')}>撤回</Button>
              : <Button type="primary" icon={<CheckOutlined />} loading={saving} onClick={() => save('published')}>发布</Button>}
          </Space>
        )}>
        {editing?.ai_note && <Alert type="warning" showIcon style={{ marginBottom: 16 }} message="AI 不确定的地方" description={editing.ai_note} />}
        <Form form={form} layout="vertical">
          {kind === 'surnames' ? (
            <>
              <Space wrap style={{ width: '100%' }} align="start">
                <Form.Item name="pinyin" label="拼音"><Input style={{ width: 140 }} /></Form.Item>
                <Form.Item name="junwang" label="郡望"><Input style={{ width: 200 }} /></Form.Item>
                <Form.Item name="tanghao" label="堂号"><Input style={{ width: 200 }} /></Form.Item>
              </Space>
              <Form.Item name="origin" label="起源"><Input.TextArea autoSize={{ minRows: 5, maxRows: 14 }} /></Form.Item>
              <Form.Item name="famous" label="历史名人（每行一位：名字｜一句话介绍）"><Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} /></Form.Item>
              <Form.Item name="source" label="参考资料（显示给用户）"><Input /></Form.Item>
              <Form.Item name="distribution" label='分布数据（可选，JSON：省份简称 → 1–5，如 {"浙": 5, "闽": 3}；空 = 不显示分布图）'>
                <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} placeholder="只填有出处的真实数据" />
              </Form.Item>
              <Form.Item name="distribution_source" label="分布数据来源（有分布数据时必填，显示在图下方）"><Input /></Form.Item>
              <Space wrap align="start">
                <Form.Item name="rank" label="全国排名（第几大姓）"><InputNumber min={1} max={9999} style={{ width: 120 }} /></Form.Item>
                <Form.Item name="rank_source" label="排名来源（有排名时必填）"><Input style={{ width: 380, maxWidth: 'calc(100vw - 40px)' }} /></Form.Item>
              </Space>
            </>
          ) : (
            <>
              <Space wrap style={{ width: '100%' }} align="start">
                <Form.Item name="name" label="名称"><Input style={{ width: 140 }} /></Form.Item>
                <Form.Item name="province" label="省份"><Input style={{ width: 120 }} /></Form.Item>
                <Form.Item name="order" label="排序（小的在前）"><InputNumber min={0} style={{ width: 120 }} /></Form.Item>
              </Space>
              <Form.Item name="aliases" label="其他写法（用户输入老家时用来匹配，用、分隔）"><Input /></Form.Item>
              <Form.Item name="story" label="侨乡介绍"><Input.TextArea autoSize={{ minRows: 5, maxRows: 14 }} /></Form.Item>
              <Form.Item name="italy" label="来到欧洲、来到意大利"><Input.TextArea autoSize={{ minRows: 5, maxRows: 14 }} /></Form.Item>
              <Form.Item name="source" label="参考资料（显示给用户）"><Input /></Form.Item>
            </>
          )}
        </Form>
      </Drawer>

      <Modal open={draftOpen} title={kind === 'surnames' ? 'AI 起草姓氏页' : 'AI 起草侨乡页'} okText="开始起草"
        confirmLoading={drafting} onOk={draft} onCancel={() => setDraftOpen(false)}>
        <Form form={draftForm} layout="vertical">
          {kind === 'surnames' ? (
            <Form.Item name="names" label="姓（一次最多 10 个，用空格或逗号分隔）" extra="已发布的不会被覆盖；每个大约 10 秒">
              <Input placeholder="陈 林 王 周 吴" />
            </Form.Item>
          ) : (
            <Space wrap align="start">
              <Form.Item name="name" label="名称"><Input placeholder="青田" style={{ width: 120 }} /></Form.Item>
              <Form.Item name="province" label="省份"><Input placeholder="浙江" style={{ width: 100 }} /></Form.Item>
              <Form.Item name="slug" label="英文标识"><Input placeholder="qingtian" style={{ width: 140 }} /></Form.Item>
            </Space>
          )}
        </Form>
      </Modal>
    </div>
  )
}
