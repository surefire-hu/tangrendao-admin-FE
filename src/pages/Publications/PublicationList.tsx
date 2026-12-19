import { useEffect, useState, useCallback } from 'react'
import {
  Table, Tag, Typography, Card, Input, Select, Space,
  Button, Tooltip, Popconfirm, message, Tabs, theme,
} from 'antd'
import {
  SearchOutlined, EyeOutlined, CheckOutlined, DeleteOutlined, RollbackOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import type { ColumnsType } from 'antd/es/table'
import { adminApi } from '../../api/admin'
import { useIsMobile } from '../../hooks/useIsMobile'
import { runAll } from '../../utils/runAll'
import { RejectReasonModal } from '../../components/RejectReasonModal'
import type { ClassifiedItem, JobPost, JobSeek, PublicationType } from '../../types'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

const { Text, Title } = Typography

type AnyItem = ClassifiedItem | JobPost | JobSeek

const statusColors: Record<string, string> = {
  pending: 'orange',
  approved: 'green',
  rejected: 'red',
}

const statusLabels: Record<string, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
}

interface Props {
  type: PublicationType
}

const typeConfig: Record<
  PublicationType,
  { title: string; tabs?: { key: string; label: string; subtype: PublicationType }[] }
> = {
  market: { title: '买卖市场' },
  local_service: { title: '本地服务' },
  housing: { title: '房屋租售' },
  job_post: {
    title: '招聘求职',
    tabs: [
      { key: 'job_post', label: '招聘信息', subtype: 'job_post' },
      { key: 'job_seek', label: '求职信息', subtype: 'job_seek' },
    ],
  },
  job_seek: { title: '求职信息' },
  listing: { title: '商家列表' },
}

export function PublicationList({ type }: { type: PublicationType; items: AnyItem[]; total: number; loading: boolean; page: number; onPageChange: (p: number) => void; onApprove: (id: string) => void; onReject: (id: string) => void; onView: (id: string) => void }) {
  return null // stub — see below
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function _unused() { return <PublicationList type="market" items={[]} total={0} loading={false} page={1} onPageChange={() => {}} onApprove={() => {}} onReject={() => {}} onView={() => {}} /> }

export function PublicationListPage({ type }: Props) {
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const { token } = theme.useToken()
  const [activeTab, setActiveTab] = useState<PublicationType>(type)
  const [items, setItems] = useState<AnyItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string | undefined>()
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 20

  // Status picked in the editable dropdown but not yet confirmed via the
  // checkmark button — keyed by item id, cleared once applied or cancelled.
  const [pendingStatus, setPendingStatus] = useState<Record<string, string>>({})
  const clearPendingOverride = (id: string) => {
    setPendingStatus((prev) => {
      if (!(id in prev)) return prev
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  const [authors, setAuthors] = useState<Record<string, { author_id: string | null; author_name: string | null; is_bot: boolean }>>({})
  const [approvingAll, setApprovingAll] = useState(false)
  const [approveProgress, setApproveProgress] = useState('')

  const fetchItems = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, page_size: PAGE_SIZE, search: search || undefined, status: status || undefined, ordering: '-created_at' }
      let data: { results: AnyItem[]; count: number }

      if (activeTab === 'job_post') {
        const res = await adminApi.getJobPosts(params)
        data = res.data
      } else if (activeTab === 'job_seek') {
        const res = await adminApi.getJobSeeks(params)
        data = res.data
      } else if (activeTab === 'listing') {
        const res = await adminApi.getListings(params)
        data = { results: res.data.results as unknown as AnyItem[], count: res.data.count }
      } else {
        const category = activeTab === 'market' ? 'market' : activeTab === 'local_service' ? 'local_service' : 'housing'
        const res = await adminApi.getClassifieds({ ...params, category })
        data = res.data
      }

      setItems(data.results)
      setTotal(data.count)
      const ids = data.results.map((r) => String(r.id))
      if (ids.length) {
        adminApi.getContentAuthors(activeTab, ids)
          .then((res) => setAuthors(res.data))
          .catch(() => setAuthors({}))
      } else {
        setAuthors({})
      }
    } finally {
      setLoading(false)
    }
  }, [activeTab, page, search, status])

  useEffect(() => { fetchItems() }, [fetchItems])
  useEffect(() => { setActiveTab(type); setPage(1) }, [type])
  useEffect(() => { setPendingStatus({}) }, [activeTab])

  const handleApprove = async (id: string) => {
    try {
      await adminApi.approvePublication(activeTab, id)
      message.success('已通过')
      clearPendingOverride(id)
      fetchItems()
    } catch { message.error('操作失败') }
  }

  const [rejectId, setRejectId] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState(false)

  const handleReject = async (reason: string) => {
    if (!rejectId) return
    setRejecting(true)
    try {
      await adminApi.rejectPublication(activeTab, rejectId, reason)
      message.success('已不通过')
      clearPendingOverride(rejectId)
      setRejectId(null)
      fetchItems()
    } catch { message.error('操作失败') } finally { setRejecting(false) }
  }

  const handleSetPending = async (id: string) => {
    try {
      await adminApi.setPublicationPending(activeTab, id)
      message.success('已重置为待审核')
      clearPendingOverride(id)
      fetchItems()
    } catch { message.error('操作失败') }
  }

  const handleConfirmStatus = (item: AnyItem) => {
    const target = pendingStatus[item.id]
    if (!target || target === item.status) return
    if (target === 'approved') handleApprove(item.id)
    else if (target === 'rejected') setRejectId(item.id)
    else if (target === 'pending') handleSetPending(item.id)
  }

  const pendingOnPage = items.filter((i) => (i as { status: string }).status === 'pending')

  const handleApproveAll = async () => {
    setApprovingAll(true)
    const ok = await runAll(pendingOnPage, (item) => adminApi.approvePublication(activeTab, item.id),
      (done, total) => setApproveProgress(`${done}/${total}`))
    setApprovingAll(false)
    setApproveProgress('')
    setPendingStatus({})
    if (ok === pendingOnPage.length) message.success(`已通过 ${ok} 条`)
    else message.warning(`已通过 ${ok} 条，${pendingOnPage.length - ok} 条失败`)
    fetchItems()
  }

  const handleDelete = async (id: string) => {
    try {
      await adminApi.deletePublication(activeTab, id)
      message.success('已删除')
      fetchItems()
    } catch { message.error('操作失败') }
  }

  // Delete is a soft status flip (see admin_api.AdminPublicationDeleteView),
  // so "restore" is just re-approving — same endpoint the approve button
  // already uses, no dedicated restore API needed.
  const handleRestore = async (id: string) => {
    try {
      await adminApi.approvePublication(activeTab, id)
      message.success('已恢复，重新出现在列表中')
      fetchItems()
    } catch { message.error('操作失败') }
  }

  const getTitle = (item: AnyItem): string => {
    if ('title' in item) return item.title
    if ('name' in item) return (item as unknown as { name: string }).name
    return '—'
  }

  const getCover = (item: AnyItem): string | null => {
    if ('cover_image' in item && item.cover_image) return item.cover_image as string
    if ('cover_url' in item && (item as any).cover_url) return (item as any).cover_url
    if ('thumbnail_url' in item && (item as any).thumbnail_url) return (item as any).thumbnail_url
    if ('images' in item && Array.isArray((item as any).images) && (item as any).images.length > 0) return (item as any).images[0]
    return null
  }

  const columns: ColumnsType<AnyItem> = [
    {
      title: '封面',
      key: 'cover',
      width: 64,
      responsive: ['sm'],
      render: (_, item) => {
        const src = getCover(item)
        return src ? (
          <img
            src={src}
            alt=""
            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, display: 'block' }}
          />
        ) : (
          <div style={{ width: 48, height: 48, borderRadius: 6, background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Text type="secondary" style={{ fontSize: 10 }}>无图</Text>
          </div>
        )
      },
    },
    {
      title: '标题',
      key: 'title',
      render: (_, item) => {
        const a = authors[String(item.id)]
        return (
          <div style={{ maxWidth: isMobile ? 190 : 480, whiteSpace: 'normal' }}>
            <Text
              strong
              style={{ cursor: 'pointer', color: token.colorPrimary }}
              onClick={() => navigate(`/publications/${activeTab}/${item.id}`)}
            >
              {getTitle(item)}
            </Text>
            {a && (
              <div style={{ marginTop: 2 }}>
                {a.author_id ? (
                  <Text
                    style={{ fontSize: 11, cursor: 'pointer', color: token.colorTextSecondary }}
                    onClick={() => navigate(`/users/${a.author_id}`)}
                  >
                    {a.author_name || '—'}
                  </Text>
                ) : (
                  <Text type="secondary" style={{ fontSize: 11 }}>—</Text>
                )}
                {a.is_bot && (
                  <Tag color="purple" style={{ marginLeft: 6, fontSize: 10, lineHeight: '16px' }}>机器人</Tag>
                )}
              </div>
            )}
          </div>
        )
      },
    },
    {
      title: '状态',
      key: 'status',
      width: 150,
      render: (_, item) => {
        const s = (item as { status: string }).status
        const isDeleted = s === 'deleted'
          || (item as { is_active?: boolean }).is_active === false
        if (isDeleted) return <Tag color="default">已删除</Tag>
        return (
          <Select
            size="small"
            variant="borderless"
            value={pendingStatus[item.id] ?? s}
            style={{ width: 112 }}
            onChange={(v) => setPendingStatus((prev) => ({ ...prev, [item.id]: v }))}
            options={Object.entries(statusLabels).map(([v, l]) => ({
              value: v,
              label: <Tag color={statusColors[v]} style={{ marginRight: 0 }}>{l}</Tag>,
            }))}
          />
        )
      },
    },
    {
      title: '国家',
      dataIndex: 'country',
      width: 70,
      responsive: ['md'],
      render: (c: string) => <Text type="secondary">{c}</Text>,
    },
    {
      title: '城市',
      dataIndex: 'city',
      width: 120,
      responsive: ['md'],
      render: (c: string) => <Text type="secondary">{c || '—'}</Text>,
    },
    {
      title: '曝光量',
      key: 'impression_count',
      width: 90,
      responsive: ['md'],
      render: (_: unknown, item: AnyItem) => {
        const v = (item as { impression_count?: number }).impression_count ?? 0
        return <Text style={{ fontSize: 12 }}>{v.toLocaleString()}</Text>
      },
    },
    {
      title: '发布时间',
      dataIndex: 'created_at',
      width: 120,
      responsive: ['sm'],
      render: (d: string) => (
        <Tooltip title={dayjs(d).format('YYYY-MM-DD HH:mm')}>
          <Text type="secondary" style={{ fontSize: 12 }}>{dayjs(d).fromNow()}</Text>
        </Tooltip>
      ),
    },
    {
      title: '',
      key: 'actions',
      width: 120,
      render: (_, item) => {
        const s = (item as { status: string }).status
        const isDeleted = s === 'deleted'
          || (item as { is_active?: boolean }).is_active === false
        // Restore only re-approves (status='approved') — for non-listing
        // types the delete action instead flips is_active=False, which
        // approve doesn't touch, so it wouldn't actually bring them back.
        // Scoped to listings until that's wired up for the other types too.
        const canRestore = isDeleted && activeTab === 'listing'
        return (
          <Space size={4}>
            <Tooltip title="查看统计">
              <Button
                type="text"
                icon={<EyeOutlined />}
                onClick={() => navigate(`/publications/${activeTab}/${item.id}`)}
              />
            </Tooltip>
            {!isDeleted && pendingStatus[item.id] && pendingStatus[item.id] !== item.status && (
              <Tooltip title="确认修改状态">
                <Button
                  type="text"
                  icon={<CheckOutlined style={{ color: token.colorSuccess }} />}
                  onClick={() => handleConfirmStatus(item)}
                />
              </Tooltip>
            )}
            {canRestore ? (
              <Popconfirm
                title="确定恢复此内容？"
                description="将重新出现在列表中（状态设为已通过）"
                onConfirm={() => handleRestore(item.id)}
                okText="恢复"
                cancelText="取消"
              >
                <Tooltip title="恢复">
                  <Button type="text" icon={<RollbackOutlined style={{ color: token.colorSuccess }} />} />
                </Tooltip>
              </Popconfirm>
            ) : !isDeleted ? (
              <Popconfirm
                title="确定删除此内容？"
                description="将直接删除，不通知发布者"
                onConfirm={() => handleDelete(item.id)}
                okText="删除"
                cancelText="取消"
                okButtonProps={{ danger: true }}
              >
                <Tooltip title="删除">
                  <Button type="text" icon={<DeleteOutlined style={{ color: token.colorError }} />} />
                </Tooltip>
              </Popconfirm>
            ) : null}
          </Space>
        )
      },
    },
  ]

  const config = typeConfig[type]
  const hasTabs = !!config.tabs

  const tableContent = (
    <Card>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16, alignItems: 'center' }}>
        <Input
          placeholder="搜索标题..."
          prefix={<SearchOutlined />}
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          style={{ width: isMobile ? '100%' : 260 }}
          allowClear
        />
        <Select
          placeholder="状态"
          allowClear
          style={{ width: isMobile ? 'calc(50% - 4px)' : 140 }}
          value={status}
          onChange={(v) => { setStatus(v); setPage(1) }}
          options={[
            ...Object.entries(statusLabels).map(([v, l]) => ({ value: v, label: l })),
            { value: 'deleted', label: '已删除' },
          ]}
        />
        <Popconfirm
          title={`通过本页 ${pendingOnPage.length} 条待审核内容？`}
          onConfirm={handleApproveAll}
          okText="全部通过" cancelText="取消"
          disabled={pendingOnPage.length === 0}
        >
          <Button
            icon={<CheckOutlined />}
            loading={approvingAll}
            disabled={pendingOnPage.length === 0}
          >
            {approvingAll ? `正在通过 ${approveProgress}` : `通过本页 (${pendingOnPage.length})`}
          </Button>
        </Popconfirm>
      </div>

      <Table
        columns={columns}
        dataSource={items}
        rowKey="id"
        loading={loading}
        size="small"
        scroll={{ x: 'max-content' }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total,
          onChange: setPage,
          showSizeChanger: false,
          showTotal: (t) => `共 ${t} 条`,
        }}
      />
    </Card>
  )

  return (
    <div>
      <Title level={4} style={{ marginBottom: 20 }}>{config.title}</Title>

      {hasTabs ? (
        <Tabs
          activeKey={activeTab}
          onChange={(k) => { setActiveTab(k as PublicationType); setPage(1) }}
          items={config.tabs!.map((t) => ({ key: t.key, label: t.label, children: tableContent }))}
        />
      ) : tableContent}

      <RejectReasonModal
        open={rejectId !== null}
        loading={rejecting}
        onCancel={() => { if (rejectId) clearPendingOverride(rejectId); setRejectId(null) }}
        onSubmit={handleReject}
      />
    </div>
  )
}
