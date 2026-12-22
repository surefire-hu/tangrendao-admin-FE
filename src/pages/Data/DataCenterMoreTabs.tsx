// 数据中心 — the rest of the 《增长与运营全链路数据清单》 (BE: admin_api/data_views_more.py):
// 录音转写, 设备与性能, 地域, 内容, 客服, 商业转化, 回访与流失预警, 需求矿山, A/B 测试.
import { useState, type ReactNode } from 'react'
import {
  Alert, Button, Card, Col, Collapse, Empty, Form, Input, InputNumber, List, Modal, Row, Space, Statistic, Switch, Table, Tag,
  Tooltip, Typography, message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts'
import dayjs from 'dayjs'
import { apiClient } from '../../api/client'
import { Block, pct, useData } from './dataShared'

const { Text, Paragraph } = Typography

type Row_ = Record<string, unknown>
function Stat({ title, value, hint, suffix }: { title: string; value: ReactNode; hint?: string; suffix?: string }) {
  return (
    <Col xs={12} md={6}>
      <Card size="small">
        <Statistic title={hint ? <Tooltip title={hint}>{title} <Text type="secondary">ⓘ</Text></Tooltip> : title}
          value={value as string | number} suffix={suffix} valueStyle={typeof value === 'string' && value.length > 10 ? { fontSize: 15 } : undefined} />
      </Card>
    </Col>
  )
}
function MiniTable<T extends object>({ title, rows, cols, rowKey, md = 12, empty }: {
  title: ReactNode; rows: T[]; cols: ColumnsType<T>; rowKey: string | ((r: T) => string); md?: number; empty?: string
}) {
  return (
    <Col xs={24} md={md}>
      <Card size="small" title={title}>
        <Table<T> size="small" pagination={rows.length > 10 ? { pageSize: 10, size: 'small' } : false} rowKey={rowKey}
          dataSource={rows} columns={cols} scroll={{ x: 'max-content' }} locale={empty ? { emptyText: empty } : undefined} />
      </Card>
    </Col>
  )
}
const sec = (ms?: number | null) => (ms == null ? '—' : `${(ms / 1000).toFixed(1)} 秒`)
const nameDevices: ColumnsType<{ name: string; devices: number }> = [
  { title: '名称', dataIndex: 'name' }, { title: '设备数', dataIndex: 'devices' },
]

// ── 录音转写 ─────────────────────────────────────────────────────────────────
interface Meetings {
  recordings: number; users: number; total_minutes: number; avg_minutes: number; long_share: number | null
  status: Record<string, number>; success_rate: number | null; free_minutes: number; paid_minutes: number; locked_minutes: number
  errors: { error: string; count: number }[]; chunk_errors: { error: string; count: number }[]
  quota: { band: string; users: number }[]; quota_users: number
  funnel: { step: string; devices: number }[]
  spend: Record<string, { count: number; candy: number; users: number }>
  credits: { kind: string; n: number; users: number; candy: number }[]; member_users: number; member_renewed: number
  templates: Record<string, number>; per_day: { date: string; count: number }[]
}
const TEMPLATE: Record<string, string> = { general: '通用', accountant: '会计师/律师', client: '客户报价', factory: '工厂巡检' }
export function MeetingsTab({ days, include }: { days: number; include: string }) {
  const { data, loading, error } = useData<Meetings>('/admin/data/meetings/', { days, include })
  return (
    <Block loading={loading} error={error} empty={!data?.recordings && !data?.funnel?.[0]?.devices}>
      {data && (
        <>
          <Row gutter={[12, 12]}>
            <Stat title="录音场数" value={data.recordings} />
            <Stat title="使用人数" value={data.users} />
            <Stat title="总时长" value={`${data.total_minutes} 分钟`} />
            <Stat title="平均每场" value={`${data.avg_minutes} 分钟`} />
            <Stat title="超过 1 小时的场次" value={pct(data.long_share)} />
            <Stat title="成功出纪要" value={pct(data.success_rate)} hint="状态为「完成」的录音占比" />
            <Stat title="免费额度转写" value={`${data.free_minutes} 分钟`} />
            <Stat title="付费转写" value={`${data.paid_minutes} 分钟`} hint="用时长包 / 会员 / 糖果解锁的分钟" />
            <Stat title="等待解锁" value={`${data.locked_minutes} 分钟`} hint="超出免费额度、还没付费的录音" />
            <Stat title="会员人数（累计）" value={data.member_users} />
            <Stat title="会员续费人数" value={data.member_renewed} hint="买过 2 次及以上会员的人" />
          </Row>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <MiniTable title="额度与付费漏斗（按设备）" rowKey="step" rows={data.funnel}
              cols={[{ title: '步骤', dataIndex: 'step' }, { title: '设备/人', dataIndex: 'devices' },
                { title: '占第一步', render: (_, r) => pct(data.funnel[0]?.devices ? r.devices / data.funnel[0].devices : null) }]} />
            <MiniTable title={`本月免费额度用了多少（${data.quota_users} 人）`} rowKey="band" rows={data.quota}
              cols={[{ title: '已用', dataIndex: 'band' }, { title: '人数', dataIndex: 'users' }]} />
            <MiniTable title="付费（糖果）" rowKey="k" md={12}
              rows={Object.entries(data.spend).map(([k, v]) => ({ k, ...v }))}
              cols={[{ title: '类型', dataIndex: 'k', render: v => (v === 'meeting_unlock' ? '单次解锁' : '时长包 / 会员') },
                { title: '次数', dataIndex: 'count' }, { title: '人数', dataIndex: 'users' }, { title: '糖果', dataIndex: 'candy' }]} />
            <MiniTable title="买了什么" rowKey="kind" rows={data.credits}
              cols={[{ title: '类型', dataIndex: 'kind', render: v => (v === 'member' ? '会员' : '时长包') },
                { title: '份数', dataIndex: 'n' }, { title: '人数', dataIndex: 'users' }, { title: '糖果', dataIndex: 'candy' }]} />
            <MiniTable title="纪要模板" rowKey="k" rows={Object.entries(data.templates).map(([k, n]) => ({ k, n }))}
              cols={[{ title: '模板', dataIndex: 'k', render: v => TEMPLATE[v] || v }, { title: '场数', dataIndex: 'n' }]} />
            <MiniTable title="状态" rowKey="k" rows={Object.entries(data.status).map(([k, n]) => ({ k, n }))}
              cols={[{ title: '状态', dataIndex: 'k' }, { title: '场数', dataIndex: 'n' }]} />
            <MiniTable title="失败原因（整场）" rowKey="error" rows={data.errors} empty="没有失败"
              cols={[{ title: '原因', dataIndex: 'error' }, { title: '次数', dataIndex: 'count' }]} />
            <MiniTable title="失败原因（5 分钟分片）" rowKey="error" rows={data.chunk_errors} empty="没有失败"
              cols={[{ title: '原因', dataIndex: 'error' }, { title: '次数', dataIndex: 'count' }]} />
          </Row>
          <Card size="small" title="每天录音场数" style={{ marginTop: 16 }}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.per_day.map(d => ({ ...d, date: dayjs(d.date).format('MM-DD') }))}>
                <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis allowDecimals={false} /><RTooltip />
                <Bar dataKey="count" name="场数" fill="#1677ff" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </>
      )}
    </Block>
  )
}

// ── 设备与性能 ───────────────────────────────────────────────────────────────
interface Devices {
  devices: number; models: { name: string; devices: number }[]; os: { name: string; devices: number }[]
  network: { name: string; devices: number }[]; language: { name: string; devices: number }[]
  permissions: Record<string, Record<string, number>>
  cold_start_ms: { p50: number | null; p90: number | null; n: number }; first_render_ms: { p50: number | null; p90: number | null; n: number }
  api: { calls: number; errors: number; error_rate: number | null; slow: number; by_status: Record<string, number>; endpoints: { endpoint: string; errors: number }[] }
  errors_by_type: Record<string, number>; crash_free_sessions: number | null
  errors_by_version: { app_version: string; platform: string; n: number }[]
  top_errors: { message: string; n: number; users: number; last: string }[]
}
const PERM: Record<string, string> = { granted: '已允许', denied: '已拒绝', prompt: '还没问', 'prompt-with-rationale': '还没问', unknown: '未知', 未知: '未知' }
export function DevicesTab({ days, include }: { days: number; include: string }) {
  const { data, loading, error } = useData<Devices>('/admin/data/devices/', { days: Math.min(days, 90), include })
  return (
    <Block loading={loading} error={error} empty={!data?.devices}>
      {data && (
        <>
          <Alert type="info" showIcon style={{ marginBottom: 12 }}
            message="机型、网络、权限和启动耗时从 App 新版本（1.8.5 起）开始记录，旧版本显示为「未知」。" />
          <Row gutter={[12, 12]}>
            <Stat title="设备数" value={data.devices} />
            <Stat title="冷启动耗时（中位数）" value={sec(data.cold_start_ms.p50)} hint={`90% 的启动在 ${sec(data.cold_start_ms.p90)} 内`} />
            <Stat title="首屏渲染（中位数）" value={sec(data.first_render_ms.p50)} hint={`90% 在 ${sec(data.first_render_ms.p90)} 内`} />
            <Stat title="无崩溃会话" value={pct(data.crash_free_sessions)} hint="没有出现未捕获 JS 错误的会话比例" />
            <Stat title="接口请求" value={data.api.calls} />
            <Stat title="接口报错率" value={pct(data.api.error_rate)} hint="4xx/5xx/断网（不算 401 刷新登录）" />
            <Stat title="慢请求（>3 秒）" value={data.api.slow} />
            <Stat title="JS 错误" value={data.errors_by_type.js_error ?? 0} />
          </Row>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <MiniTable title="机型" rowKey="name" rows={data.models} cols={nameDevices} md={8} />
            <MiniTable title="系统版本" rowKey="name" rows={data.os} cols={nameDevices} md={8} />
            <MiniTable title="网络" rowKey="name" rows={data.network} cols={nameDevices} md={8} />
            <MiniTable title="权限" rowKey="perm" md={12}
              rows={Object.entries(data.permissions).map(([perm, c]) => ({ perm, ...c }))}
              cols={[{ title: '权限', dataIndex: 'perm' },
                ...['granted', 'denied', 'prompt', '未知'].map(k => ({ title: PERM[k], render: (_: unknown, r: Row_) => String(r[k] ?? 0) }))]} />
            <MiniTable title="界面语言" rowKey="name" rows={data.language} cols={nameDevices} md={12} />
            <MiniTable title="报错最多的接口" rowKey="endpoint" rows={data.api.endpoints}
              cols={[{ title: '接口', dataIndex: 'endpoint' }, { title: '报错次数', dataIndex: 'errors' }]} />
            <MiniTable title="按状态码" rowKey="k" rows={Object.entries(data.api.by_status).map(([k, n]) => ({ k, n }))}
              cols={[{ title: '状态码', dataIndex: 'k' }, { title: '次数', dataIndex: 'n' }]} />
            <MiniTable title="崩溃按版本" rowKey={r => `${r.app_version}-${r.platform}`} rows={data.errors_by_version}
              cols={[{ title: '版本', dataIndex: 'app_version' }, { title: '平台', dataIndex: 'platform' }, { title: '错误数', dataIndex: 'n' }]} />
            <MiniTable title="最常见的错误" rowKey="message" rows={data.top_errors} md={24}
              cols={[{ title: '错误', dataIndex: 'message' }, { title: '次数', dataIndex: 'n' }, { title: '人数', dataIndex: 'users' },
                { title: '最近', dataIndex: 'last', render: v => dayjs(v).format('MM-DD HH:mm') }]} />
          </Row>
        </>
      )}
    </Block>
  )
}

// ── 地域 ─────────────────────────────────────────────────────────────────────
interface Geo { geo_devices: number; regions: { name: string; devices: number }[]; cities: { name: string; devices: number }[]; moved: { name: string; devices: number }[] }
export function GeoTab({ days }: { days: number }) {
  const { data, loading, error } = useData<Geo>('/admin/data/geo/', { days })
  return (
    <Block loading={loading} error={error} empty={!data?.geo_devices}>
      {data && (
        <>
          <Alert type="info" showIcon style={{ marginBottom: 12 }}
            message={`按每次打开 App 时的 IP 判断大区和城市（IP 本身不保存）。共 ${data.geo_devices} 台设备。`} />
          <Row gutter={[12, 12]}>
            <MiniTable title="大区 / 省" rowKey="name" rows={data.regions} cols={nameDevices} md={8} />
            <MiniTable title="城市" rowKey="name" rows={data.cities} cols={nameDevices} md={8} />
            <MiniTable title="首次打开 → 最近所在城市（换了城市的）" rowKey="name" rows={data.moved} cols={nameDevices} md={8} empty="没有" />
          </Row>
        </>
      )}
    </Block>
  )
}

// ── 内容 ─────────────────────────────────────────────────────────────────────
interface ContentGroup { name: string; posts: number; impressions: number; opens: number; ctr: number | null; engagement: number | null; save_rate: number | null; completion: number | null }
interface ContentPost { post_id: string; title: string; category: string; type: string; source: string; impressions: number; opens: number; ctr: number | null; likes: number; saves: number; comments: number; completion: number | null }
interface Content {
  impressions: number; opens: number; ctr: number | null
  by_category: ContentGroup[]; by_type: ContentGroup[]; by_source: ContentGroup[]; by_tag: ContentGroup[]; by_hour: ContentGroup[]
  top_ctr: ContentPost[]; low_ctr: ContentPost[]; merchant_contacts: number; comments_opened: number
}
const groupCols = (label: string): ColumnsType<ContentGroup> => [
  { title: label, dataIndex: 'name' }, { title: '帖子', dataIndex: 'posts' }, { title: '曝光', dataIndex: 'impressions' },
  { title: '点开', dataIndex: 'opens' }, { title: '点击率', dataIndex: 'ctr', render: pct, sorter: (a, b) => (a.ctr ?? 0) - (b.ctr ?? 0) },
  { title: <Tooltip title="(点赞+收藏+评论) ÷ 点开">互动率</Tooltip>, dataIndex: 'engagement', render: pct, sorter: (a, b) => (a.engagement ?? 0) - (b.engagement ?? 0) },
  { title: '收藏率', dataIndex: 'save_rate', render: pct }, { title: '视频完播', dataIndex: 'completion', render: pct },
]
const postCols: ColumnsType<ContentPost> = [
  { title: '标题', dataIndex: 'title', render: (v, r) => <a href={`/forum/posts/${r.post_id}`} target="_blank" rel="noreferrer">{v || '(无标题)'}</a> },
  { title: '板块', dataIndex: 'category' }, { title: '类型', dataIndex: 'type' }, { title: '来源', dataIndex: 'source' },
  { title: '曝光', dataIndex: 'impressions' }, { title: '点开', dataIndex: 'opens' }, { title: '点击率', dataIndex: 'ctr', render: pct },
  { title: '赞', dataIndex: 'likes' }, { title: '藏', dataIndex: 'saves' }, { title: '评', dataIndex: 'comments' },
  { title: '完播', dataIndex: 'completion', render: pct },
]
export function ContentTab({ days }: { days: number }) {
  const { data, loading, error } = useData<Content>('/admin/data/content/', { days: Math.min(days, 90) })
  return (
    <Block loading={loading} error={error} empty={!data?.impressions && !data?.opens}>
      {data && (
        <>
          <Row gutter={[12, 12]}>
            <Stat title="帖子曝光" value={data.impressions} hint="卡片在列表里露出 ≥ 50% 超过 0.3 秒" />
            <Stat title="点开" value={data.opens} />
            <Stat title="标题封面点击率" value={pct(data.ctr)} />
            <Stat title="滑到评论区" value={data.comments_opened} />
            <Stat title="点击商家联系方式" value={data.merchant_contacts} />
          </Row>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <MiniTable title="按板块" rowKey="name" rows={data.by_category} cols={groupCols('板块')} />
            <MiniTable title="按类型" rowKey="name" rows={data.by_type} cols={groupCols('类型')} />
            <MiniTable title="按内容来源（官方 / 采集 / 用户）" rowKey="name" rows={data.by_source} cols={groupCols('来源')} />
            <MiniTable title="按发布时间" rowKey="name" rows={data.by_hour} cols={groupCols('发布时段')} />
            <MiniTable title="按标签（题材）" rowKey="name" rows={data.by_tag} cols={groupCols('标签')} md={24} empty="帖子带标签后才有" />
            <MiniTable title="点击率最高的帖子（爆款模板）" rowKey="post_id" rows={data.top_ctr} cols={postCols} md={24} />
            <MiniTable title="曝光多但没人点的帖子" rowKey="post_id" rows={data.low_ctr} cols={postCols} md={24} />
          </Row>
        </>
      )}
    </Block>
  )
}

// ── 客服 ─────────────────────────────────────────────────────────────────────
interface Support {
  conversations: number; users: number; first_response_min: { p50: number | null; p90: number | null; avg: number | null }
  unanswered: number; moved_to_wechat_whatsapp: number; converted_to_paid: number
  entries: { page: string; count: number }[]
  recent: { at: string; question: string; reply: string; reply_minutes: number | null }[]
}
const mins = (m?: number | null) => (m == null ? '—' : m < 60 ? `${m.toFixed(0)} 分钟` : `${(m / 60).toFixed(1)} 小时`)
export function SupportTab({ days }: { days: number }) {
  const { data, loading, error } = useData<Support>('/admin/data/support/', { days })
  return (
    <Block loading={loading} error={error} empty={!data?.conversations}>
      {data && (
        <>
          <Row gutter={[12, 12]}>
            <Stat title="咨询会话" value={data.conversations} />
            <Stat title="咨询人数" value={data.users} />
            <Stat title="首次回复（中位数）" value={mins(data.first_response_min.p50)} hint={`90% 在 ${mins(data.first_response_min.p90)} 内`} />
            <Stat title="还没回复" value={data.unanswered} />
            <Stat title="转到微信 / WhatsApp / 电话" value={data.moved_to_wechat_whatsapp} hint="客服回复里出现微信、WhatsApp 或电话号码" />
            <Stat title="之后充值了" value={data.converted_to_paid} hint="咨询后充值过糖果的人" />
          </Row>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <MiniTable title="从哪个页面进入客服" rowKey="page" rows={data.entries} md={8}
              cols={[{ title: '页面', dataIndex: 'page' }, { title: '次数', dataIndex: 'count' }]} />
            <MiniTable title="最近的咨询（已遮盖电话、邮箱、税号、IBAN）" rowKey="at" rows={data.recent} md={16}
              cols={[{ title: '时间', dataIndex: 'at', render: v => dayjs(v).format('MM-DD HH:mm') },
                { title: '用户问题', dataIndex: 'question' }, { title: '客服回复', dataIndex: 'reply' },
                { title: '回复用时', dataIndex: 'reply_minutes', render: mins }]} />
          </Row>
        </>
      )}
    </Block>
  )
}

// ── 商业转化 ─────────────────────────────────────────────────────────────────
interface Revenue {
  months: { month: string; revenue_eur: number; other: Record<string, number>; orders: number; payers: number; mau: number
    paying_rate: number | null; arpu: number | null; arppu: number | null; repurchase_next_month?: number | null }[]
  by_provider_90d: { provider: string; currency: string; n: number; s: number }[]
  candy_spend_30d: { source: string; label: string; candy: number; users: number }[]
  ads: { kind: string; id: number; title: string; impressions: number; clicks: number; ctr: number | null }[]
  ad_totals: { impressions: number; clicks: number }
  promotion_buyers: number; promotion_repeat_buyers: number; promotion_repeat_rate: number | null
  contacts_30d: Record<string, number>; listing_views_30d: number; listing_contact_rate: number | null
}
export function RevenueTab() {
  const { data, loading, error } = useData<Revenue>('/admin/data/revenue/', {})
  const cur = data?.months[data.months.length - 1]
  return (
    <Block loading={loading} error={error}>
      {data && cur && (
        <>
          <Row gutter={[12, 12]}>
            <Stat title="本月收入" value={`€ ${cur.revenue_eur}`} hint="糖果充值（不含 Apple 沙盒测试）" />
            <Stat title="付费人数" value={cur.payers} />
            <Stat title="付费渗透率" value={pct(cur.paying_rate)} hint="付费人数 ÷ 本月活跃" />
            <Stat title="ARPU" value={cur.arpu == null ? '—' : `€ ${cur.arpu}`} hint="收入 ÷ 本月活跃" />
            <Stat title="ARPPU" value={cur.arppu == null ? '—' : `€ ${cur.arppu}`} hint="收入 ÷ 付费人数" />
            <Stat title="推广复投率" value={pct(data.promotion_repeat_rate)} hint={`买过推广 ${data.promotion_buyers} 人，其中 ${data.promotion_repeat_buyers} 人买了 2 次以上`} />
            <Stat title="商家详情 → 联系" value={pct(data.listing_contact_rate)} hint="近 30 天：点电话/微信 ÷ 商家详情浏览" />
            <Stat title="广告点击率" value={pct(data.ad_totals.impressions ? data.ad_totals.clicks / data.ad_totals.impressions : null)} hint="正在投放的广告，累计" />
          </Row>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <MiniTable title="每月" rowKey="month" rows={data.months} md={24}
              cols={[{ title: '月份', dataIndex: 'month' }, { title: '收入 €', dataIndex: 'revenue_eur' },
                { title: '其他币种', dataIndex: 'other', render: v => Object.entries(v || {}).map(([k, n]) => `${k} ${n}`).join(' · ') || '—' },
                { title: '订单', dataIndex: 'orders' }, { title: '付费人数', dataIndex: 'payers' }, { title: '活跃', dataIndex: 'mau' },
                { title: '渗透率', dataIndex: 'paying_rate', render: pct }, { title: 'ARPU €', dataIndex: 'arpu' },
                { title: 'ARPPU €', dataIndex: 'arppu' },
                { title: <Tooltip title="这个月付费的人，下个月还付费的比例">次月续费率</Tooltip>, dataIndex: 'repurchase_next_month', render: pct }]} />
            <MiniTable title="糖果花在哪里（近 30 天）" rowKey="source" rows={data.candy_spend_30d}
              cols={[{ title: '用途', dataIndex: 'label' }, { title: '糖果', dataIndex: 'candy' }, { title: '人数', dataIndex: 'users' }]} />
            <MiniTable title="支付方式（近 90 天）" rowKey={r => `${r.provider}-${r.currency}`} rows={data.by_provider_90d}
              cols={[{ title: '方式', dataIndex: 'provider' }, { title: '币种', dataIndex: 'currency' }, { title: '订单', dataIndex: 'n' }, { title: '金额', dataIndex: 's' }]} />
            <MiniTable title="广告位（累计曝光 → 点击）" rowKey={r => `${r.kind}-${r.id}`} rows={data.ads}
              cols={[{ title: '类型', dataIndex: 'kind' }, { title: '广告', dataIndex: 'title' }, { title: '曝光', dataIndex: 'impressions' },
                { title: '点击', dataIndex: 'clicks' }, { title: '点击率', dataIndex: 'ctr', render: pct }]} />
            <MiniTable title="点联系方式（近 30 天）" rowKey="k" rows={Object.entries(data.contacts_30d).map(([k, n]) => ({ k, n }))}
              cols={[{ title: '在哪里', dataIndex: 'k' }, { title: '次数', dataIndex: 'n' }]} />
          </Row>
        </>
      )}
    </Block>
  )
}

// ── 回访与流失预警 ───────────────────────────────────────────────────────────
interface Return_ { gaps: { gap: string; count: number }[]; comebacks: number; triggers: Record<string, { trigger: string; count: number }[]> }
interface Churn { count: number; with_push: number; users: { user_id: string; name: string; identity: string; days_quiet: number; active_days_90: number; paid_total: number; ai_messages: number; recordings: number; posts: number; push_on: boolean }[] }
export function ReturnChurnTab() {
  const ret = useData<Return_>('/admin/data/return/', {})
  const churn = useData<Churn>('/admin/data/churn/', {})
  return (
    <>
      <Block loading={ret.loading} error={ret.error}>
        {ret.data && (
          <Row gutter={[12, 12]}>
            <MiniTable title="两次打开间隔（近 90 天）" rowKey="gap" rows={ret.data.gaps} md={8}
              cols={[{ title: '间隔', dataIndex: 'gap' }, { title: '次数', dataIndex: 'count' }]} />
            {Object.entries(ret.data.triggers).map(([k, rows]) => (
              <MiniTable key={k} title={`沉默 ${k} 后回来：被什么带回来的`} rowKey="trigger" rows={rows} md={8} empty="还没有"
                cols={[{ title: '触发点', dataIndex: 'trigger' }, { title: '人次', dataIndex: 'count' }]} />
            ))}
          </Row>
        )}
      </Block>
      <div style={{ height: 16 }} />
      <Block loading={churn.loading} error={churn.error}>
        {churn.data && (
          <Card size="small" title={`流失预警：活跃过、已经 7–30 天没来的人（${churn.data.count} 人，其中 ${churn.data.with_push} 人开着推送）`}>
            <Table size="small" rowKey="user_id" dataSource={churn.data.users} scroll={{ x: 'max-content' }}
              pagination={{ pageSize: 20, size: 'small' }}
              columns={[
                { title: '用户', dataIndex: 'name', render: (v, r) => <a href={`/users/${r.user_id}`}>{v || r.user_id.slice(0, 8)}</a> },
                { title: '身份', dataIndex: 'identity' },
                { title: '几天没来', dataIndex: 'days_quiet', sorter: (a, b) => a.days_quiet - b.days_quiet },
                { title: '近 90 天活跃天数', dataIndex: 'active_days_90' },
                { title: '付费 €', dataIndex: 'paid_total' }, { title: '问 AI', dataIndex: 'ai_messages' },
                { title: '录音', dataIndex: 'recordings' }, { title: '发帖', dataIndex: 'posts' },
                { title: '推送', dataIndex: 'push_on', render: v => (v ? <Tag color="green">开</Tag> : <Tag>关</Tag>) },
              ]} />
          </Card>
        )}
      </Block>
    </>
  )
}

// ── 需求矿山 ─────────────────────────────────────────────────────────────────
interface Report {
  date: string; error: string; stats: Record<string, number>
  pain_points: { topic: string; count: number; examples: string[]; suggestion: string }[]
  ai_failures: { question: string; problem: string; fix: string }[]
  feature_requests: { feature: string; count: number; examples: string[] }[]
  b2b_leads: { user_id: string; name: string; identity: string; keywords: string[]; texts: string[]; source: string; at: string }[]
}
const STAT_LABEL: Record<string, string> = {
  searches: '搜索', zero_result_searches: '零结果', ai_questions: 'AI 提问', ai_bad_rated: '👎', ai_regenerate_or_quit: '重新生成/秒退',
  support_messages: '客服消息', b2b_leads: '商机',
}
export function InsightsTab() {
  const [n, setN] = useState(0)
  const { data, loading, error } = useData<Report[]>('/admin/data/insights/', { n })
  const [idx, setIdx] = useState(0)
  const run = async () => {
    await apiClient.post('/admin/data/insights/', {})
    message.success('已开始生成昨天的报表，大约 1 分钟后刷新')
    setTimeout(() => setN(x => x + 1), 60000)
  }
  const r = data?.[idx]
  return (
    <Block loading={loading} error={error}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Text type="secondary">每天早上 6:10 自动用 AI 分析昨天的搜索词、AI 提问和客服消息（已脱敏）。</Text>
        <Button size="small" onClick={run}>现在生成昨天的</Button>
        {(data || []).slice(0, 14).map((d, i) => (
          <Tag.CheckableTag key={d.date} checked={i === idx} onChange={() => setIdx(i)}>{dayjs(d.date).format('MM-DD')}</Tag.CheckableTag>
        ))}
      </Space>
      {!r ? <Empty description="还没有报表" /> : (
        <>
          {r.error && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={`AI 分析出错：${r.error}`} />}
          <Space wrap style={{ marginBottom: 12 }}>
            {Object.entries(r.stats).map(([k, v]) => <Tag key={k}>{STAT_LABEL[k] || k} {v}</Tag>)}
          </Space>
          <Row gutter={[12, 12]}>
            <Col xs={24} lg={12}>
              <Card size="small" title="① 高频痛点榜 → 下周视频/帖子选题">
                <List size="small" dataSource={r.pain_points} locale={{ emptyText: '没有' }}
                  renderItem={p => (
                    <List.Item>
                      <div>
                        <b>{p.topic}</b> <Tag>{p.count}</Tag>
                        <div><Text type="secondary">{(p.examples || []).slice(0, 3).join(' ／ ')}</Text></div>
                        {p.suggestion && <div>👉 {p.suggestion}</div>}
                      </div>
                    </List.Item>
                  )} />
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card size="small" title="② AI 答崩错题本 → 补知识库、调 Prompt">
                <List size="small" dataSource={r.ai_failures} locale={{ emptyText: '昨天没有人点「没帮助」' }}
                  renderItem={f => (
                    <List.Item>
                      <div>
                        <b>{f.question}</b>
                        <div><Text type="danger">问题：</Text>{f.problem}</div>
                        <div><Text type="success">改进：</Text>{f.fix}</div>
                      </div>
                    </List.Item>
                  )} />
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card size="small" title="③ 新功能呼声榜">
                <List size="small" dataSource={r.feature_requests} locale={{ emptyText: '没有' }}
                  renderItem={f => (
                    <List.Item>
                      <div><b>{f.feature}</b> <Tag>{f.count}</Tag>
                        <div><Text type="secondary">{(f.examples || []).slice(0, 3).join(' ／ ')}</Text></div></div>
                    </List.Item>
                  )} />
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card size="small" title="④ 高价值 B2B 商机（提到工厂、ERP、配方、财税、定制系统…）">
                <List size="small" dataSource={r.b2b_leads} locale={{ emptyText: '没有' }}
                  renderItem={l => (
                    <List.Item>
                      <div>
                        ⭐ <a href={`/users/${l.user_id}`}>{l.name || l.user_id.slice(0, 8)}</a> {l.identity && <Tag>{l.identity}</Tag>}
                        <Tag color="blue">{l.source}</Tag> {l.keywords.map(k => <Tag key={k} color="gold">{k}</Tag>)}
                        {l.texts.map((t, i) => <Paragraph key={i} type="secondary" style={{ margin: 0 }}>“{t}”</Paragraph>)}
                      </div>
                    </List.Item>
                  )} />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </Block>
  )
}

// ── A/B 测试 ─────────────────────────────────────────────────────────────────
interface Exp {
  id: number; key: string; name: string; description: string; variants: { key: string; weight: number; label?: string }[]
  goal_event: string; is_active: boolean; started_at: string; ended_at: string | null
  results: { variant: string; label: string; devices: number; converted: number; rate: number | null; p_value?: number | null; lift?: number | null }[]
}
export function ExperimentsTab() {
  const [n, setN] = useState(0)
  const { data, loading, error } = useData<Exp[]>('/admin/data/experiments/', { n })
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const create = async () => {
    const v = await form.validateFields()
    await apiClient.post('/admin/data/experiments/', {
      key: v.key, name: v.name, description: v.description || '', goal_event: v.goal_event,
      variants: [{ key: 'a', weight: 100 - v.b_weight, label: v.a_label || '原版' }, { key: 'b', weight: v.b_weight, label: v.b_label || '新版' }],
    })
    setOpen(false); form.resetFields(); setN(x => x + 1)
  }
  const toggle = async (e: Exp) => { await apiClient.patch('/admin/data/experiments/', { id: e.id, is_active: !e.is_active }); setN(x => x + 1) }
  return (
    <Block loading={loading} error={error}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Button type="primary" size="small" onClick={() => setOpen(true)}>新建实验</Button>
        <Text type="secondary">实验要在 App 代码里用 variant('实验key') 接上，App 会把每台设备固定分到一个版本。</Text>
      </Space>
      {!data?.length ? <Empty description="还没有实验" /> : (
        <Collapse defaultActiveKey={data.filter(e => e.is_active).map(e => String(e.id))}
          items={data.map(e => ({
            key: String(e.id),
            label: <Space wrap><b>{e.name}</b><Text code>{e.key}</Text>{e.is_active ? <Tag color="green">进行中</Tag> : <Tag>已结束</Tag>}
              <Text type="secondary">目标：{e.goal_event} · 开始 {dayjs(e.started_at).format('MM-DD')}</Text></Space>,
            extra: <span onClick={ev => ev.stopPropagation()}><Switch size="small" checked={e.is_active} onChange={() => toggle(e)} /></span>,
            children: (
              <>
                {e.description && <Paragraph type="secondary">{e.description}</Paragraph>}
                <Table size="small" pagination={false} rowKey="variant" dataSource={e.results} locale={{ emptyText: '还没有设备看到这个实验' }}
                  columns={[{ title: '版本', dataIndex: 'label' }, { title: '看到的设备', dataIndex: 'devices' },
                    { title: '完成目标', dataIndex: 'converted' }, { title: '转化率', dataIndex: 'rate', render: pct },
                    { title: '相比原版', dataIndex: 'lift', render: v => (v == null ? '—' : `${v > 0 ? '+' : ''}${(v * 100).toFixed(1)}%`) },
                    { title: <Tooltip title="小于 0.05 说明差别不是运气（每组至少 30 台设备才计算）">显著性 p</Tooltip>, dataIndex: 'p_value',
                      render: v => (v == null ? '—' : <Tag color={v < 0.05 ? 'green' : 'default'}>{v}</Tag>) }]} />
              </>
            ),
          }))} />
      )}
      <Modal title="新建 A/B 实验" open={open} onOk={create} onCancel={() => setOpen(false)} okText="创建">
        <Form form={form} layout="vertical" initialValues={{ b_weight: 50 }}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}><Input placeholder="首页 AI 按钮换颜色" /></Form.Item>
          <Form.Item name="key" label="实验 key（英文，给 App 代码用）" rules={[{ required: true, pattern: /^[a-z0-9_-]+$/, message: '只能用小写字母、数字、_ 和 -' }]}>
            <Input placeholder="home_ai_button" />
          </Form.Item>
          <Form.Item name="goal_event" label="成功算什么（埋点事件名）" rules={[{ required: true }]}
            extra="例如 ai_ask（问 AI）、meeting_start（开始录音）、login_success（登录）、meeting_buy（买时长包）">
            <Input placeholder="ai_ask" />
          </Form.Item>
          <Form.Item name="description" label="说明"><Input.TextArea rows={2} /></Form.Item>
          <Space>
            <Form.Item name="a_label" label="A 版名称"><Input placeholder="原版" /></Form.Item>
            <Form.Item name="b_label" label="B 版名称"><Input placeholder="新版" /></Form.Item>
            <Form.Item name="b_weight" label="B 版流量 %"><InputNumber min={1} max={99} /></Form.Item>
          </Space>
        </Form>
      </Modal>
    </Block>
  )
}

// ── 使用时长 ─────────────────────────────────────────────────────────────────
interface TimeData {
  avg_daily_min: number; median_daily_min: number; avg_session_min: number; sessions_per_day: number
  detail_dwell_sec: number | null; detail_visits: number; device_days: number
  daily_buckets: { band: string; count: number }[]
  sections: { section: string; minutes: number; share: number; devices: number; per_device_min: number }[]
  series: { date: string; devices: number; avg_min: number; median_min: number }[]
}
export function TimeTab({ days, include }: { days: number; include: string }) {
  const { data, loading, error } = useData<TimeData>('/admin/data/time/', { days: Math.min(days, 90), include })
  return (
    <Block loading={loading} error={error} empty={!data?.device_days}>
      {data && (
        <>
          <Alert type="info" showIcon style={{ marginBottom: 12 }}
            message="按「每台设备每天」计算：所有页面停留时间相加（单次停留最多算 30 分钟）。目标：3 个月 5–10 分钟，6 个月 15–25 分钟。" />
          <Row gutter={[12, 12]}>
            <Stat title="人均每天使用" value={`${data.avg_daily_min} 分钟`} hint={`一半的人每天少于 ${data.median_daily_min} 分钟（中位数）`} />
            <Stat title="每次打开使用" value={`${data.avg_session_min} 分钟`} />
            <Stat title="人均每天打开" value={`${data.sessions_per_day} 次`} />
            <Stat title="详情页平均停留" value={data.detail_dwell_sec == null ? '—' : `${data.detail_dwell_sec} 秒`}
              hint={`商家/招聘/房源/帖子详情，≥3 秒的访问（${data.detail_visits} 次）——方案里「31 秒」那个数字`} />
          </Row>
          <Card size="small" title="人均每天使用分钟" style={{ marginTop: 16 }}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.series.map(d => ({ ...d, date: dayjs(d.date).format('MM-DD') }))}>
                <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis /><RTooltip />
                <Bar dataKey="avg_min" name="平均分钟" fill="#1677ff" />
                <Bar dataKey="median_min" name="中位数分钟" fill="#91caff" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            <MiniTable title="各板块使用时长" rowKey="section" rows={data.sections} md={14}
              cols={[{ title: '板块', dataIndex: 'section' }, { title: '总分钟', dataIndex: 'minutes' },
                { title: '占比', dataIndex: 'share', render: pct }, { title: '用过的设备', dataIndex: 'devices' },
                { title: '每台设备分钟', dataIndex: 'per_device_min' }]} />
            <MiniTable title="每天用了多久（人·天）" rowKey="band" rows={data.daily_buckets} md={10}
              cols={[{ title: '时长', dataIndex: 'band' }, { title: '人·天', dataIndex: 'count' }]} />
          </Row>
        </>
      )}
    </Block>
  )
}
