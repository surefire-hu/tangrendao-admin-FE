import { useState, useEffect, useMemo, type ReactNode } from 'react'
import { Layout, Menu, Avatar, Dropdown, Typography, Space, theme, Badge, Switch, Tooltip, message, Drawer, Input } from 'antd'
import type { MenuProps } from 'antd'
import { supportApi } from '../../api/support'
import { QuestionCircleOutlined, StarOutlined } from '@ant-design/icons'
import {
  DashboardOutlined,
  BranchesOutlined,
  UserOutlined,
  NotificationOutlined,
  ShoppingOutlined,
  HomeOutlined,
  SolutionOutlined,
  AppstoreOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ToolOutlined,
  TeamOutlined,
  SendOutlined,
  AuditOutlined,
  IdcardOutlined,
  MobileOutlined,
  GiftOutlined,
  MoneyCollectOutlined,
  MessageOutlined,
  CommentOutlined,
  VideoCameraOutlined,
  ReadOutlined,
  FireOutlined,
  GlobalOutlined,
  MedicineBoxOutlined,
  PartitionOutlined,
  StopOutlined,
  FileTextOutlined,
  CrownOutlined,
  TrophyOutlined,
  SettingOutlined,
  HeartOutlined,
  InboxOutlined,
  RocketOutlined,
  SearchOutlined,
  ShopOutlined,
  LineChartOutlined,
} from '@ant-design/icons'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { apiClient } from '../../api/client'
import { useIsMobile } from '../../hooks/useIsMobile'

const { Header, Sider, Content } = Layout
const { Text } = Typography

// ── Sidebar model ────────────────────────────────────────────────────────────
// Grouped by what the admin is doing, not by app feature:
//   待处理 = queues someone has to act on (all the red badges live here),
//   then content, community, monetisation, operations, services, system.
interface NavLeaf  { key: string; label: string; icon: ReactNode; badge?: number }
interface NavGroup { key: string; label: string; icon: ReactNode; children: NavLeaf[] }
type NavItem = NavLeaf | NavGroup
const isGroup = (i: NavItem): i is NavGroup => 'children' in i

export function AdminLayout() {
  const isMobile = useIsMobile()
  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [menuQuery, setMenuQuery] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const { token } = theme.useToken()
  const [feedbackUnread, setFeedbackUnread]     = useState(0)
  const [promotionsUnread, setPromotionsUnread] = useState(0)
  const [supportUnread, setSupportUnread]       = useState(0)
  const [claimsUnread, setClaimsUnread]         = useState(0)
  const [unbanPending, setUnbanPending]         = useState(0)
  const [refundsPending, setRefundsPending]     = useState(0)
  const [benefitsPending, setBenefitsPending]   = useState(0)
  const [supportOnline, setSupportOnline]       = useState(false)
  const [supportOnlineLoading, setSupportOnlineLoading] = useState(false)

  useEffect(() => {
    // Support is time-sensitive (a customer just opened a chat) → poll it
    // frequently so the red dot appears without a manual refresh.
    const fetchSupportUnread = () => {
      apiClient.get<{ unread_count: number }>('/chat/support/admin/inbox/unread-count/')
        .then(r => setSupportUnread(r.data.unread_count))
        .catch(() => {})
    }
    const fetchOthers = () => {
      apiClient.get<{ count: number }>('/admin/feedback/unread-count/')
        .then(r => setFeedbackUnread(r.data.count))
        .catch(() => {})
      apiClient.get<{ count: number }>('/admin/promotions/unread-count/')
        .then(r => setPromotionsUnread(r.data.count))
        .catch(() => {})
      apiClient.get<{ count: number }>('/admin/listing-claims/unread-count/')
        .then(r => setClaimsUnread(r.data.count))
        .catch(() => {})
      apiClient.get<{ count: number }>('/admin/unban-requests/?status=pending&page_size=1')
        .then(r => setUnbanPending(r.data.count ?? 0))
        .catch(() => {})
      apiClient.get<{ count: number }>('/specialists/admin/refund-requests/?status=pending&page_size=1')
        .then(r => setRefundsPending(r.data.count ?? 0))
        .catch(() => {})
      apiClient.get<{ count: number }>('/benefits/admin/pending-count/')
        .then(r => setBenefitsPending(r.data.count))
        .catch(() => {})
    }
    fetchSupportUnread()
    fetchOthers()
    const supportInterval = setInterval(fetchSupportUnread, 8_000)
    const othersInterval  = setInterval(fetchOthers, 30_000)
    // Catch up the moment the tab regains focus (browsers throttle background timers).
    const onFocus = () => { fetchSupportUnread(); fetchOthers() }
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(supportInterval)
      clearInterval(othersInterval)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  // Real-time support badge: a customer opening/writing a support chat pushes
  // the live unread count over the inbox WebSocket (polling above is a fallback).
  useEffect(() => {
    let ws: WebSocket | null = null
    let retry: ReturnType<typeof setTimeout> | null = null
    let closed = false
    const connect = () => {
      ws = supportApi.openInboxSocket((count) => setSupportUnread(count))
      ws.onclose = () => { if (!closed) retry = setTimeout(connect, 5_000) }
    }
    connect()
    return () => {
      closed = true
      if (retry) clearTimeout(retry)
      ws?.close()
    }
  }, [])

  useEffect(() => {
    supportApi.getPresence()
      .then(r => setSupportOnline(r.online))
      .catch(() => {})
  }, [])

  const toggleSupportOnline = async (next: boolean) => {
    setSupportOnlineLoading(true)
    try {
      const res = await supportApi.setPresence(next)
      setSupportOnline(res.online)
      message.success(res.online ? '已上线，可接受客服咨询' : '已下线')
    } catch {
      message.error('切换失败')
    } finally {
      setSupportOnlineLoading(false)
    }
  }

  const nav: NavItem[] = [
    { key: '/', icon: <DashboardOutlined />, label: '控制台' },
    { key: '/data', icon: <LineChartOutlined />, label: '数据中心' },
    {
      key: 'inbox', icon: <InboxOutlined />, label: '待处理',
      children: [
        { key: '/support',            icon: <CommentOutlined />,       label: '客服对话',     badge: supportUnread },
        { key: '/feedback',           icon: <MessageOutlined />,       label: '问题反馈',     badge: feedbackUnread },
        { key: '/benefits',           icon: <MoneyCollectOutlined />,  label: '补贴审核',     badge: benefitsPending },
        { key: '/claims',             icon: <IdcardOutlined />,        label: '商家认领',     badge: claimsUnread },
        { key: '/unban-requests',     icon: <StopOutlined />,          label: '解封申诉',     badge: unbanPending },
        { key: '/specialist-refunds', icon: <MedicineBoxOutlined />,   label: '专家退款申请', badge: refundsPending },
        { key: '/xindong/review',     icon: <AuditOutlined />,         label: '心动信号审核' },
        { key: '/xindong/circle-requests', icon: <SolutionOutlined />, label: '圈子创建申请' },
      ],
    },
    { key: '/users', icon: <TeamOutlined />, label: '用户管理' },
    {
      key: 'publications', icon: <AppstoreOutlined />, label: '分类信息',
      children: [
        { key: '/publications/listings',       icon: <ShopOutlined />,      label: '商家列表' },
        { key: '/publications/market',         icon: <ShoppingOutlined />,  label: '买卖市场' },
        { key: '/publications/local-services', icon: <ToolOutlined />,      label: '本地服务' },
        { key: '/publications/jobs',           icon: <SolutionOutlined />,  label: '招聘求职' },
        { key: '/publications/housing',        icon: <HomeOutlined />,      label: '房屋租售' },
      ],
    },
    {
      key: 'community', icon: <ReadOutlined />, label: '社区内容',
      children: [
        { key: '/forum/posts',        icon: <ReadOutlined />,          label: '论坛帖子' },
        { key: '/forum/videos',       icon: <VideoCameraOutlined />,   label: '论坛视频' },
        { key: '/forum/hot-keywords', icon: <FireOutlined />,          label: '买热搜' },
        { key: '/leaderboard',        icon: <TrophyOutlined />,        label: '内容排行榜' },
        { key: '/listing-ratings',    icon: <StarOutlined />,          label: '商家评价' },
        { key: '/news',               icon: <FileTextOutlined />,      label: '新闻管理' },
        { key: '/xungen',             icon: <BranchesOutlined />,      label: '寻根内容' },
      ],
    },
    {
      key: 'marketing', icon: <NotificationOutlined />, label: '广告推广',
      children: [
        { key: '/adcards',        icon: <IdcardOutlined />,       label: '卡片广告' },
        { key: '/advertisements', icon: <NotificationOutlined />, label: '横幅广告' },
        { key: '/splash',         icon: <MobileOutlined />,       label: '全屏广告' },
        { key: '/promotions',     icon: <RocketOutlined />,       label: '推广记录', badge: promotionsUnread },
        { key: '/broadcast',      icon: <SendOutlined />,         label: '广播通知' },
      ],
    },
    {
      key: 'ops', icon: <GiftOutlined />, label: '运营激励',
      children: [
        { key: '/currency',  icon: <GiftOutlined />,   label: '糖果/金币' },
        { key: '/cosmetics', icon: <CrownOutlined />,  label: '头像框' },
        { key: '/events',    icon: <TrophyOutlined />, label: '活动/抽奖' },
      ],
    },
    {
      key: 'services', icon: <MedicineBoxOutlined />, label: '服务与小程序',
      children: [
        { key: '/specialists',              icon: <MedicineBoxOutlined />, label: '专家咨询' },
        { key: '/miniapps',                 icon: <AppstoreOutlined />,    label: '小程序管理' },
        { key: '/miniapps/patente-reports', icon: <AuditOutlined />,       label: '意驾通 · 题目反馈' },
        { key: '/xindong/circles',          icon: <HeartOutlined />,       label: '心动信号 · 圈子' },
        { key: '/xindong/settings',         icon: <HeartOutlined />,       label: '心动信号 · 设置' },
      ],
    },
    {
      key: 'system', icon: <SettingOutlined />, label: '系统设置',
      children: [
        { key: '/navigation',              icon: <PartitionOutlined />, label: '服务导航' },
        { key: '/geography',               icon: <GlobalOutlined />,    label: '国家管理' },
        { key: '/settings/client-config',  icon: <SettingOutlined />,   label: '客户端配置' },
        { key: '/home-questions',          icon: <QuestionCircleOutlined />, label: '首页问题' },
        ...(user?.is_superuser
          ? [{ key: '/admin-log', icon: <AuditOutlined />, label: '操作日志' }]
          : []),
      ],
    },
  ]

  const leaves: NavLeaf[] = nav.flatMap(i => (isGroup(i) ? i.children : [i]))

  // Selected = the longest menu path the URL starts with, so detail/edit
  // pages (/news/12/edit, /publications/market/5) keep their item lit.
  const selectedKey = useMemo(() => {
    const path = location.pathname
    let best = '/'
    for (const l of leaves) {
      if (l.key === '/') continue
      if ((path === l.key || path.startsWith(l.key + '/')) && l.key.length > best.length) best = l.key
    }
    return best
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, user?.is_superuser])

  const groupOf = (key: string) => nav.find(i => isGroup(i) && i.children.some(c => c.key === key))?.key
  const [openKeys, setOpenKeys] = useState<string[]>(() => {
    const g = groupOf(selectedKey)
    return g ? [g] : []
  })
  // Navigating into another group (e.g. from a dashboard link) opens it.
  useEffect(() => {
    const g = groupOf(selectedKey)
    if (g) setOpenKeys(prev => (prev.includes(g) ? prev : isMobile ? [g] : [...prev, g]))
    setDrawerOpen(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey])

  const badgeLabel = (label: string, count?: number) =>
    count ? <Badge count={count} size="small" offset={[6, 0]}>{label}</Badge> : label

  const q = menuQuery.trim().toLowerCase()
  const menuItems: MenuProps['items'] = q
    // Searching: a flat list of matching pages, so 35 items are one tap away.
    ? leaves
        .filter(l => l.label.toLowerCase().includes(q) || l.key.toLowerCase().includes(q))
        .map(l => ({ key: l.key, icon: l.icon, label: badgeLabel(l.label, l.badge) }))
    : nav.map(i => {
        if (!isGroup(i)) return { key: i.key, icon: i.icon, label: badgeLabel(i.label, i.badge) }
        const total = i.children.reduce((n, c) => n + (c.badge ?? 0), 0)
        return {
          key: i.key,
          // A dot on the group header so pending work shows even when closed
          // or when the sidebar is collapsed to icons.
          icon: total ? <Badge dot offset={[-2, 2]}>{i.icon}</Badge> : i.icon,
          label: badgeLabel(i.label, total),
          children: i.children.map(c => ({ key: c.key, icon: c.icon, label: badgeLabel(c.label, c.badge) })),
        }
      })

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
    setMenuQuery('')
    setDrawerOpen(false)
  }

  const pendingTotal = supportUnread + feedbackUnread + benefitsPending + claimsUnread + unbanPending + refundsPending

  const userMenu = {
    items: [
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: isMobile ? `退出登录（${user?.email ?? user?.username ?? '管理员'}）` : '退出登录',
        onClick: async () => {
          await logout()
          navigate('/login')
        },
      },
    ],
  }

  const menuSearch = (!collapsed || isMobile) && (
    <div style={{ padding: '10px 12px 4px' }}>
      <Input
        allowClear
        size="small"
        prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />}
        placeholder="搜索菜单"
        value={menuQuery}
        onChange={e => setMenuQuery(e.target.value)}
        onPressEnter={() => {
          const first = leaves.find(l => l.label.toLowerCase().includes(q) || l.key.toLowerCase().includes(q))
          if (q && first) handleMenuClick({ key: first.key })
        }}
      />
    </div>
  )

  const menu = (
    <Menu
      mode="inline"
      selectedKeys={[selectedKey]}
      openKeys={q ? [] : openKeys}
      onOpenChange={keys => setOpenKeys(isMobile ? keys.slice(-1) : keys)}
      items={menuItems}
      onClick={handleMenuClick}
      style={{ borderRight: 0, paddingBottom: 24 }}
    />
  )

  const brand = (
    <div
      style={{
        height: 56,
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
        padding: collapsed && !isMobile ? 0 : '0 16px',
        borderBottom: `1px solid ${token.colorBorderSecondary}`,
        gap: 10,
        cursor: 'pointer',
      }}
      onClick={() => handleMenuClick({ key: '/' })}
    >
      <UserOutlined style={{ fontSize: 22, color: token.colorPrimary }} />
      {(!collapsed || isMobile) && (
        <Text strong style={{ fontSize: 15, color: token.colorPrimary }}>
          唐人道 Admin
        </Text>
      )}
    </div>
  )

  const siderWidth = collapsed ? 80 : 220

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {isMobile ? (
        <Drawer
          placement="left"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          width={280}
          closable={false}
          styles={{ body: { padding: 0, display: 'flex', flexDirection: 'column' } }}
        >
          {brand}
          {menuSearch}
          <div style={{ flex: 1, overflowY: 'auto' }}>{menu}</div>
        </Drawer>
      ) : (
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          width={220}
          style={{
            background: token.colorBgContainer,
            borderRight: `1px solid ${token.colorBorderSecondary}`,
            position: 'fixed',
            height: '100vh',
            left: 0,
            top: 0,
            zIndex: 100,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {brand}
            {menuSearch}
            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>{menu}</div>
          </div>
        </Sider>
      )}

      <Layout style={{ marginLeft: isMobile ? 0 : siderWidth, transition: 'margin-left 0.2s', minWidth: 0 }}>
        <Header
          style={{
            height: isMobile ? 52 : 64,
            lineHeight: 'normal',
            padding: isMobile ? '0 12px' : '0 24px',
            paddingTop: 'env(safe-area-inset-top)',
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            position: 'sticky',
            top: 0,
            zIndex: 99,
          }}
        >
          <Space size={12} align="center" style={{ minWidth: 0 }}>
            <span
              onClick={() => (isMobile ? setDrawerOpen(true) : setCollapsed(!collapsed))}
              style={{ fontSize: 20, cursor: 'pointer', color: token.colorText, display: 'inline-flex', padding: 4 }}
            >
              {isMobile
                ? <Badge dot={pendingTotal > 0}><MenuUnfoldOutlined style={{ fontSize: 20 }} /></Badge>
                : collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            </span>
            {isMobile && (
              <Text strong style={{ fontSize: 15, display: 'block', maxWidth: '45vw' }} ellipsis>
                {leaves.find(l => l.key === selectedKey)?.label ?? '唐人道 Admin'}
              </Text>
            )}
          </Space>

          <Space size={isMobile ? 10 : 16}>
            <Tooltip title={supportOnline ? '当前对客服上线 — 用户可见“客服在线”' : '当前离线 — 用户看到“客服不在线”'}>
              <Space size={6}>
                <Badge status={supportOnline ? 'success' : 'default'} />
                {!isMobile && (
                  <Text style={{ fontSize: 13, color: supportOnline ? '#52c41a' : token.colorTextSecondary }}>
                    {supportOnline ? '客服在线' : '客服离线'}
                  </Text>
                )}
                <Switch
                  size="small"
                  checked={supportOnline}
                  loading={supportOnlineLoading}
                  onChange={toggleSupportOnline}
                />
              </Space>
            </Tooltip>

            <Dropdown menu={userMenu} trigger={['click']}>
              <Space style={{ cursor: 'pointer' }}>
                <Avatar
                  size="small"
                  icon={<UserOutlined />}
                  src={user?.avatar}
                  style={{ background: token.colorPrimary }}
                />
                {!isMobile && <Text>{user?.email ?? user?.username ?? '管理员'}</Text>}
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content style={{ padding: isMobile ? 12 : 24, background: token.colorBgLayout, minWidth: 0 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
