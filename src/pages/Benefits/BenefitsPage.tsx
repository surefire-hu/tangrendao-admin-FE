// 补贴审核: benefits found on the official sites (or added by hand), drafted
// in Chinese by the AI. Nothing reaches the 补贴查询 小程序 — nor any
// notification — until someone publishes it here.
import { useState, useEffect, useCallback } from 'react'
import {
  Table, Tag, Button, Drawer, Form, Input, Select, DatePicker, InputNumber, Space, Tabs, Modal,
  Typography, Switch, message, Popconfirm, Alert, Row, Col, Badge, Tooltip,
  Radio,
} from 'antd'
import { PlusOutlined, CheckOutlined, CloseOutlined, SaveOutlined, LinkOutlined, ReloadOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import type { ColumnsType } from 'antd/es/table'
import { apiClient } from '../../api/client'
import { useIsMobile } from '../../hooks/useIsMobile'

const { Text, Paragraph } = Typography

type Status = 'pending' | 'published' | 'rejected'
type Level = 'national' | 'region' | 'city'

interface Benefit {
  id: number
  status: Status
  level: Level
  region: string
  city: string
  title: string
  summary: string
  amount: string
  who: string[]
  documents: string[]
  how: string
  apply_url: string
  opens_on: string | null
  deadline: string | null
  audiences: string[]
  isee_max: number | null
  for_business: boolean
  gender: '' | 'f' | 'm'
  warnings?: { level: 'warn' | 'info'; text: string }[]
  source_url: string
  source_name: string
  original_title: string
  original_text: string
  ai_note: string
  created_at: string
  reviewed_at: string | null
  reviewed_by_name: string
  notified: number
  reach?: number
}

interface Source {
  id: number
  name: string
  level: Level
  region: string
  city: string
  kind: 'rss' | 'sitemap'
  url: string
  include: string
  keywords: boolean
  is_active: boolean
  checked_at: string | null
  error: string
}

const LEVELS: Record<Level, string> = { national: '全国', region: '大区', city: '城市' }
const LEVEL_COLORS: Record<Level, string> = { national: 'red', region: 'blue', city: 'green' }
const fmt = (v: string | null) => (v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '—')

function where(b: { level: Level; region: string; city: string }) {
  return <Tag color={LEVEL_COLORS[b.level]}>{b.level === 'national' ? '全国' : b.level === 'region' ? b.region || '大区' : b.city || '城市'}</Tag>
}

export function BenefitsPage() {
  const isMobile = useIsMobile()
  const [tab, setTab]             = useState<Status | 'sources'>('pending')
  const [items, setItems]         = useState<Benefit[]>([])
  const [total, setTotal]         = useState(0)
  const [page, setPage]           = useState(1)
  const [q, setQ]                 = useState('')
  const [loading, setLoading]     = useState(false)
  const [audiences, setAudiences] = useState<Record<string, string>>({})
  const [selected, setSelected]   = useState<Benefit | null>(null)
  const [busy, setBusy]           = useState(false)
  const [adding, setAdding]       = useState(false)
  const [form]                    = Form.useForm()

  useEffect(() => {
    apiClient.get<{ audiences: Record<string, string> }>('/benefits/admin/meta/').then(r => setAudiences(r.data.audiences)).catch(() => {})
  }, [])

  const load = useCallback(async () => {
    if (tab === 'sources') return
    setLoading(true)
    try {
      const r = await apiClient.get<{ count: number; results: Benefit[] }>('/benefits/admin/', { params: { status: tab, page, q } })
      setItems(r.data.results)
      setTotal(r.data.count)
    } finally {
      setLoading(false)
    }
  }, [tab, page, q])

  useEffect(() => { load() }, [load])

  async function open(b: Benefit) {
    const r = await apiClient.get<Benefit>(`/benefits/admin/${b.id}/`)
    setSelected(r.data)
    form.setFieldsValue({
      ...r.data,
      who: r.data.who.join('\n'),
      documents: r.data.documents.join('\n'),
      opens_on: r.data.opens_on ? dayjs(r.data.opens_on) : null,
      deadline: r.data.deadline ? dayjs(r.data.deadline) : null,
    })
  }

  function values() {
    const v = form.getFieldsValue()
    const lines = (s: string) => (s || '').split('\n').map(x => x.trim()).filter(Boolean)
    return {
      ...v,
      who: lines(v.who),
      documents: lines(v.documents),
      opens_on: v.opens_on ? v.opens_on.format('YYYY-MM-DD') : null,
      deadline: v.deadline ? v.deadline.format('YYYY-MM-DD') : null,
      isee_max: v.isee_max ?? null,
    }
  }

  async function save(): Promise<Benefit | null> {
    if (!selected) return null
    setBusy(true)
    try {
      const r = await apiClient.patch<Benefit>(`/benefits/admin/${selected.id}/`, values())
      setSelected(r.data)
      setItems(prev => prev.map(x => (x.id === r.data.id ? r.data : x)))
      return r.data
    } catch {
      message.error('保存失败，请检查填写的内容')
      return null
    } finally {
      setBusy(false)
    }
  }

  async function publish() {
    if (!(await save()) || !selected) return
    setBusy(true)
    try {
      await apiClient.post(`/benefits/admin/${selected.id}/publish/`)
      message.success('已发布，正在通知符合条件的用户')
      setSelected(null)
      load()
    } catch (e) {
      message.error((e as { response?: { data?: { error?: string } } }).response?.data?.error || '发布失败')
    } finally {
      setBusy(false)
    }
  }

  async function reject() {
    if (!selected) return
    setBusy(true)
    try {
      await apiClient.post(`/benefits/admin/${selected.id}/reject/`)
      message.success('已标为不发布')
      setSelected(null)
      load()
    } finally {
      setBusy(false)
    }
  }

  const columns: ColumnsType<Benefit> = [
    { title: '地区', render: (_: unknown, b: Benefit) => where(b), width: 90 },
    {
      title: '补贴',
      render: (_: unknown, b: Benefit) => (
        <div style={{ minWidth: 160 }}>
          {b.for_business && <Tag color="purple">企业</Tag>}{b.gender === 'f' && <Tag color="magenta">女性</Tag>}{b.gender === 'm' && <Tag color="blue">男性</Tag>}<Text strong>{b.title}</Text>
          <div><Text type="secondary" style={{ fontSize: 12 }}>{b.original_title}</Text></div>
          {tab === 'rejected' && b.ai_note && <div><Text type="secondary" style={{ fontSize: 12 }}>{b.ai_note}</Text></div>}
        </div>
      ),
    },
    {
      title: '检查', width: 70,
      render: (_: unknown, b: Benefit) => {
        const w = b.warnings || []
        const n = w.filter(x => x.level === 'warn').length
        if (!w.length) return tab === 'pending' ? <Tag color="green">OK</Tag> : null
        return (
          <Tooltip title={<ul style={{ margin: 0, paddingLeft: 16 }}>{w.map((x, i) => <li key={i}>{x.text}</li>)}</ul>}>
            <Tag color={n ? 'orange' : 'blue'}>{n ? `⚠ ${n}` : `ⓘ ${w.length}`}</Tag>
          </Tooltip>
        )
      },
    },
    { title: '金额', dataIndex: 'amount', width: 180, responsive: ['md'], render: (v: string) => v || '—' },
    { title: '截止', dataIndex: 'deadline', width: 110, responsive: ['sm'], render: (v: string | null) => v || '—' },
    { title: '来源', dataIndex: 'source_name', width: 150, responsive: ['md'], render: (v: string) => v || '人工添加' },
    tab === 'published'
      ? { title: '已通知', dataIndex: 'notified', width: 80, responsive: ['md'] }
      : { title: '发现时间', dataIndex: 'created_at', width: 140, render: fmt, responsive: ['md'] },
    {
      title: '',
      width: 80,
      render: (_: unknown, b: Benefit) => <Button size="small" onClick={() => open(b)}>{tab === 'pending' ? '审核' : '查看'}</Button>,
    },
  ]

  const drawerActions = selected && (
    <Space wrap>
      <Button icon={<SaveOutlined />} loading={busy} onClick={async () => { if (await save()) message.success('已保存') }}>保存</Button>
      {selected.status !== 'rejected' && (
        <Button danger icon={<CloseOutlined />} loading={busy} onClick={reject}>不发布</Button>
      )}
      {selected.status !== 'published' && (
        <Popconfirm
          title="发布这项补贴？"
          description={`发布后会通知约 ${selected.reach ?? 0} 位符合条件的用户，通知发出后无法撤回。`}
          okText="发布"
          cancelText="取消"
          onConfirm={publish}
        >
          <Button type="primary" icon={<CheckOutlined />} loading={busy}>发布并通知</Button>
        </Popconfirm>
      )}
    </Space>
  )

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        <Text strong style={{ fontSize: 18 }}>补贴审核</Text>
        <Space style={isMobile ? { width: '100%' } : undefined}>
          <Input.Search placeholder="搜索名称、城市、大区" allowClear onSearch={v => { setPage(1); setQ(v) }} style={{ width: isMobile ? 'calc(100vw - 150px)' : 240 }} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>手动添加</Button>
        </Space>
      </div>
      <Paragraph type="secondary" style={{ marginBottom: 8 }}>
        每天早上从官方网站找到的新补贴，AI 已写成中文草稿。只有在这里发布后，用户才会在「补贴查询」里看到，并收到通知（只发给符合条件的用户）。
      </Paragraph>

      <Tabs
        activeKey={tab}
        onChange={k => { setTab(k as Status | 'sources'); setPage(1) }}
        items={[
          { key: 'pending', label: <Badge count={tab === 'pending' ? total : 0} size="small" offset={[8, 0]}>待审核</Badge> },
          { key: 'published', label: '已发布' },
          { key: 'rejected', label: '不发布 / AI 判断不是补贴' },
          { key: 'sources', label: '官方来源' },
        ]}
      />

      {tab === 'sources' ? <SourcesTab /> : (
        <Table
          dataSource={items}
          columns={columns}
          rowKey="id"
          loading={loading}
          size="small"
          scroll={{ x: 'max-content' }}
          pagination={{ current: page, total, pageSize: 20, onChange: setPage, showTotal: t => `共 ${t} 条` }}
        />
      )}

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        width={isMobile ? '100%' : Math.min(1200, window.innerWidth)}
        title={selected ? <Space wrap size={4}>{where(selected)}{selected.title}</Space> : ''}
        extra={!isMobile && selected && drawerActions}
        footer={isMobile && selected ? drawerActions : undefined}
      >
        {selected && (
          <Row gutter={[24, 16]}>
            <Col xs={24} lg={13}>
              {/* What to check before publishing (computed by the backend: old years, no amount,
                  no date, no residence-permit rule, the AI's doubts) — none: the card looks complete. */}
              {selected.status !== 'published' && (selected.warnings?.length ? (
                <Alert type={selected.warnings.some(w => w.level === 'warn') ? 'warning' : 'info'} showIcon style={{ marginBottom: 12 }}
                  message="发布前请检查"
                  description={<ul style={{ margin: 0, paddingLeft: 18 }}>{selected.warnings.map((w, i) => (
                    <li key={i} style={w.level === 'warn' ? { color: '#d46b08', fontWeight: 600 } : undefined}>{w.text}</li>))}</ul>} />
              ) : selected.status === 'pending' && (
                <Alert type="success" showIcon style={{ marginBottom: 12 }} message="没有发现问题，可以直接发布" />
              ))}
              {selected.status === 'published' && (
                <Alert type="success" showIcon style={{ marginBottom: 12 }}
                  message={`${fmt(selected.reviewed_at)} 由 ${selected.reviewed_by_name || '—'} 发布，已通知 ${selected.notified} 人`} />
              )}
              <Form form={form} layout="vertical" size="small">
                <Form.Item name="title" label="名称" rules={[{ required: true }]}><Input maxLength={120} /></Form.Item>
                <Form.Item name="summary" label="简介（2–3 句）"><Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} /></Form.Item>
                <Space wrap>
                  <Form.Item name="level" label="范围">
                    <Select style={{ width: 100 }} options={Object.entries(LEVELS).map(([value, label]) => ({ value, label }))} />
                  </Form.Item>
                  <Form.Item name="region" label="大区"><Input style={{ width: 130 }} placeholder="如 Toscana" /></Form.Item>
                  <Form.Item name="city" label="城市"><Input style={{ width: 130 }} placeholder="如 Prato" /></Form.Item>
                </Space>
                <Form.Item name="amount" label="金额"><Input maxLength={120} /></Form.Item>
                <Space wrap>
                  <Form.Item name="opens_on" label="开始申请"><DatePicker /></Form.Item>
                  <Form.Item name="deadline" label="截止日期"><DatePicker /></Form.Item>
                  <Form.Item name="isee_max" label="ISEE 上限 (€)"><InputNumber min={0} step={1000} style={{ width: 140 }} /></Form.Item>
                </Space>
                <Form.Item name="for_business" label="给企业/商家（小程序里放在「企业与商家」，个人和家庭默认看不到）" valuePropName="checked">
                  <Switch checkedChildren="企业" unCheckedChildren="个人/家庭" />
                </Form.Item>
                <Form.Item name="gender" label="只限女性 / 只限男性（妈妈奖金、产假、女性创业 = 女性；父亲陪产假 = 男性）。另一个性别的人完全看不到">
                  <Radio.Group optionType="button" options={[{ value: '', label: '男女都可以' }, { value: 'f', label: '只限女性' }, { value: 'm', label: '只限男性' }]} />
                </Form.Item>
                <Form.Item name="audiences" label="适用人群（决定通知谁；空 = 所有人）">
                  <Select mode="multiple" allowClear options={Object.entries(audiences).map(([value, label]) => ({ value, label }))} />
                </Form.Item>
                <Form.Item name="who" label="申请条件（每行一条）"><Input.TextArea autoSize={{ minRows: 3, maxRows: 10 }} /></Form.Item>
                <Form.Item name="documents" label="需要的文件（每行一项）"><Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} /></Form.Item>
                <Form.Item name="how" label="怎么申请"><Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} /></Form.Item>
                <Form.Item name="apply_url" label="申请网址"><Input /></Form.Item>
              </Form>
            </Col>
            <Col xs={24} lg={11}>
              <Text type="secondary">原文（{selected.source_name || '人工添加'}）</Text>
              <div style={{ margin: '4px 0 8px' }}>
                <Text strong>{selected.original_title}</Text>
                {selected.source_url && (
                  <div><a href={selected.source_url} target="_blank" rel="noreferrer"><LinkOutlined /> 打开官方页面</a></div>
                )}
              </div>
              <div style={{ background: '#f5f5f5', borderRadius: 8, padding: 12, maxHeight: '75vh', overflow: 'auto', whiteSpace: 'pre-wrap', fontSize: 12 }}>
                {selected.original_text || '—'}
              </div>
            </Col>
          </Row>
        )}
      </Drawer>

      <AddModal open={adding} onClose={() => setAdding(false)} onAdded={b => { setAdding(false); setTab('pending'); load(); open(b) }} />
    </div>
  )
}

function AddModal({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (b: Benefit) => void }) {
  const isMobile = useIsMobile()
  const [form] = Form.useForm()
  const [busy, setBusy] = useState(false)
  const level = Form.useWatch('level', form)

  async function submit() {
    const v = await form.validateFields()
    if (!v.url && !v.text) { message.error('请填写网址或粘贴内容'); return }
    setBusy(true)
    try {
      const r = await apiClient.post<Benefit>('/benefits/admin/add/', v, { timeout: 120_000 })
      form.resetFields()
      onAdded(r.data)
    } catch (e) {
      message.error((e as { response?: { data?: { error?: string } } }).response?.data?.error || '添加失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onCancel={onClose} title="手动添加补贴" okText="AI 生成草稿" confirmLoading={busy} onOk={submit} width={isMobile ? '100%' : 640}>
      <Paragraph type="secondary">
        用于我们不能自动读取的网站（米兰、罗马、普拉托市政府、税务局等）：填写官方网址，或复制页面内容粘贴在下面。AI 写好草稿后在「待审核」里检查再发布。
      </Paragraph>
      <Form form={form} layout="vertical" initialValues={{ level: 'city' }}>
        <Form.Item name="url" label="官方网址"><Input placeholder="https://…" /></Form.Item>
        <Form.Item name="title" label="标题（粘贴内容时填写）"><Input /></Form.Item>
        <Form.Item name="text" label="或粘贴页面内容"><Input.TextArea autoSize={{ minRows: 4, maxRows: 12 }} /></Form.Item>
        <Space wrap>
          <Form.Item name="level" label="范围">
            <Select style={{ width: 100 }} options={Object.entries(LEVELS).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
          {level !== 'national' && <Form.Item name="region" label="大区" rules={[{ required: true }]}><Input style={{ width: 140 }} placeholder="如 Toscana" /></Form.Item>}
          {level === 'city' && <Form.Item name="city" label="城市" rules={[{ required: true }]}><Input style={{ width: 140 }} placeholder="如 Prato" /></Form.Item>}
        </Space>
      </Form>
    </Modal>
  )
}

function SourcesTab() {
  const [rows, setRows] = useState<Source[]>([])
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)
  const [form] = Form.useForm()

  const load = () => {
    setLoading(true)
    apiClient.get<Source[]>('/benefits/admin/sources/').then(r => setRows(r.data)).finally(() => setLoading(false))
  }
  useEffect(load, [])

  async function toggle(s: Source, is_active: boolean) {
    const r = await apiClient.patch<Source>(`/benefits/admin/sources/${s.id}/`, { is_active })
    setRows(prev => prev.map(x => (x.id === s.id ? r.data : x)))
  }

  async function add() {
    const v = await form.validateFields()
    try {
      await apiClient.post('/benefits/admin/sources/', v)
      form.resetFields()
      setAdding(false)
      load()
    } catch {
      message.error('添加失败，请检查网址')
    }
  }

  return (
    <>
      <Paragraph type="secondary">
        每天早上 7:30 检查这些官方网站（只读取允许自动访问的网站）。拒绝自动访问的网站请用「手动添加」。
      </Paragraph>
      <Space style={{ marginBottom: 8 }}>
        <Button icon={<PlusOutlined />} onClick={() => setAdding(true)}>添加来源</Button>
        <Button icon={<ReloadOutlined />} onClick={load}>刷新</Button>
      </Space>
      <Table
        dataSource={rows}
        rowKey="id"
        loading={loading}
        size="small"
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: '名称', dataIndex: 'name' },
          { title: '地区', render: (_: unknown, s: Source) => where(s), width: 100 },
          { title: '类型', dataIndex: 'kind', width: 80, responsive: ['md'] },
          { title: '网址', dataIndex: 'url', ellipsis: true, responsive: ['md'], render: (v: string) => <a href={v} target="_blank" rel="noreferrer">{v}</a> },
          { title: '上次检查', dataIndex: 'checked_at', width: 140, render: fmt, responsive: ['md'] },
          { title: '错误', dataIndex: 'error', width: 160, ellipsis: true, render: (v: string) => (v ? <Text type="danger">{v}</Text> : '—') },
          { title: '启用', dataIndex: 'is_active', width: 70, render: (v: boolean, s: Source) => <Switch size="small" checked={v} onChange={c => toggle(s, c)} /> },
        ]}
      />
      <Modal open={adding} onCancel={() => setAdding(false)} onOk={add} title="添加官方来源" okText="添加">
        <Form form={form} layout="vertical" initialValues={{ level: 'region', kind: 'rss', keywords: true, is_active: true }}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}><Input placeholder="如 Regione Toscana 新闻" /></Form.Item>
          <Space wrap>
            <Form.Item name="level" label="范围">
              <Select style={{ width: 100 }} options={Object.entries(LEVELS).map(([value, label]) => ({ value, label }))} />
            </Form.Item>
            <Form.Item name="region" label="大区"><Input style={{ width: 130 }} /></Form.Item>
            <Form.Item name="city" label="城市"><Input style={{ width: 130 }} /></Form.Item>
            <Form.Item name="kind" label="类型">
              <Select style={{ width: 110 }} options={[{ value: 'rss', label: 'RSS' }, { value: 'sitemap', label: 'Sitemap' }]} />
            </Form.Item>
          </Space>
          <Form.Item name="url" label="网址" rules={[{ required: true, type: 'url' }]}><Input /></Form.Item>
          <Form.Item name="include" label="只看网址里含有（正则，可空）"><Input /></Form.Item>
          <Form.Item name="keywords" label="只读标题里提到补贴的" valuePropName="checked"><Switch /></Form.Item>
        </Form>
      </Modal>
    </>
  )
}
