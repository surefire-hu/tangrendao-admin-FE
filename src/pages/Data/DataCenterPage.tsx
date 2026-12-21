// 数据中心 — 《增长与运营全链路数据清单》 dashboards (BE: /api/admin/data/*).
// Real users only by default (no bots / crawler guests / staff); the
// 「含机器人和测试号」 switch shows everyone.
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  Alert, Card, Col, Empty, Row, Segmented, Space, Spin, Statistic, Switch, Table, Tabs, Tag, Tooltip, Typography,
} from 'antd'
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis,
} from 'recharts'
import dayjs from 'dayjs'
import { apiClient } from '../../api/client'

const { Text } = Typography
const pct = (v?: number | null) => (v === null || v === undefined ? '—' : `${(v * 100).toFixed(1)}%`)
const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

// Readable names for the tracker's page keys (route names / path templates).
const PAGE_LABELS: Record<string, string> = {
  '/home': '首页 / AI 对话', 'listing-detail': '商家详情', listings: '商家列表', 'listings-search': '商家搜索',
  'jobs-list': '招聘列表', 'job-detail': '招聘详情', '/job/:type/:id': '招聘详情', 'jobs-search': '招聘搜索', 'job-create': '发布招聘',
  housing: '房源列表', 'classified-housing-detail': '房源详情', 'housing-search': '房源搜索', 'housing-create': '发布房源',
  market: '买卖列表', 'classified-market-detail': '买卖详情', 'market-search': '买卖搜索', 'market-create': '发布买卖',
  'local-services': '本地服务', 'classified-local-detail': '本地服务详情', 'local-services-search': '本地服务搜索',
  services: '服务导航', forum: '论坛', 'forum-detail': '帖子详情', 'forum-video-feed': '刷视频', 'forum-search': '论坛搜索',
  'forum-create': '发帖', 'news-article': '新闻', notifications: '消息通知', profile: '我的', 'user-profile': '用户主页',
  settings: '设置', login: '登录页', feedback: '反馈', miniapp: '小程序', 'specialist-match': '专家咨询',
  'xindong-home': '心动信号', 'candy-recharge': '糖果充值', missions: '任务', 'invite-friend': '邀请好友',
}
const pageLabel = (p: string) => PAGE_LABELS[p] || p
const ACTION_LABELS: Record<string, string> = {
  ai_copy: '复制 AI 回复', ai_regenerate: '重新生成', ai_stop: '停止生成', login_prompt: '弹出登录',
  login_method: '选择登录方式', login_success: '登录成功', '(无)': '（没有操作）',
}
const actionLabel = (a: string) => ACTION_LABELS[a] || a

function useData<T>(path: string, params: Record<string, unknown>) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const key = JSON.stringify(params)
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setData((await apiClient.get<T>(path, { params: JSON.parse(key) })).data) }
    catch { setError('加载失败') }
    finally { setLoading(false) }
  }, [path, key])
  useEffect(() => { void load() }, [load])
  return { data, loading, error }
}

function Block({ loading, error, empty, children }: { loading: boolean; error: string; empty?: boolean; children: ReactNode }) {
  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}><Spin /></div>
  if (error) return <Alert type="error" message={error} />
  if (empty) return <Empty description="还没有数据（用户同意收集使用数据后才开始记录）" />
  return <>{children}</>
}

// ── 概览 ─────────────────────────────────────────────────────────────────────
interface Overview {
  series: { date: string; dau: number; guests: number; new_users: number }[]
  totals: { real_users: number; dau: number; wau: number; mau: number; stickiness: number; sessions_30d: number; avg_session_sec: number }
  platforms: { platform: string; n: number }[]
  app_versions: { app_version: string; n: number }[]
}
function OverviewTab({ days, include }: { days: number; include: string }) {
  const { data, loading, error } = useData<Overview>('/admin/data/overview/', { days, include })
  return (
    <Block loading={loading} error={error}>
      {data && (
        <>
          <Row gutter={[12, 12]}>
            {[
              ['真人注册用户', data.totals.real_users],
              ['今日活跃 DAU', data.totals.dau],
              ['7日活跃 WAU', data.totals.wau],
              ['30日活跃 MAU', data.totals.mau],
            ].map(([t, v]) => <Col key={t as string} xs={12} md={6}><Card size="small"><Statistic title={t} value={v as number} /></Card></Col>)}
            <Col xs={12} md={6}><Card size="small"><Statistic title={<Tooltip title="DAU ÷ MAU，越高说明用户越常回来">粘性 DAU/MAU</Tooltip>} value={pct(data.totals.stickiness)} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="会话数（近30天）" value={data.totals.sessions_30d} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="平均会话时长" value={`${Math.round(data.totals.avg_session_sec / 60)} 分 ${data.totals.avg_session_sec % 60} 秒`} /></Card></Col>
          </Row>
          <Card size="small" title="每日活跃与新注册（真人）" style={{ marginTop: 16 }}>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data.series.map(s => ({ ...s, d: dayjs(s.date).format('MM-DD') }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="d" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <RTooltip />
                <Legend />
                <Line type="monotone" dataKey="dau" name="活跃用户" stroke="#d4380d" dot={false} />
                <Line type="monotone" dataKey="new_users" name="新注册" stroke="#52c41a" dot={false} />
                <Line type="monotone" dataKey="guests" name="游客" stroke="#bfbfbf" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <Col xs={24} md={12}>
              <Card size="small" title="平台（App 打开次数）">
                <Table size="small" pagination={false} rowKey="platform" dataSource={data.platforms}
                  columns={[{ title: '平台', dataIndex: 'platform', render: v => v || '未知' }, { title: '次数', dataIndex: 'n' }]} />
              </Card>
            </Col>
            <Col xs={24} md={12}>
              <Card size="small" title="App 版本（设备数）">
                <Table size="small" pagination={false} rowKey="app_version" dataSource={data.app_versions}
                  columns={[{ title: '版本', dataIndex: 'app_version', render: v => v || '未知' }, { title: '设备', dataIndex: 'n' }]} />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </Block>
  )
}

// ── 留存 ─────────────────────────────────────────────────────────────────────
interface Retention { offsets: number[]; cohorts: Record<string, number | string | null>[] }
function RetentionTab() {
  const [segment, setSegment] = useState<string>('all')
  const { data, loading, error } = useData<Retention>('/admin/data/retention/', { weeks: 12, segment })
  const cell = (v: number | null) => {
    if (v === null || v === undefined) return <Text type="secondary">—</Text>
    const a = Math.min(1, v * 2.5)
    return <div style={{ background: `rgba(212,56,13,${a})`, color: a > .5 ? '#fff' : undefined, padding: '2px 6px', borderRadius: 4, textAlign: 'center' }}>{pct(v)}</div>
  }
  return (
    <>
      <Space style={{ marginBottom: 12 }} wrap>
        <Segmented value={segment} onChange={v => setSegment(String(v))}
          options={[{ label: '全部新用户', value: 'all' }, { label: '用过 AI 的', value: 'ai' }, { label: '用过录音转写的', value: 'meeting' }, { label: '只刷内容的', value: 'feed_only' }]} />
        <Text type="secondary">按注册周分组：第 N 天还回来打开 App 的比例</Text>
      </Space>
      <Block loading={loading} error={error} empty={!data?.cohorts.length}>
        {data && (
          <Table size="small" pagination={false} rowKey="cohort" dataSource={data.cohorts} scroll={{ x: 'max-content' }}
            columns={[
              { title: '注册周', dataIndex: 'cohort', render: v => `${dayjs(v).format('MM-DD')} 起` },
              { title: '人数', dataIndex: 'size' },
              ...data.offsets.map(n => ({ title: `D${n}`, dataIndex: `d${n}`, render: (v: number | null) => cell(v) })),
            ]} />
        )}
      </Block>
    </>
  )
}

// ── 页面 / 退出 / 热力图 ─────────────────────────────────────────────────────
interface Pages {
  pages: { page: string; pv: number; uv: number; avg_dwell_sec: number | null; exits: number; exit_rate: number; avg_scroll_pct: number | null; read_to_end: number | null }[]
  top_exits: { page: string; count: number }[]
  exit_last_actions: { action: string; count: number }[]
  heatmap: number[][]
}
function PagesTab({ days, include }: { days: number; include: string }) {
  const { data, loading, error } = useData<Pages>('/admin/data/pages/', { days, include })
  const max = data ? Math.max(1, ...data.heatmap.flat()) : 1
  return (
    <Block loading={loading} error={error} empty={!data?.pages.length}>
      {data && (
        <>
          <Card size="small" title="各页面访问、停留与退出">
            <Table size="small" rowKey="page" dataSource={data.pages} scroll={{ x: 'max-content' }} pagination={{ pageSize: 20 }}
              columns={[
                { title: '页面', dataIndex: 'page', render: pageLabel },
                { title: 'PV', dataIndex: 'pv', sorter: (a, b) => a.pv - b.pv },
                { title: 'UV（设备）', dataIndex: 'uv', sorter: (a, b) => a.uv - b.uv },
                { title: '平均停留', dataIndex: 'avg_dwell_sec', render: v => (v == null ? '—' : `${v} 秒`), sorter: (a, b) => (a.avg_dwell_sec ?? 0) - (b.avg_dwell_sec ?? 0) },
                { title: '在此退出', dataIndex: 'exits', sorter: (a, b) => a.exits - b.exits },
                { title: '退出率', dataIndex: 'exit_rate', render: pct, sorter: (a, b) => a.exit_rate - b.exit_rate },
                { title: <Tooltip title="停留 ≥3 秒的访问里，平均往下滑到了页面的百分之几">平均阅读深度</Tooltip>, dataIndex: 'avg_scroll_pct', render: v => (v == null ? '—' : `${v}%`), sorter: (a, b) => (a.avg_scroll_pct ?? 0) - (b.avg_scroll_pct ?? 0) },
                { title: '读到底', dataIndex: 'read_to_end', render: pct, sorter: (a, b) => (a.read_to_end ?? 0) - (b.read_to_end ?? 0) },
              ]} />
          </Card>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <Col xs={24} md={12}>
              <Card size="small" title="退出前最后停留的页面">
                <Table size="small" pagination={false} rowKey="page" dataSource={data.top_exits}
                  columns={[{ title: '页面', dataIndex: 'page', render: pageLabel }, { title: '次数', dataIndex: 'count' }]} />
              </Card>
            </Col>
            <Col xs={24} md={12}>
              <Card size="small" title="退出前最后一个动作">
                <Table size="small" pagination={false} rowKey="action" dataSource={data.exit_last_actions}
                  columns={[{ title: '动作', dataIndex: 'action', render: actionLabel }, { title: '次数', dataIndex: 'count' }]} />
              </Card>
            </Col>
          </Row>
          <Card size="small" title="24 小时活跃热力图（意大利时间，页面访问次数）" style={{ marginTop: 16 }}>
            <div style={{ overflowX: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '40px repeat(24, minmax(18px, 1fr))', gap: 2, minWidth: 520 }}>
                <div />
                {Array.from({ length: 24 }, (_, h) => <div key={h} style={{ fontSize: 10, textAlign: 'center', color: '#999' }}>{h}</div>)}
                {data.heatmap.map((row, d) => [
                  <div key={`l${d}`} style={{ fontSize: 11, color: '#666' }}>{WEEKDAYS[d]}</div>,
                  ...row.map((n, h) => (
                    <Tooltip key={`${d}-${h}`} title={`${WEEKDAYS[d]} ${h}:00 — ${n}`}>
                      <div style={{ height: 18, borderRadius: 3, background: n ? `rgba(212,56,13,${0.12 + 0.88 * n / max})` : '#f5f5f5' }} />
                    </Tooltip>
                  )),
                ])}
              </div>
            </div>
          </Card>
        </>
      )}
    </Block>
  )
}

// ── 搜索词 ───────────────────────────────────────────────────────────────────
interface Search {
  total_searches: number; zero_result_rate: number
  top: { term: string; count: number; zero_count: number; avg_results: number | null; where: string }[]
  zero: Search['top']
}
function SearchTab({ days, include }: { days: number; include: string }) {
  const { data, loading, error } = useData<Search>('/admin/data/search/', { days, include })
  const cols = [
    { title: '搜索词', dataIndex: 'term' },
    { title: '次数', dataIndex: 'count' },
    { title: '零结果次数', dataIndex: 'zero_count', render: (v: number) => (v ? <Tag color="red">{v}</Tag> : 0) },
    { title: '平均结果数', dataIndex: 'avg_results', render: (v: number | null) => v ?? '—' },
    { title: '在哪搜', dataIndex: 'where', responsive: ['md' as const] },
  ]
  return (
    <Block loading={loading} error={error} empty={!data?.total_searches}>
      {data && (
        <>
          <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
            <Col xs={12} md={6}><Card size="small"><Statistic title="带关键词的搜索" value={data.total_searches} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="零结果比例" value={pct(data.zero_result_rate)} /></Card></Col>
          </Row>
          <Alert type="info" showIcon style={{ marginBottom: 12 }} message="零结果搜索词每周必看：直接变成下周的选题和招商清单。" />
          <Row gutter={[12, 12]}>
            <Col xs={24} lg={12}><Card size="small" title="零结果搜索词"><Table size="small" rowKey="term" dataSource={data.zero} columns={cols} scroll={{ x: 'max-content' }} /></Card></Col>
            <Col xs={24} lg={12}><Card size="small" title="热门搜索词"><Table size="small" rowKey="term" dataSource={data.top} columns={cols} scroll={{ x: 'max-content' }} /></Card></Col>
          </Row>
        </>
      )}
    </Block>
  )
}

// ── AI 对话 ──────────────────────────────────────────────────────────────────
interface AIData {
  messages: number; users: number; per_day: { date: string; count: number }[]
  latency_ms: { avg: number | null; p50: number | null; p90: number | null }
  input_types: Record<string, number>; ratings: { up: number; down: number }
  feedback: Record<string, number>; recent_questions: { at: string; text: string; type: string }[]
}
function AITab({ days, include }: { days: number; include: string }) {
  const { data, loading, error } = useData<AIData>('/admin/data/ai/', { days, include })
  const sec = (ms: number | null) => (ms == null ? '—' : `${(ms / 1000).toFixed(1)} 秒`)
  const INPUT: Record<string, string> = { text: '文字', image: '图片', file: '文件', voice: '语音' }
  return (
    <Block loading={loading} error={error} empty={!data?.messages}>
      {data && (
        <>
          <Row gutter={[12, 12]}>
            <Col xs={12} md={6}><Card size="small"><Statistic title="提问次数" value={data.messages} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="提问人数" value={data.users} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="平均回复耗时" value={sec(data.latency_ms.avg)} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="90% 的回复在" value={sec(data.latency_ms.p90)} suffix="内" /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="👍 有帮助" value={data.ratings.up} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="👎 没帮助" value={data.ratings.down} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="复制回复" value={data.feedback.ai_copy ?? 0} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="输入方式" value={Object.entries(data.input_types).map(([k, v]) => `${INPUT[k] || k} ${v}`).join(' · ') || '—'} valueStyle={{ fontSize: 15 }} /></Card></Col>
          </Row>
          <Card size="small" title="每日提问" style={{ marginTop: 16 }}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.per_day.map(d => ({ ...d, d: dayjs(d.date).format('MM-DD') }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="d" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <RTooltip />
                <Bar dataKey="count" name="提问" fill="#d4380d" maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
          <Card size="small" title="最近的问题（已自动遮盖电话、邮箱、税号、IBAN）" style={{ marginTop: 16 }}>
            <Table size="small" rowKey={(r, i) => `${r.at}-${i}`} dataSource={data.recent_questions} scroll={{ x: 'max-content' }}
              columns={[
                { title: '时间', dataIndex: 'at', render: v => dayjs(v).format('MM-DD HH:mm') },
                { title: '问题', dataIndex: 'text', render: v => <div style={{ maxWidth: 'max(260px, 55vw)', whiteSpace: 'normal' }}>{v}</div> },
                { title: '类型', dataIndex: 'type', responsive: ['md'] },
              ]} />
          </Card>
        </>
      )}
    </Block>
  )
}

// ── 用户画像 / 生命周期 / 来源 ───────────────────────────────────────────────
interface Users {
  total: number; lifecycle: { segment: string; count: number }[]
  gender: { gender: string | null; n: number }[]; country: { country: string; n: number }[]
  identity: { identity_tag: string; n: number }[]; age: { band: string; n: number }[]
  push_enabled_rate: number; referred_by_invite: number; first_open_sources: { source: string; devices: number }[]
}
function UsersTab() {
  const { data, loading, error } = useData<Users>('/admin/data/users/', {})
  const GENDER: Record<string, string> = { male: '男', female: '女' }
  const IDENTITY: Record<string, string> = { factory_owner: '工厂主', wholesaler: '批发商', restaurant: '餐饮店主', trader: '贸易商', shop_owner: '店主', employee: '打工人', student: '留学生', other: '其他' }
  const HINT: Record<string, string> = {
    新客: '注册不到 7 天', 活跃: '7 天内来过', 回流: '离开 30 天以上后又回来了', 沉默预警: '8–30 天没来', 流失: '30 天以上没来',
  }
  return (
    <Block loading={loading} error={error}>
      {data && (
        <>
          <Row gutter={[12, 12]}>
            {data.lifecycle.map(s => (
              <Col key={s.segment} xs={12} md={4}>
                <Card size="small"><Statistic title={<Tooltip title={HINT[s.segment]}>{s.segment}</Tooltip>} value={s.count} /></Card>
              </Col>
            ))}
            <Col xs={12} md={4}><Card size="small"><Statistic title="开启推送" value={pct(data.push_enabled_rate)} /></Card></Col>
          </Row>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <Col xs={24} md={8}>
              <Card size="small" title="性别">
                <Table size="small" pagination={false} rowKey={r => String(r.gender)} dataSource={data.gender}
                  columns={[{ title: '性别', dataIndex: 'gender', render: v => GENDER[v] || '未填' }, { title: '人数', dataIndex: 'n' }]} />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card size="small" title="身份（用户在资料里自己选）">
                <Table size="small" pagination={false} rowKey="identity_tag" dataSource={data.identity}
                  columns={[{ title: '身份', dataIndex: 'identity_tag', render: v => IDENTITY[v] || '未填' }, { title: '人数', dataIndex: 'n' }]} />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card size="small" title="年龄段（按生日）">
                <Table size="small" pagination={false} rowKey="band" dataSource={data.age}
                  columns={[{ title: '年龄', dataIndex: 'band' }, { title: '人数', dataIndex: 'n' }]} />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card size="small" title="国家">
                <Table size="small" pagination={false} rowKey="country" dataSource={data.country}
                  columns={[{ title: '国家', dataIndex: 'country' }, { title: '人数', dataIndex: 'n' }]} />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card size="small" title={`获客来源（好友邀请注册 ${data.referred_by_invite} 人）`}>
                <Table size="small" pagination={false} rowKey="source" dataSource={data.first_open_sources}
                  locale={{ emptyText: '链接带 ?utm_source= 或 ?from= 才能区分渠道' }}
                  columns={[{ title: '来源', dataIndex: 'source' }, { title: '新设备', dataIndex: 'devices' }]} />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </Block>
  )
}

// ── 登录漏斗 ─────────────────────────────────────────────────────────────────
interface Funnel {
  steps: { step: string; devices: number }[]; prompt_reasons: { reason: string; count: number }[]
  methods: { method: string; count: number }[]; new_registrations: number
  aha: { new_devices: number; any_rate?: number; actions: { action: string; devices: number; rate: number; median_minutes: number | null }[] }
}
function FunnelTab({ days }: { days: number }) {
  const { data, loading, error } = useData<Funnel>('/admin/data/funnel/', { days })
  const first = data?.steps[0]?.devices || 0
  return (
    <Block loading={loading} error={error} empty={!first}>
      {data && (
        <>
          <Card size="small" title={`注册登录漏斗（按设备）· 新注册 ${data.new_registrations}`}>
            {data.steps.map(s => (
              <div key={s.step} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{s.step}</span><span>{s.devices}（{pct(first ? s.devices / first : 0)}）</span></div>
                <div style={{ height: 10, background: '#f5f5f5', borderRadius: 5 }}>
                  <div style={{ width: `${first ? (s.devices / first) * 100 : 0}%`, height: 10, background: '#d4380d', borderRadius: 5 }} />
                </div>
              </div>
            ))}
          </Card>
          <Card size="small" style={{ marginTop: 16 }}
            title={`新手「啊哈时刻」· 新设备 ${data.aha.new_devices}，${pct(data.aha.any_rate ?? 0)} 完成了至少一个`}>
            <Table size="small" pagination={false} rowKey="action" dataSource={data.aha.actions}
              columns={[
                { title: '第一次有效动作', dataIndex: 'action' },
                { title: '设备', dataIndex: 'devices' },
                { title: '比例', dataIndex: 'rate', render: pct },
                { title: '首次打开后多久（中位数）', dataIndex: 'median_minutes', render: v => (v == null ? '—' : v < 60 ? `${v} 分钟` : `${(v / 60).toFixed(1)} 小时`) },
              ]} />
          </Card>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <Col xs={24} md={12}>
              <Card size="small" title="在哪个页面被要求登录">
                <Table size="small" pagination={false} rowKey="reason" dataSource={data.prompt_reasons}
                  columns={[{ title: '页面', dataIndex: 'reason' }, { title: '次数', dataIndex: 'count' }]} />
              </Card>
            </Col>
            <Col xs={24} md={12}>
              <Card size="small" title="登录方式">
                <Table size="small" pagination={false} rowKey="method" dataSource={data.methods}
                  columns={[{ title: '方式', dataIndex: 'method' }, { title: '次数', dataIndex: 'count' }]} />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </Block>
  )
}

// ── 视频 ─────────────────────────────────────────────────────────────────────
interface VideoRow { post_id: string; title: string; views: number; completion: number; stay_3s: number; avg_watch_sec: number }
interface VideoData {
  views: number; avg_watch_sec?: number; swipe_1s?: number; stay_3s?: number; reach?: Record<string, number>
  replay_rate?: number; pause_rate?: number; speed_2x_rate?: number; muted_rate?: number; first_frame_ms_p50?: number | null
  best?: VideoRow[]; worst?: VideoRow[]
}
function VideoTab({ days, include }: { days: number; include: string }) {
  const { data, loading, error } = useData<VideoData>('/admin/data/video/', { days: Math.min(days, 90), include })
  const cols = [
    { title: '视频', dataIndex: 'title', render: (v: string, r: VideoRow) => <a href={`/forum/posts/${r.post_id}`}>{v || r.post_id.slice(0, 8)}</a> },
    { title: '观看', dataIndex: 'views' },
    { title: '3秒留存', dataIndex: 'stay_3s', render: pct },
    { title: '完播率', dataIndex: 'completion', render: pct },
    { title: '平均观看', dataIndex: 'avg_watch_sec', render: (v: number) => `${v} 秒` },
  ]
  return (
    <Block loading={loading} error={error} empty={!data?.views}>
      {data && data.views > 0 && (
        <>
          <Row gutter={[12, 12]}>
            <Col xs={12} md={6}><Card size="small"><Statistic title="观看次数" value={data.views} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="平均观看时长" value={`${data.avg_watch_sec} 秒`} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title={<Tooltip title="看不到 1 秒就划走">1秒划走率</Tooltip>} value={pct(data.swipe_1s)} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="3秒留存率" value={pct(data.stay_3s)} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="完播率" value={pct(data.reach?.['100'])} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="重播率" value={pct(data.replay_rate)} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="静音观看" value={pct(data.muted_rate)} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="起播耗时（中位数）" value={data.first_frame_ms_p50 == null ? '—' : `${data.first_frame_ms_p50} ms`} /></Card></Col>
          </Row>
          <Card size="small" title="播放进度分布（看到这个位置的比例）" style={{ marginTop: 16 }}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={['5', '15', '50', '100'].map(k => ({ k: `${k}%`, v: Math.round((data.reach?.[k] ?? 0) * 1000) / 10 }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="k" fontSize={11} />
                <YAxis fontSize={11} unit="%" />
                <RTooltip />
                <Bar dataKey="v" name="比例 %" fill="#d4380d" maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
            <Text type="secondary">暂停过 {pct(data.pause_rate)} · 2 倍速 {pct(data.speed_2x_rate)}</Text>
          </Card>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <Col xs={24} lg={12}><Card size="small" title="完播最好的视频（≥5 次观看）"><Table size="small" rowKey="post_id" dataSource={data.best} columns={cols} scroll={{ x: 'max-content' }} pagination={false} /></Card></Col>
            <Col xs={24} lg={12}><Card size="small" title="最容易被划走的视频"><Table size="small" rowKey="post_id" dataSource={data.worst} columns={cols} scroll={{ x: 'max-content' }} pagination={false} /></Card></Col>
          </Row>
        </>
      )}
    </Block>
  )
}

// ── 推送 ─────────────────────────────────────────────────────────────────────
interface PushData {
  sent: number; opened: number; open_rate: number | null
  by_type: { type: string; sent: number; opened: number; open_rate: number | null }[]
  devices_checked: number; permission_granted: number; turned_off_after_granted: number
}
const PUSH_TYPE: Record<string, string> = {
  forum_reply: '回复', forum_like: '点赞', forum_new_post: '关注的人发帖', news: '新闻', system: '系统通知',
  broadcast: '广播', direct_message: '私信', support: '客服', specialist: '专家', invite: '邀请奖励', welcome: '欢迎',
}
function PushTab({ days, include }: { days: number; include: string }) {
  const { data, loading, error } = useData<PushData>('/admin/data/push/', { days, include })
  return (
    <Block loading={loading} error={error} empty={!data?.sent}>
      {data && (
        <>
          <Row gutter={[12, 12]}>
            <Col xs={12} md={6}><Card size="small"><Statistic title="发送" value={data.sent} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="点击打开" value={data.opened} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title="打开率" value={pct(data.open_rate)} /></Card></Col>
            <Col xs={12} md={6}><Card size="small"><Statistic title={<Tooltip title="原来开着通知、后来关掉的设备">关闭通知的设备</Tooltip>} value={data.turned_off_after_granted} suffix={`/ ${data.devices_checked}`} /></Card></Col>
          </Row>
          <Card size="small" title="按推送类型" style={{ marginTop: 16 }}>
            <Table size="small" pagination={false} rowKey="type" dataSource={data.by_type}
              columns={[
                { title: '类型', dataIndex: 'type', render: v => PUSH_TYPE[v] || v },
                { title: '发送', dataIndex: 'sent' },
                { title: '打开', dataIndex: 'opened' },
                { title: '打开率', dataIndex: 'open_rate', render: pct },
              ]} />
          </Card>
        </>
      )}
    </Block>
  )
}

export function DataCenterPage() {
  const [days, setDays] = useState(30)
  const [all, setAll] = useState(false)
  const include = all ? 'all' : ''
  return (
    <div>
      <div className="admin-page-toolbar">
        <Typography.Title level={3} style={{ margin: 0 }}>数据中心</Typography.Title>
        <Space wrap>
          <Segmented value={days} onChange={v => setDays(Number(v))} options={[{ label: '7天', value: 7 }, { label: '30天', value: 30 }, { label: '90天', value: 90 }]} />
          <Space size={6}><Switch size="small" checked={all} onChange={setAll} /><Text type="secondary">含机器人和测试号</Text></Space>
        </Space>
      </div>
      <Tabs
        destroyInactiveTabPane
        items={[
          { key: 'overview', label: '概览', children: <OverviewTab days={days} include={include} /> },
          { key: 'retention', label: '留存', children: <RetentionTab /> },
          { key: 'pages', label: '页面与退出', children: <PagesTab days={Math.min(days, 90)} include={include} /> },
          { key: 'video', label: '视频', children: <VideoTab days={days} include={include} /> },
          { key: 'search', label: '搜索词', children: <SearchTab days={days} include={include} /> },
          { key: 'ai', label: 'AI 对话', children: <AITab days={days} include={include} /> },
          { key: 'users', label: '用户画像', children: <UsersTab /> },
          { key: 'push', label: '推送', children: <PushTab days={days} include={include} /> },
          { key: 'funnel', label: '登录漏斗 / 新手', children: <FunnelTab days={days} /> },
        ]}
      />
    </div>
  )
}
