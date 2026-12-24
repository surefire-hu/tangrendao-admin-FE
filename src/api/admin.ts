import { apiClient } from './client'
import type {
  DashboardStats,
  DailyVisitorsPoint,
  DashboardPeriod,
  RevenueStats,
  RevenueTransaction,
  AdminUser,
  UserOperationStats,
  PaginatedResponse,
  BannerAd,
  BannerAdCreate,
  AdProduct,
  AdCard,
  AdCardCreate,
  SplashAd,
  SplashAdCreate,
  SplashAdConfig,
  ClassifiedItem,
  JobPost,
  JobSeek,
  Listing,
  PublicationStats,
  PublicationType,
  ForumPost,
  ForumPostStats,
  ForumKind,
  LeaderboardContentType,
  LeaderboardResponse,
  LeaderboardSort,
  AdminActivityLogList,
  BroadcastPayload,
  BroadcastResult,
  CurrencyStats,
  CurrencyMovement,
  CurrencyMovementsResponse,
  CurrencyMovementsRange,
  CandyPackage,
  CandyPackageInput,
  NavCategory,
  NavCategoryInput,
  NavGroupInput,
  NavSectionInput,
  NavItemInput,
  ClassifiedSubcategory,
  ClassifiedSubcategoryInput,
  ClassifiedSubType,
  ClassifiedSubTypeInput,
  ClassifiedCategoryRoot,
  ListingClaim,
  ListingClaimStatus,
  UnbanRequest,
  UnbanRequestStatus,
  AdminContentType,
  AdminUserContentItem,
  AdminNewsArticle,
  AdminNewsArticleInput,
  Cosmetic,
  CosmeticCreate,
  AdminEvent,
  AdminEventCreate,
  EventPrize,
  EventPrizeCreate,
  ClientConfig,
  XindongCircle,
  XindongCircleInput,
  XindongCircleRequest,
  XindongPhoto,
  XindongReport,
  XindongConfig,
  OrderingStoreAdmin,
  MiniApp,
  MiniAppInput,
  PatenteReportedQuestion,
} from '../types'

// Circle payloads go as multipart only when a cover file is attached — the
// plain switch toggles (is_active / is_default) stay JSON.
function xindongCircleBody(data: XindongCircleInput) {
  if (!(data.cover_image instanceof File)) return [data] as const
  const form = new FormData()
  Object.entries(data).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, v instanceof File ? v : String(v))
  })
  return [form, { headers: { 'Content-Type': 'multipart/form-data' } }] as const
}

// 小程序 payloads: multipart when an icon / zip is attached, JSON otherwise.
function miniAppBody(data: MiniAppInput) {
  if (!(data.icon instanceof File) && !(data.bundle instanceof File)) return [data] as const
  const form = new FormData()
  Object.entries(data).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, v instanceof File ? v : String(v))
  })
  return [form, { headers: { 'Content-Type': 'multipart/form-data' } }] as const
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export const adminApi = {
  getStats: (period?: DashboardPeriod) =>
    apiClient.get<DashboardStats>('/admin/stats/', { params: { period } }),
  getRevenueStats: (period?: DashboardPeriod) =>
    apiClient.get<RevenueStats>('/admin/revenue/stats/', { params: { period } }),
  // Approximate — see the backend view's own docstring for how registered
  // vs guest presence is each tracked without any client-fe changes.
  // Distinct people who opened the app per day, bots/crawlers excluded.
  getDailyVisitors: (days = 30) =>
    apiClient.get<{ today: DailyVisitorsPoint; series: DailyVisitorsPoint[] }>(
      '/admin/analytics/daily-visitors/', { params: { days } }),
  getOnlineUsersCount: () =>
    apiClient.get<{
      count: number
      registered_count: number
      guest_count: number
      threshold_minutes: number
    }>('/admin/online-users-count/'),
  getRevenueTransactions: (params: {
    period?: DashboardPeriod
    currency?: string
    provider?: 'wechat' | 'alipay' | 'apple'
    page?: number
    page_size?: number
  }) =>
    apiClient.get<PaginatedResponse<RevenueTransaction>>('/admin/revenue/transactions/', { params }),

  // ── Users ────────────────────────────────────────────────────────────────
  getUsers: (params?: {
    page?: number
    page_size?: number
    role?: string
    search?: string
    country?: string
    is_active?: boolean
    is_registered?: boolean
    is_bot?: boolean
    gender?: 'male' | 'female'
    ordering?: string
  }) => apiClient.get<PaginatedResponse<AdminUser>>('/admin/users/', { params }),

  getUserCounts: (params?: { search?: string; country?: string; role?: string }) =>
    apiClient.get<{ real: number; bot: number; guest: number }>('/admin/users/counts/', { params }),

  getUser: (id: string) => apiClient.get<AdminUser>(`/admin/users/${id}/`),

  getUserStats: (id: string) =>
    apiClient.get<UserOperationStats>(`/admin/users/${id}/stats/`),

  updateUser: (id: string, data: Partial<AdminUser> & { moderator_roles?: string[] }) =>
    apiClient.patch<AdminUser>(`/admin/users/${id}/`, data),

  createUser: (data: {
    email?: string
    username?: string
    password?: string
    first_name?: string
    last_name?: string
    role?: string
    is_bot?: boolean
    gender?: 'male' | 'female' | null
    country?: string
    avatar?: File | null
  }) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') return
      if (v instanceof File) fd.append(k, v)
      else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false')
      else fd.append(k, String(v))
    })
    return apiClient.post<AdminUser>('/admin/users/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  bulkCreateBots: (data: {
    count: number
    female_ratio: number
    source_weights: { anime: number; wangtu: number; animals: number; environments: number }
    country?: string
  }) =>
    apiClient.post<{ created: number; skipped: number; sample: AdminUser[] }>(
      '/admin/users/bulk-create-bots/',
      data,
      { timeout: 600_000 },
    ),

  // ── Advertisements ────────────────────────────────────────────────────────
  getAds: (params?: { page?: number; is_active?: boolean; position?: string; country?: string }) =>
    apiClient.get<PaginatedResponse<BannerAd>>('/ads/banners/admin/', { params }),

  getAd: (id: string) => apiClient.get<BannerAd>(`/ads/banners/admin/${id}/`),

  createAd: (data: BannerAdCreate) => {
    const form = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) form.append(k, v as string | Blob)
    })
    return apiClient.post<BannerAd>('/ads/banners/admin/', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  updateAd: (id: string, data: Partial<BannerAdCreate> & { image?: File }) => {
    const form = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) form.append(k, v as string | Blob)
    })
    return apiClient.patch<BannerAd>(`/ads/banners/admin/${id}/`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  deleteAd: (id: string) => apiClient.delete(`/ads/banners/admin/${id}/`),

  searchProducts: (params: { type: string; q?: string; country?: string; page?: number; page_size?: number }) =>
    apiClient.get<{ count: number; has_next: boolean; page: number; results: AdProduct[] }>('/ads/products/', { params }),

  // ── Splash (interstitial / 开屏广告) ──────────────────────────────────────
  getSplashAds: (params?: { page?: number; is_active?: boolean; country?: string }) =>
    apiClient.get<PaginatedResponse<SplashAd>>('/ads/splash/admin/', { params }),

  getSplashAd: (id: string) => apiClient.get<SplashAd>(`/ads/splash/admin/${id}/`),

  createSplashAd: (data: SplashAdCreate) => {
    const form = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) form.append(k, v as string | Blob)
    })
    return apiClient.post<SplashAd>('/ads/splash/admin/', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  updateSplashAd: (id: string, data: Partial<SplashAdCreate> & { image?: File }) => {
    const form = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) form.append(k, v as string | Blob)
    })
    return apiClient.patch<SplashAd>(`/ads/splash/admin/${id}/`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  deleteSplashAd: (id: string) => apiClient.delete(`/ads/splash/admin/${id}/`),

  getSplashConfig: () =>
    apiClient.get<SplashAdConfig>('/ads/splash/admin/config/'),

  updateSplashConfig: (data: SplashAdConfig) =>
    apiClient.patch<SplashAdConfig>('/ads/splash/admin/config/', data),

  // ── AdCards (Advertisement) ───────────────────────────────────────────────
  getAdCards: (params?: { page?: number; country?: string; is_active?: boolean }) =>
    apiClient.get<{ count: number; next: boolean; results: AdCard[] }>('/adcards/admin/', { params }),

  getAdCard: (id: string) =>
    apiClient.get<AdCard>(`/adcards/admin/${id}/`),

  createAdCard: (data: AdCardCreate) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (k === 'tags') fd.append(k, JSON.stringify(v))
      else if (v instanceof File) fd.append(k, v)
      else fd.append(k, String(v))
    })
    return apiClient.post<AdCard>('/adcards/admin/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  updateAdCard: (id: string, data: Partial<AdCardCreate>) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (k === 'tags') fd.append(k, JSON.stringify(v))
      else if (v instanceof File) fd.append(k, v)
      else fd.append(k, String(v))
    })
    return apiClient.patch<AdCard>(`/adcards/admin/${id}/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  deleteAdCard: (id: string) =>
    apiClient.delete(`/adcards/admin/${id}/`),

  uploadAdCardThumbnail: (file: File) => {
    const fd = new FormData()
    fd.append('thumbnail', file)
    return apiClient.post<{ url: string }>('/adcards/upload-thumbnail/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  searchAdCardProducts: (params: { type: string; q?: string; country?: string; page?: number; page_size?: number }) =>
    apiClient.get<{ count: number; has_next: boolean; page: number; results: AdProduct[] }>('/adcards/products/', { params }),

  // ── Publications – Classifieds ────────────────────────────────────────────
  getClassifieds: (params?: {
    page?: number
    page_size?: number
    category?: string
    status?: string
    search?: string
    ordering?: string
  }) => apiClient.get<PaginatedResponse<ClassifiedItem>>('/classifieds/items/', { params }),

  getClassified: (id: string) => apiClient.get<ClassifiedItem>(`/classifieds/items/${id}/`),

  // ── Publications – Jobs ───────────────────────────────────────────────────
  getJobPosts: (params?: { page?: number; status?: string; search?: string; ordering?: string }) =>
    apiClient.get<PaginatedResponse<JobPost>>('/jobs/posts/', { params }),

  getJobSeeks: (params?: { page?: number; status?: string; search?: string; ordering?: string }) =>
    apiClient.get<PaginatedResponse<JobSeek>>('/jobs/seeks/', { params }),

  // ── Publications – Listings (restaurants etc.) ────────────────────────────
  getListings: (params?: {
    page?: number
    page_size?: number
    status?: string
    search?: string
    ordering?: string
  }) => apiClient.get<PaginatedResponse<Listing>>('/listings/', { params }),

  // ── Publication Stats ─────────────────────────────────────────────────────
  getPublicationStats: (type: PublicationType, id: string) =>
    apiClient.get<PublicationStats>(`/admin/publications/${type}/${id}/stats/`),

  // ── Publication moderation ────────────────────────────────────────────────
  // Who posted each row (and whether it's a bot) — the public list endpoints
  // the publication pages read from don't expose that.
  getContentAuthors: (type: PublicationType, ids: string[]) =>
    apiClient.get<Record<string, { author_id: string | null; author_name: string | null; is_bot: boolean }>>(
      '/admin/content/authors/', { params: { type, ids: ids.join(',') } }),

  approvePublication: (type: PublicationType, id: string) =>
    apiClient.post(`/admin/publications/${type}/${id}/approve/`),

  rejectPublication: (type: PublicationType, id: string, reason?: string) =>
    apiClient.post(`/admin/publications/${type}/${id}/reject/`, { reason }),

  setPublicationPending: (type: PublicationType, id: string) =>
    apiClient.post(`/admin/publications/${type}/${id}/pending/`),

  deletePublication: (type: PublicationType, id: string) =>
    apiClient.post(`/admin/publications/${type}/${id}/delete/`),

  updatePublicationClassification: (
    type: PublicationType,
    id: string,
    payload: {
      category_id?: string | null
      business_type_ids?: string[]
      cuisine_types?: string[]
      industry_id?: string | null
      job_type_ids?: string[]
      subcategory?: string
      sub_type?: string
    },
  ) =>
    apiClient.patch(`/admin/publications/${type}/${id}/classification/`, payload),

  // Options for the classification editor
  getMerchantCategories: () =>
    apiClient.get<Array<{ id: string; name: string; types: Array<{ id: string; name: string }> }>>(
      '/merchants/categories/',
    ),

  // /jobs/industries/ is paginated by DRF default; unwrap to plain array.
  getJobIndustries: async () => {
    const r = await apiClient.get<
      | Array<{ id: string; name: string }>
      | { results: Array<{ id: string; name: string }> }
    >('/jobs/industries/', { params: { page_size: 1000 } })
    const data = Array.isArray(r.data) ? r.data : (r.data?.results ?? [])
    return { ...r, data }
  },

  getJobTypesForIndustry: (industryId: string) =>
    apiClient.get<Array<{ id: string; name: string }>>(`/jobs/industries/${industryId}/job_types/`),

  // Canonical classifieds taxonomy backed by the navigation tree
  // (housing/market/local_service ServiceSection + ServiceItem).
  getClassifiedTaxonomy: () =>
    apiClient.get<Record<
      'housing' | 'market' | 'local_service',
      Array<{ id: number; name: string; sub_types: Array<{ id: number; name: string }> }>
    >>('/classifieds/taxonomy/'),

  // ── Forum (posts + videos) ────────────────────────────────────────────────
  getForumPosts: (params?: {
    page?: number
    page_size?: number
    kind?: ForumKind
    post_type?: 'text' | 'photo' | 'video'
    status?: string
    country?: string
    category?: string
    search?: string
    author?: 'bot' | 'real'
  }) => apiClient.get<{ count: number; results: ForumPost[] }>('/admin/forum/posts/', { params }),

  getForumPostStats: (id: string) =>
    apiClient.get<ForumPostStats>(`/admin/forum/posts/${id}/stats/`),

  approveForumPost: (id: string) =>
    apiClient.post(`/admin/forum/posts/${id}/approve/`),

  rejectForumPost: (id: string, reason?: string) =>
    apiClient.post(`/admin/forum/posts/${id}/reject/`, { reason }),

  setForumPostPending: (id: string) =>
    apiClient.post(`/admin/forum/posts/${id}/pending/`),

  deleteForumPost: (id: string) =>
    apiClient.post(`/admin/forum/posts/${id}/delete/`),

  // ── Content leaderboard ────────────────────────────────────────────────────
  getLeaderboard: (params: {
    content_type: LeaderboardContentType
    days?: number
    sort?: LeaderboardSort
    search?: string
    page?: number
    page_size?: number
  }) => apiClient.get<LeaderboardResponse>('/admin/leaderboard/', { params }),

  // ── Activity Log (solo superadmin) ────────────────────────────────────────
  getActivityLog: (params?: {
    page?: number
    page_size?: number
    action?: string
    admin_id?: string
    date_from?: string
    date_to?: string
  }) => apiClient.get<AdminActivityLogList>('/admin/activity-log/', { params }),

  getActivityLogExportUrl: (params?: {
    action?: string
    date_from?: string
    date_to?: string
  }) => {
    const base = apiClient.defaults.baseURL ?? ''
    const qs = new URLSearchParams()
    if (params?.action) qs.set('action', params.action)
    if (params?.date_from) qs.set('date_from', params.date_from)
    if (params?.date_to) qs.set('date_to', params.date_to)
    return `${base}/admin/activity-log/export/${qs.toString() ? '?' + qs.toString() : ''}`
  },

  // ── Currency ──────────────────────────────────────────────────────────────────
  topupCurrency: (userId: string, data: { candy_amount: number; coin_amount: number; note?: string }) =>
    apiClient.post<{ ok: boolean; new_candy: number; new_coin: number }>(
      `/admin/users/${userId}/topup/`, data
    ),

  getCurrencyStats: () =>
    apiClient.get<CurrencyStats>('/admin/currency/stats/'),

  getCurrencyMovements: (params: { range: CurrencyMovementsRange; page?: number; page_size?: number }) =>
    apiClient.get<CurrencyMovementsResponse>('/admin/currency/movements/', { params }),

  // ── Candy packages (admin CRUD) ───────────────────────────────────────────
  listCandyPackages: (params?: { currency?: string; platform?: string }) =>
    apiClient.get<CandyPackage[]>('/admin/payments/packages/', { params }),

  createCandyPackage: (data: CandyPackageInput) =>
    apiClient.post<CandyPackage>('/admin/payments/packages/', data),

  updateCandyPackage: (id: number, data: Partial<CandyPackageInput>) =>
    apiClient.patch<CandyPackage>(`/admin/payments/packages/${id}/`, data),

  deleteCandyPackage: (id: number) =>
    apiClient.delete<void>(`/admin/payments/packages/${id}/`),

  // ── Service Navigation (admin CRUD) ───────────────────────────────────────
  getNavigation: () =>
    apiClient.get<NavCategory[]>('/admin/services/navigation/'),

  createNavCategory: (data: NavCategoryInput) =>
    apiClient.post<NavCategory>('/admin/services/categories/', data),
  updateNavCategory: (id: number, data: Partial<NavCategoryInput>) =>
    apiClient.patch<NavCategory>(`/admin/services/categories/${id}/`, data),
  deleteNavCategory: (id: number) =>
    apiClient.delete<void>(`/admin/services/categories/${id}/`),

  createNavGroup: (data: NavGroupInput) =>
    apiClient.post(`/admin/services/groups/`, data),
  updateNavGroup: (id: number, data: Partial<Omit<NavGroupInput, 'category'>>) =>
    apiClient.patch(`/admin/services/groups/${id}/`, data),
  deleteNavGroup: (id: number) =>
    apiClient.delete<void>(`/admin/services/groups/${id}/`),

  createNavSection: (data: NavSectionInput) =>
    apiClient.post(`/admin/services/sections/`, data),
  updateNavSection: (id: number, data: Partial<Omit<NavSectionInput, 'category'>>) =>
    apiClient.patch(`/admin/services/sections/${id}/`, data),
  deleteNavSection: (id: number) =>
    apiClient.delete<void>(`/admin/services/sections/${id}/`),

  createNavItem: (data: NavItemInput) =>
    apiClient.post(`/admin/services/items/`, data),
  updateNavItem: (id: number, data: Partial<Omit<NavItemInput, 'section'>>) =>
    apiClient.patch(`/admin/services/items/${id}/`, data),
  deleteNavItem: (id: number) =>
    apiClient.delete<void>(`/admin/services/items/${id}/`),

  // ── Classifieds taxonomy (housing / market / local_service) ──────────────
  getClassifiedSubcategories: (params?: { category?: ClassifiedCategoryRoot }) =>
    apiClient.get<ClassifiedSubcategory[]>('/admin/classifieds/subcategories/', { params }),
  createClassifiedSubcategory: (data: ClassifiedSubcategoryInput) =>
    apiClient.post<ClassifiedSubcategory>('/admin/classifieds/subcategories/', data),
  updateClassifiedSubcategory: (id: number, data: Partial<Omit<ClassifiedSubcategoryInput, 'category'>>) =>
    apiClient.patch<ClassifiedSubcategory>(`/admin/classifieds/subcategories/${id}/`, data),
  deleteClassifiedSubcategory: (id: number) =>
    apiClient.delete<void>(`/admin/classifieds/subcategories/${id}/`),

  createClassifiedSubType: (data: ClassifiedSubTypeInput) =>
    apiClient.post<ClassifiedSubType>('/admin/classifieds/sub-types/', data),
  updateClassifiedSubType: (id: number, data: Partial<Omit<ClassifiedSubTypeInput, 'subcategory'>>) =>
    apiClient.patch<ClassifiedSubType>(`/admin/classifieds/sub-types/${id}/`, data),
  deleteClassifiedSubType: (id: number) =>
    apiClient.delete<void>(`/admin/classifieds/sub-types/${id}/`),

  // ── Listing Claims ────────────────────────────────────────────────────────
  getListingClaims: (params?: { page?: number; page_size?: number; status?: ListingClaimStatus }) =>
    apiClient.get<PaginatedResponse<ListingClaim>>('/admin/listing-claims/', { params }),

  getListingClaimsUnreadCount: () =>
    apiClient.get<{ count: number }>('/admin/listing-claims/unread-count/'),

  matchListingClaim: (id: string) =>
    apiClient.post<ListingClaim>(`/admin/listing-claims/${id}/match/`),

  rejectListingClaim: (id: string, reason?: string) =>
    apiClient.post<ListingClaim>(`/admin/listing-claims/${id}/reject/`, { reason }),

  // Direct owner assign/transfer — admin-side 认领, no claim request needed.
  assignListingOwner: (listingId: string, userId: string) =>
    apiClient.post<{
      ok: boolean
      listing_id: string
      merchant_id: string
      owner_id: string
      owner_name: string
      owner_email: string | null
    }>(`/admin/listings/${listingId}/assign-owner/`, { user_id: userId }),

  // ── Broadcast ─────────────────────────────────────────────────────────────
  // ── Ban / Unban appeals ──────────────────────────────────────────────────
  banUser: (id: string, ban_reason: string) =>
    apiClient.patch<AdminUser>(`/admin/users/${id}/`, { is_active: false, ban_reason }),

  unbanUser: (id: string) =>
    apiClient.patch<AdminUser>(`/admin/users/${id}/`, { is_active: true }),

  getUnbanRequests: (params?: {
    status?: UnbanRequestStatus | 'all'
    page?: number
    page_size?: number
  }) => apiClient.get<PaginatedResponse<UnbanRequest>>('/admin/unban-requests/', { params }),

  resolveUnbanRequest: (id: string, action: 'approve' | 'reject', admin_response: string) =>
    apiClient.post<UnbanRequest>(`/admin/unban-requests/${id}/${action}/`, { admin_response }),

  // ── Per-user content moderation ──────────────────────────────────────────
  getUserContent: (userId: string, type: AdminContentType, params?: { page?: number; page_size?: number }) =>
    apiClient.get<PaginatedResponse<AdminUserContentItem>>(
      `/admin/users/${userId}/content/`,
      { params: { ...params, type } },
    ),

  setContentHidden: (type: AdminContentType, id: string, hide: boolean) =>
    apiClient.post<{ hidden: boolean }>(`/admin/content/${type}/${id}/hide/`, { hide }),

  // ── News (admin CRUD) ────────────────────────────────────────────────────
  getNewsArticles: (params?: {
    country?: string
    is_published?: boolean
    author?: string
    search?: string
    page?: number
    page_size?: number
  }) => apiClient.get<PaginatedResponse<AdminNewsArticle>>('/admin/news/', { params }),

  getNewsArticle: (id: string) =>
    apiClient.get<AdminNewsArticle>(`/admin/news/${id}/`),

  createNewsArticle: (data: AdminNewsArticleInput) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (v instanceof File) fd.append(k, v)
      else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false')
      else fd.append(k, String(v))
    })
    return apiClient.post<AdminNewsArticle>('/admin/news/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  updateNewsArticle: (id: string, data: Partial<AdminNewsArticleInput>) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (v instanceof File) fd.append(k, v)
      else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false')
      else fd.append(k, String(v))
    })
    return apiClient.patch<AdminNewsArticle>(`/admin/news/${id}/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  deleteNewsArticle: (id: string) =>
    apiClient.delete<void>(`/admin/news/${id}/`),

  sendBroadcast: (data: BroadcastPayload) => {
    const form = new FormData()
    form.append('title', data.title)
    form.append('body', data.body)
    if (data.target_role) form.append('target_role', data.target_role)
    if (data.target_country) form.append('target_country', data.target_country)
    if (data.image) form.append('image', data.image)
    return apiClient.post<BroadcastResult>('/admin/broadcast/', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  // ── Cosmetics (头像框/背景) ──────────────────────────────────────────────────
  getCosmetics: (params?: { page?: number; page_size?: number; kind?: string; is_active?: boolean }) =>
    apiClient.get<PaginatedResponse<Cosmetic>>('/cosmetics/admin/', { params }),

  getCosmetic: (id: string) => apiClient.get<Cosmetic>(`/cosmetics/admin/${id}/`),

  createCosmetic: (data: CosmeticCreate) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (v instanceof File) fd.append(k, v)
      else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false')
      else fd.append(k, String(v))
    })
    return apiClient.post<Cosmetic>('/cosmetics/admin/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  updateCosmetic: (id: string, data: Partial<CosmeticCreate>) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (v instanceof File) fd.append(k, v)
      else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false')
      else fd.append(k, String(v))
    })
    return apiClient.patch<Cosmetic>(`/cosmetics/admin/${id}/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  deleteCosmetic: (id: string) => apiClient.delete<void>(`/cosmetics/admin/${id}/`),

  // ── Events (活动 / 抽奖) ──────────────────────────────────────────────────────
  getEvents: (params?: { page?: number; is_active?: boolean }) =>
    apiClient.get<PaginatedResponse<AdminEvent>>('/events/admin/', { params }),

  getEvent: (id: string) => apiClient.get<AdminEvent>(`/events/admin/${id}/`),

  createEvent: (data: AdminEventCreate) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (v instanceof File) fd.append(k, v)
      else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false')
      else fd.append(k, String(v))
    })
    return apiClient.post<AdminEvent>('/events/admin/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  updateEvent: (id: string, data: Partial<AdminEventCreate>) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (v instanceof File) fd.append(k, v)
      else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false')
      else fd.append(k, String(v))
    })
    return apiClient.patch<AdminEvent>(`/events/admin/${id}/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  deleteEvent: (id: string) => apiClient.delete<void>(`/events/admin/${id}/`),

  getEventPrizes: (eventId: string) =>
    apiClient.get<{ results: EventPrize[] }>(`/events/admin/${eventId}/prizes/`),

  createEventPrize: (eventId: string, data: EventPrizeCreate) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (v instanceof File) fd.append(k, v)
      else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false')
      else fd.append(k, String(v))
    })
    return apiClient.post<EventPrize>(`/events/admin/${eventId}/prizes/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  updateEventPrize: (id: string, data: Partial<EventPrizeCreate>) => {
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => {
      if (v === undefined || v === null) return
      if (v instanceof File) fd.append(k, v)
      else if (typeof v === 'boolean') fd.append(k, v ? 'true' : 'false')
      else fd.append(k, String(v))
    })
    return apiClient.patch<EventPrize>(`/events/admin/prizes/${id}/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  deleteEventPrize: (id: string) => apiClient.delete<void>(`/events/admin/prizes/${id}/`),

  // ── Client config (feature flags + app-update prompt) ─────────────────────
  getClientConfig: () => apiClient.get<ClientConfig>('/admin/client-config/'),
  updateClientConfig: (data: Partial<ClientConfig>) =>
    apiClient.patch<ClientConfig>('/admin/client-config/', data),

  // ── 心动信号 ────────────────────────────────────────────────────────────────
  getPatenteReports: (q?: string) =>
    apiClient.get<{ results: PatenteReportedQuestion[]; pending_ai: number }>('/patente/admin/reports/', { params: q ? { q } : {} }),
  updatePatenteQuestion: (id: string, data: { text_zh?: string; explanation_zh?: string; reset_reports?: boolean; regenerate?: boolean }) =>
    apiClient.patch<PatenteReportedQuestion>(`/patente/admin/questions/${id}/`, data),

  getMiniApps: () => apiClient.get<MiniApp[]>('/miniapps/admin/'),
  createMiniApp: (data: MiniAppInput) => apiClient.post<MiniApp>('/miniapps/admin/', ...miniAppBody(data)),
  updateMiniApp: (id: number, data: MiniAppInput) => apiClient.patch<MiniApp>(`/miniapps/admin/${id}/`, ...miniAppBody(data)),
  deleteMiniApp: (id: number) => apiClient.delete<void>(`/miniapps/admin/${id}/`),
  reorderMiniApps: (ids: number[]) => apiClient.post<MiniApp[]>('/miniapps/admin/reorder/', { ids }),

  getXindongCircles: () => apiClient.get<XindongCircle[]>('/xindong/admin/circles/'),
  getXindongCircle: (id: number) => apiClient.get<XindongCircle>(`/xindong/admin/circles/${id}/`),
  createXindongCircle: (data: XindongCircleInput) =>
    apiClient.post<XindongCircle>('/xindong/admin/circles/', ...xindongCircleBody(data)),
  updateXindongCircle: (id: number, data: XindongCircleInput) =>
    apiClient.patch<XindongCircle>(`/xindong/admin/circles/${id}/`, ...xindongCircleBody(data)),
  deleteXindongCircle: (id: number) => apiClient.delete<void>(`/xindong/admin/circles/${id}/`),

  getXindongCircleRequests: (status?: string) =>
    apiClient.get<XindongCircleRequest[]>('/xindong/admin/circle-requests/', { params: status ? { status } : {} }),
  approveXindongCircleRequest: (id: string, data: { name: string; description: string; icon: string; cover_image: File }) =>
    apiClient.post<XindongCircleRequest>(`/xindong/admin/circle-requests/${id}/approve/`, ...xindongCircleBody(data)),
  rejectXindongCircleRequest: (id: string, admin_response: string) =>
    apiClient.post<XindongCircleRequest>(`/xindong/admin/circle-requests/${id}/reject/`, { admin_response }),

  getXindongPhotos: (status = 'pending') =>
    apiClient.get<XindongPhoto[]>('/xindong/admin/photos/', { params: { status } }),
  approveXindongPhoto: (id: string) =>
    apiClient.post<XindongPhoto>(`/xindong/admin/photos/${id}/approve/`),
  rejectXindongPhoto: (id: string, rejection_reason: string) =>
    apiClient.post<XindongPhoto>(`/xindong/admin/photos/${id}/reject/`, { rejection_reason }),

  getXindongReports: (resolved?: boolean) =>
    apiClient.get<XindongReport[]>('/xindong/admin/reports/', { params: resolved === undefined ? {} : { resolved } }),
  resolveXindongReport: (id: string) =>
    apiClient.post<XindongReport>(`/xindong/admin/reports/${id}/resolve/`),

  getOrderingStore: (listingId: string) =>
    apiClient.get<{ store: OrderingStoreAdmin | null }>(`/ordering/admin/listings/${listingId}/`),
  updateOrderingStore: (listingId: string, data: { is_enabled: boolean }) =>
    apiClient.patch<{ store: OrderingStoreAdmin | null }>(`/ordering/admin/listings/${listingId}/`, data),
  issueOrderingCredentials: (listingId: string) =>
    apiClient.post<{ store: OrderingStoreAdmin; password: string }>(`/ordering/admin/listings/${listingId}/credentials/`),

  getXindongConfig: () => apiClient.get<XindongConfig>('/xindong/admin/config/'),
  updateXindongConfig: (data: Partial<XindongConfig>) =>
    apiClient.patch<XindongConfig>('/xindong/admin/config/', data),
}
