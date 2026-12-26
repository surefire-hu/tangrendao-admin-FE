import { useCallback, useEffect, useState } from 'react'
import { Card, Input, Rate, Select, Space, Switch, Table, Tag, Typography } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { Link } from 'react-router-dom'
import dayjs from 'dayjs'
import { apiClient } from '../../api/client'

const { Title, Text } = Typography

interface RatingRow {
  id: number
  stars: number
  text: string
  tags: string[]
  is_hidden: boolean
  listing_id: string
  listing_name: string
  user_id: string
  user_display: string
  updated_at: string
}

/** 大众点评 短评: newest first; hide abusive ones (they leave the stars and the list). */
export function ListingRatingsPage() {
  const [rows, setRows] = useState<RatingRow[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [stars, setStars] = useState<number | undefined>()
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiClient.get<{ count: number; results: RatingRow[] }>('/admin/listing-ratings/', {
        params: { page, stars, search: search || undefined },
      })
      setRows(res.data.results)
      setCount(res.data.count)
    } finally {
      setLoading(false)
    }
  }, [page, stars, search])
  useEffect(() => { load() }, [load])

  const toggle = async (row: RatingRow, hidden: boolean) => {
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, is_hidden: hidden } : r)))
    try { await apiClient.patch(`/admin/listing-ratings/${row.id}/`, { is_hidden: hidden }) } catch { load() }
  }

  const columns: ColumnsType<RatingRow> = [
    { title: '星级', dataIndex: 'stars', width: 130, render: (v: number) => <Rate disabled value={v} style={{ fontSize: 13 }} /> },
    {
      title: '短评',
      key: 'text',
      render: (_, r) => (
        <Space direction="vertical" size={2}>
          {r.text ? <Text type={r.is_hidden ? 'secondary' : undefined} delete={r.is_hidden}>{r.text}</Text> : <Text type="secondary">（只打了星）</Text>}
          <Space size={4} wrap>{r.tags.map((t) => <Tag key={t}>{t}</Tag>)}</Space>
        </Space>
      ),
    },
    { title: '商家', dataIndex: 'listing_name', render: (v: string, r) => <Link to={`/publications/listing/${r.listing_id}`}>{v}</Link> },
    { title: '用户', dataIndex: 'user_display', responsive: ['md'], render: (v: string, r) => <Link to={`/users/${r.user_id}`}>{v}</Link> },
    { title: '时间', dataIndex: 'updated_at', width: 120, responsive: ['md'], render: (d: string) => dayjs(d).format('MM-DD HH:mm') },
    {
      title: '隐藏',
      dataIndex: 'is_hidden',
      width: 70,
      render: (v: boolean, r) => <Switch size="small" checked={v} onChange={(c) => toggle(r, c)} />,
    },
  ]

  return (
    <div>
      <Title level={4} style={{ marginBottom: 4 }}>商家评价（大众点评短评）</Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        用户可以打 1–5 星并写短评，差评也允许。只有辱骂、广告、泄露隐私等违规内容才隐藏——隐藏后不计入星级，也不再显示。
      </Text>
      <Card>
        <Space style={{ marginBottom: 12 }} wrap>
          <Select
            allowClear
            placeholder="星级"
            style={{ width: 110 }}
            value={stars}
            onChange={(v) => { setStars(v); setPage(1) }}
            options={[5, 4, 3, 2, 1].map((s) => ({ value: s, label: `${s} 星` }))}
          />
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="商家名或评价内容"
            style={{ width: 240 }}
            className="admin-full-mobile"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
        </Space>
        <Table
          rowKey="id"
          size="small"
          loading={loading}
          columns={columns}
          dataSource={rows}
          scroll={{ x: 'max-content' }}
          pagination={{ current: page, pageSize: 30, total: count, onChange: setPage, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        />
      </Card>
    </div>
  )
}
