import { useEffect, useState, useCallback } from 'react'
import { Table, Tag, Typography, Card, Input, Space, Tabs, Tooltip, Segmented, Select, Alert, theme } from 'antd'
import { SearchOutlined, QuestionCircleOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { Link } from 'react-router-dom'
import { adminApi } from '../../api/admin'
import type {
  LeaderboardContentType, LeaderboardItem, LeaderboardResponse, LeaderboardSignal, LeaderboardSort,
} from '../../types'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

const { Text, Title } = Typography

const TABS: { key: LeaderboardContentType; label: string }[] = [
  { key: 'forum', label: '论坛' },
  { key: 'listing', label: '商家列表' },
  { key: 'job_post', label: '招聘' },
  { key: 'job_seek', label: '求职' },
  { key: 'housing', label: '房屋租售' },
  { key: 'market', label: '买卖市场' },
  { key: 'local_service', label: '本地服务' },
  { key: 'news', label: '新闻' },
]

const PERIODS = [
  { label: '24小时', value: 1 },
  { label: '7天', value: 7 },
  { label: '30天', value: 30 },
  { label: '全部', value: 0 },
]

const SIGNAL_LABELS: Record<LeaderboardSignal, string> = {
  viewers: '浏览人数',
  likes: '点赞',
  saves: '收藏',
  comments: '评论人数',
  shares: '转发',
  recommends: '推荐',
  contacts: '联系',
}

const SIGNAL_HELP: Record<LeaderboardSignal, string> = {
  viewers: '打开详情的真实人数（同一人打开多次只算 1）',
  likes: '点赞的人数',
  saves: '收藏的人数',
  comments: '发表评论的人数（一人多条只算 1）',
  shares: '转发的人数（登录用户，从这次更新开始统计）',
  recommends: '花糖果推荐这家店的人数',
  contacts: '点了电话 / 联系方式的人数 — 真正的潜在客户',
}

const SOURCE_COLORS: Record<string, string> = { 官方: 'blue', 机器人: 'default', 用户: 'green' }

function contentLink(type: LeaderboardContentType, id: string): string {
  if (type === 'forum') return `/forum/posts/${id}`
  if (type === 'news') return `/news/${id}/edit`
  return `/publications/${type}/${id}`
}

const pct = (v: number | null) => (v === null ? '—' : `${(v * 100).toFixed(1)}%`)

export function LeaderboardPage() {
  const { token } = theme.useToken()
  const [activeTab, setActiveTab] = useState<LeaderboardContentType>('forum')
  const [days, setDays] = useState(7)
  const [sort, setSort] = useState<LeaderboardSort>('score')
  const [data, setData] = useState<LeaderboardResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 20

  const fetchItems = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminApi.getLeaderboard({
        content_type: activeTab,
        days,
        sort,
        search: search || undefined,
        page,
        page_size: PAGE_SIZE,
      })
      setData(res.data)
    } finally {
      setLoading(false)
    }
  }, [activeTab, days, sort, page, search])

  useEffect(() => { fetchItems() }, [fetchItems])

  const signals: LeaderboardSignal[] = data?.signals ?? ['viewers']
  const hasContacts = signals.includes('contacts')
  // 联系 only exists where people can call (not forum / news).
  useEffect(() => { if (sort === 'contacts' && data && !hasContacts) setSort('score') }, [sort, data, hasContacts])

  const formula = signals.map((s) => `${SIGNAL_LABELS[s]}×${data?.weights[s] ?? 1}`).join(' + ')
  const minViewers = data?.min_viewers_for_rate ?? 10

  const columns: ColumnsType<LeaderboardItem> = [
    {
      title: '排名',
      dataIndex: 'rank',
      width: 64,
      render: (r: number) => <Text strong={r <= 3} style={r <= 3 ? { color: token.colorPrimary } : undefined}>#{r}</Text>,
    },
    {
      title: '标题',
      key: 'title',
      render: (_, item) => (
        <Space size={6} wrap>
          <Link to={contentLink(activeTab, item.id)}>
            <Text strong style={{ maxWidth: 320, color: 'inherit' }} ellipsis={{ tooltip: item.title }}>{item.title}</Text>
          </Link>
          <Tag color={SOURCE_COLORS[item.source]}>{item.source}</Tag>
          {item.promoted && (
            <Tooltip title="正在付费推广 — 推广不加分，这里只算真实的人">
              <Tag color="gold">推广中</Tag>
            </Tooltip>
          )}
        </Space>
      ),
    },
    {
      title: <Tooltip title={`热度分 = ${formula}`}>热度分 <QuestionCircleOutlined /></Tooltip>,
      dataIndex: 'score',
      width: 90,
      align: 'right',
      render: (v: number) => <Text strong style={{ fontSize: 15 }}>{v.toLocaleString()}</Text>,
    },
    ...signals.map((s) => ({
      title: <Tooltip title={SIGNAL_HELP[s]}>{SIGNAL_LABELS[s]}</Tooltip>,
      dataIndex: s,
      key: s,
      width: s === 'viewers' ? 90 : 72,
      align: 'right' as const,
      responsive: s === 'viewers' || s === 'contacts' ? undefined : (['md'] as 'md'[]),
      render: (v?: number) => (v ? v.toLocaleString() : <Text type="secondary">0</Text>),
    })),
    {
      title: (
        <Tooltip title="看过的人里，有多少人点赞 / 收藏 / 评论 / 转发 / 联系 — 内容好不好最直接的指标">
          互动率
        </Tooltip>
      ),
      dataIndex: 'engagement_rate',
      width: 80,
      align: 'right',
      render: (v: number | null, item) => (
        <Tooltip title={`${item.interacted} / ${item.viewers} 人${item.viewers < minViewers ? '（人数太少，仅供参考）' : ''}`}>
          <Text type={item.viewers < minViewers ? 'secondary' : undefined}>{pct(v)}</Text>
        </Tooltip>
      ),
    },
    {
      title: '发布时间',
      dataIndex: 'created_at',
      width: 100,
      responsive: ['md'],
      render: (d: string) => (
        <Tooltip title={dayjs(d).format('YYYY-MM-DD HH:mm')}>
          <Text type="secondary" style={{ fontSize: 12 }}>{dayjs(d).fromNow()}</Text>
        </Tooltip>
      ),
    },
  ]

  const totals = data?.totals ?? {}
  const periodLabel = PERIODS.find((p) => p.value === days)?.label

  return (
    <div>
      <Title level={4} style={{ marginBottom: 12 }}>内容排行榜</Title>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="只算真实的人"
        description={
          <span>
            只统计所选时间内<b>真实用户</b>（含游客）的行为：每人每种行为只算 1 次；不算作者本人、机器人、爬虫和员工；
            不算付费推广和系统加的浏览量；只显示在线的内容。
            <br />
            热度分 = {formula}
          </span>
        }
      />

      <Tabs
        activeKey={activeTab}
        onChange={(k) => { setActiveTab(k as LeaderboardContentType); setPage(1) }}
        items={TABS.map((t) => ({ key: t.key, label: t.label }))}
      />

      <Card>
        <Space style={{ marginBottom: 12 }} wrap>
          <Segmented
            options={PERIODS}
            value={days}
            onChange={(v) => { setDays(v as number); setPage(1) }}
          />
          <Select<LeaderboardSort>
            value={sort}
            style={{ width: 190 }}
            onChange={(v) => { setSort(v); setPage(1) }}
            options={[
              { value: 'score', label: '按热度分' },
              { value: 'viewers', label: '按浏览人数' },
              { value: 'engagement', label: `按互动率（≥${minViewers}人看过）` },
              ...(hasContacts ? [{ value: 'contacts' as const, label: '按联系人数' }] : []),
            ]}
          />
          <Input
            placeholder="搜索标题..."
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            style={{ width: 220 }}
            className="admin-full-mobile"
            allowClear
          />
        </Space>

        {data && (
          <div style={{ marginBottom: 12, color: token.colorTextSecondary, fontSize: 13 }}>
            {periodLabel}内 {data.count} 条内容有真实互动（在线共 {data.live_items} 条）
            {signals.map((s) => ` · ${SIGNAL_LABELS[s]} ${(totals[s] ?? 0).toLocaleString()}`).join('')}
          </div>
        )}

        <Table
          columns={columns}
          dataSource={data?.results ?? []}
          rowKey="id"
          loading={loading}
          size="small"
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: '这个时间段还没有真实用户的互动' }}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total: data?.count ?? 0,
            onChange: setPage,
            showSizeChanger: false,
            showTotal: (t) => `共 ${t} 条`,
          }}
        />
      </Card>
    </div>
  )
}
