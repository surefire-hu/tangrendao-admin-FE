import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Card, Input, InputNumber, Popconfirm, Select, Space, Switch, Table, Tag, Typography, message } from 'antd'
import { PlusOutlined, PushpinFilled } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { apiClient } from '../../api/client'

const { Title, Text } = Typography

interface HomeQuestion {
  id: number
  text: string
  country: string
  is_pinned: boolean
  is_active: boolean
  sort_order: number
  created_at: string
}

const COUNTRIES = [
  { value: '', label: '全部国家' },
  { value: 'IT', label: '意大利 IT' },
  { value: 'ES', label: '西班牙 ES' },
  { value: 'FR', label: '法国 FR' },
  { value: 'DE', label: '德国 DE' },
  { value: 'GB', label: '英国 GB' },
]
const countryLabel = (c: string) => COUNTRIES.find((x) => x.value === c)?.label ?? c

const api = {
  list: () => apiClient.get<{ results: HomeQuestion[] }>('/admin/home-questions/'),
  create: (data: Partial<HomeQuestion>) => apiClient.post<HomeQuestion>('/admin/home-questions/', data),
  update: (id: number, data: Partial<HomeQuestion>) => apiClient.patch<HomeQuestion>(`/admin/home-questions/${id}/`, data),
  remove: (id: number) => apiClient.delete(`/admin/home-questions/${id}/`),
}

/** 首页「试试问我」: the app shows 4 — pinned first, the rest at random. */
export function HomeQuestionsPage() {
  const [rows, setRows] = useState<HomeQuestion[]>([])
  const [loading, setLoading] = useState(false)
  const [text, setText] = useState('')
  const [country, setCountry] = useState('IT')
  const [filter, setFilter] = useState<string | undefined>(undefined)

  const load = useCallback(async () => {
    setLoading(true)
    try { setRows((await api.list()).data.results) } finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])

  const add = async () => {
    if (!text.trim()) return
    await api.create({ text: text.trim(), country })
    setText('')
    message.success('已添加')
    load()
  }

  const patch = async (row: HomeQuestion, data: Partial<HomeQuestion>) => {
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, ...data } : r)))
    try { await api.update(row.id, data) } catch { load() }
  }

  const pinnedFor = (c: string) => rows.filter((r) => r.is_active && r.is_pinned && (r.country === '' || r.country === c)).length
  const warnIT = pinnedFor('IT') > 4

  const shown = filter === undefined ? rows : rows.filter((r) => r.country === filter)

  const columns: ColumnsType<HomeQuestion> = [
    {
      title: '问题',
      dataIndex: 'text',
      render: (v: string, row) => (
        <Text
          editable={{ onChange: (t) => t.trim() && t !== v && patch(row, { text: t.trim() }) }}
          type={row.is_active ? undefined : 'secondary'}
        >
          {v}
        </Text>
      ),
    },
    {
      title: '国家',
      dataIndex: 'country',
      width: 130,
      render: (c: string, row) => (
        <Select size="small" value={c} options={COUNTRIES} style={{ width: 120 }} onChange={(v) => patch(row, { country: v })} />
      ),
    },
    {
      title: <span><PushpinFilled /> 总是显示</span>,
      dataIndex: 'is_pinned',
      width: 100,
      render: (v: boolean, row) => <Switch size="small" checked={v} onChange={(c) => patch(row, { is_pinned: c })} />,
    },
    {
      title: '启用',
      dataIndex: 'is_active',
      width: 80,
      render: (v: boolean, row) => <Switch size="small" checked={v} onChange={(c) => patch(row, { is_active: c })} />,
    },
    {
      title: '排序',
      dataIndex: 'sort_order',
      width: 90,
      responsive: ['md'],
      render: (v: number, row) => (
        <InputNumber size="small" value={v} style={{ width: 70 }} onBlur={(e) => {
          const n = Number(e.target.value)
          if (!Number.isNaN(n) && n !== v) patch(row, { sort_order: n })
        }} />
      ),
    },
    {
      title: '',
      key: 'del',
      width: 70,
      render: (_, row) => (
        <Popconfirm title="删除这个问题？" onConfirm={async () => { await api.remove(row.id); load() }}>
          <Button size="small" danger type="link">删除</Button>
        </Popconfirm>
      ),
    },
  ]

  return (
    <div>
      <Title level={4} style={{ marginBottom: 12 }}>首页问题（试试问我）</Title>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="App 首页每次显示 4 个问题"
        description={
          <span>
            先显示所有「总是显示」的问题（按排序），剩下的位置从启用的问题里<b>随机</b>挑。
            「全部国家」的问题所有国家都显示；选了国家的只给该国用户看。点问题文字可以直接修改。
          </span>
        }
      />
      {warnIT && <Alert type="warning" showIcon style={{ marginBottom: 16 }} message="意大利用户的「总是显示」超过 4 个，只会显示前 4 个（按排序）。" />}

      <Card style={{ marginBottom: 16 }}>
        <Space.Compact style={{ width: '100%' }}>
          <Select value={country} options={COUNTRIES} style={{ width: 130 }} onChange={setCountry} />
          <Input
            placeholder="输入一个用户常问的问题，例如：居留快到期了，续居留要准备什么？"
            value={text}
            maxLength={200}
            onChange={(e) => setText(e.target.value)}
            onPressEnter={add}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={add}>添加</Button>
        </Space.Compact>
      </Card>

      <Card>
        <Space style={{ marginBottom: 12 }} wrap>
          <Select
            allowClear
            placeholder="按国家筛选"
            style={{ width: 150 }}
            value={filter}
            onChange={(v) => setFilter(v)}
            options={COUNTRIES}
          />
          <Text type="secondary">
            共 {rows.length} 个 · 启用 {rows.filter((r) => r.is_active).length} 个 ·
            总是显示 {rows.filter((r) => r.is_active && r.is_pinned).length} 个
          </Text>
          {filter !== undefined && <Tag>{countryLabel(filter)}</Tag>}
        </Space>
        <Table
          rowKey="id"
          size="small"
          loading={loading}
          columns={columns}
          dataSource={shown}
          pagination={false}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  )
}
