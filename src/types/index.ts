// ── Auth ──────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  access: string
  refresh: string
}

export interface AuthUser {
  id: string
  email: string
  username: string | null
  role: 'user' | 'merchant' | 'moderator' | 'admin'
  is_staff: boolean
  is_superuser: boolean
  is_registered: boolean
  avatar: string | null
  created_at: string
}

// ── Pagination ────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

// ── Admin Stats ───────────────────────────────────────────────────────────────

export type DashboardPeriod = 'day' | 'week' | 'month' | '6month' | 'year' | 'max'

export interface AdTypeStats {
  active_count: number
  impressions: number
  clicks: number
  ctr: number
}

export interface DashboardStats {
  period: DashboardPeriod
  users_total: number
  users_new: number
  guests_total: number
  listings_pending: number
  listings_total: number
  jobs_new: number
  seeks_new: number
  classifieds_new: number
  convs_new: number
  messages_new: number
  phone_clicks_new: number
  searches_new: number
  dwell?: DwellStats
  ads: {
    card: AdTypeStats
    banner: AdTypeStats
    splash: AdTypeStats
  }
}

export interface RevenueByProvider {
  provider: 'wechat' | 'alipay' | 'apple'
  amount: number
  orders: number
}

export interface RevenueByPlatform {
  platform: 'default' | 'ios'
  amount: number
  orders: number
}

export interface RevenueByCurrency {
  currency: string
  amount: number
  orders: number
}

export interface RevenueSeriesPoint {
  bucket: string
  amount: number
  orders: number
}

export interface RevenueStats {
  period: DashboardPeriod
  currency: string
  total_amount: number
  total_orders: number
  by_provider: RevenueByProvider[]
  by_platform: RevenueByPlatform[]
  by_currency: RevenueByCurrency[]
  series: RevenueSeriesPoint[]
}

export interface RevenueTransactionUser {
  id: string
  display: string
  tangren_id: string | null
  avatar: string | null
}

export interface RevenueTransaction {
  id: string
  user: RevenueTransactionUser
  amount: number
  currency: string
  candy_amount: number
  provider: 'wechat' | 'alipay' | 'apple'
  platform: 'default' | 'ios'
  paid_at: string | null
}

export interface DailyDataPoint {
  date: string
  count: number
}

export interface DailyVisitorsPoint extends DailyDataPoint {
  registered: number
  guest: number
}

export interface MonthlyDataPoint {
  month: string
  count: number
}

// ── Users ─────────────────────────────────────────────────────────────────────

export type ModeratorContentType =
  | 'listing' | 'job_post' | 'job_seek' | 'housing' | 'market' | 'local_service' | 'forum'

export const MODERATOR_CONTENT_LABELS: Record<ModeratorContentType, string> = {
  listing:       '商家/餐厅',
  job_post:      '招聘帖子',
  job_seek:      '求职帖子',
  housing:       '房源',
  market:        '买卖信息',
  local_service: '本地服务',
  forum:         '论坛帖子',
}

export type Gender = 'male' | 'female'

export interface AdminUser {
  id: string
  email: string | null
  username: string | null
  tangren_id?: string | null
  first_name: string
  last_name: string
  role: 'user' | 'merchant' | 'moderator' | 'admin'
  is_active: boolean
  is_registered: boolean
  is_staff: boolean
  is_superuser: boolean
  is_journalist: boolean
  is_content_creator: boolean
  is_xindong_tester: boolean
  is_bot: boolean
  gender: Gender | null
  moderator_roles: ModeratorContentType[]
  country: string
  created_at: string
  last_login: string | null
  last_active_at: string | null
  is_online: boolean
  avatar: string | null
  // Virtual currency
  candy?: number
  coin?: number
  // Aggregated stats
  events_count?: number
  events_today?: number
  events_this_month?: number
  // Ban metadata
  ban_reason?: string
  banned_at?: string | null
}

// ── Unban appeals ────────────────────────────────────────────────────────────

export type UnbanRequestStatus = 'pending' | 'approved' | 'rejected'

export interface UnbanRequest {
  id: string
  status: UnbanRequestStatus
  message: string
  contact_email: string
  admin_response: string
  created_at: string
  reviewed_at: string | null
  reviewed_by: { id: string; username: string } | null
  user: {
    id: string
    email: string | null
    username: string | null
    avatar: string | null
    is_active: boolean
    ban_reason: string
    banned_at: string | null
  }
}

// ── Per-user content listing (admin moderation) ──────────────────────────────

export type AdminContentType =
  | 'forum_post' | 'forum_video' | 'news'
  | 'market' | 'housing' | 'local_service'
  | 'job_post' | 'job_seek' | 'listing'

export interface AdminUserContentItem {
  id: string
  title: string
  created_at: string | null
  cover: string
  visible: boolean
  status: string | null
  type: AdminContentType
}

// ── News admin ───────────────────────────────────────────────────────────────

export interface AdminNewsArticle {
  id: string
  slug: string
  title: string
  summary: string
  content_html: string
  cover_image: string
  country: string
  is_original: boolean
  source: string
  is_published: boolean
  published_at: string | null
  view_count: number
  boosted_view_count: number
  comment_count: number
  created_at: string | null
  author: { id: string; username: string; avatar: string | null } | null
}

export interface AdminNewsArticleInput {
  title: string
  summary?: string
  content_html?: string
  country?: string
  is_original?: boolean
  source?: string
  is_published?: boolean
  cover_image?: File | null
}

/** Time on detail pages (each visit capped at 30 min). */
export interface DwellStats {
  visits: number
  total_seconds: number
  avg_seconds: number | null
}

export interface UserOperationStats {
  daily: DailyDataPoint[]
  monthly: MonthlyDataPoint[]
  total_events: number
  breakdown: Record<string, number>
  dwell?: DwellStats
}

// ── Advertisements ────────────────────────────────────────────────────────────

export type AdPosition =
  | 'any' | 'services' | 'job_detail' | 'restaurant_detail'
  | 'exchange' | 'permesso' | 'forum' | 'forum_detail'
  | 'passport' | 'local_service_detail' | 'housing_detail' | 'market_detail'
  | 'huangli' | 'fiscal_code' | 'vehicle_check' | 'deals'

export type AdCardPosition =
  | 'any' | 'forum' | 'listing' | 'housing'
  | 'local_service' | 'market' | 'job'

export type AdCountry = 'ALL' | 'IT' | 'DE' | 'FR' | 'ES' | 'GB' | 'PT' | 'NL' | 'BE' | 'CH' | 'AT'

export interface BannerAd {
  id: string
  image: string | null
  image_url: string | null
  title: string
  subtitle: string
  tags: string[]
  city: string
  link_url: string
  linked_content_type: string
  linked_content_subtype: string
  linked_content_id: string
  country: AdCountry
  position: AdPosition
  is_active: boolean
  priority: number
  display_probability: number
  start_date: string | null
  end_date: string | null
  created_at: string
  impressions: number
  clicks: number
  ctr?: number
}

export interface BannerAdCreate {
  image?: File
  title?: string
  subtitle?: string
  tags?: string[]
  city?: string
  link_url?: string
  linked_content_type?: string
  linked_content_subtype?: string
  linked_content_id?: string
  country: AdCountry
  position: AdPosition
  is_active: boolean
  priority: number
  display_probability: number
  start_date?: string
  end_date?: string
}

export interface AdProduct {
  id: string
  title: string
  cover_image: string
  city: string
}

export type AdCardAspectRatio = '3:4' | '4:3'

export interface AdCard {
  id: string
  title: string
  subtitle: string
  description: string
  tags: string[]
  city: string
  thumbnail_url: string | null
  cover_url: string | null
  aspect_ratio: AdCardAspectRatio
  cta_text: string
  cta_url: string
  ad_type: string
  linked_content_type: string
  linked_content_subtype: string
  linked_content_id: string
  country: AdCountry
  position: AdCardPosition
  is_active: boolean
  priority: number
  impressions: number
  clicks: number
  start_date: string | null
  end_date: string | null
  created_at: string
}

export interface AdCardCreate {
  thumbnail?: File
  thumbnail_url?: string
  title?: string
  subtitle?: string
  description?: string
  tags?: string[]
  city?: string
  cta_text?: string
  cta_url?: string
  linked_content_type?: string
  linked_content_subtype?: string
  linked_content_id?: string
  country?: AdCountry
  position?: AdCardPosition
  aspect_ratio?: AdCardAspectRatio
  is_active?: boolean
  priority?: number
}

// ── Splash (interstitial / 开屏广告) ────────────────────────────────────────────

export interface SplashAd {
  id: string
  image_url: string | null
  cta_label: string
  link_url: string
  linked_content_type: string
  linked_content_subtype: string
  linked_content_id: string
  country: AdCountry
  is_active: boolean
  priority: number
  display_probability: number
  start_date: string | null
  end_date: string | null
  created_at: string
  impressions: number
  clicks: number
}

export interface SplashAdCreate {
  image?: File
  cta_label?: string
  link_url?: string
  linked_content_type?: string
  linked_content_subtype?: string
  linked_content_id?: string
  country: AdCountry
  is_active: boolean
  priority: number
  display_probability: number
  start_date?: string
  end_date?: string
}

export interface SplashAdConfig {
  frequency_per_day: number
}

// ── Publications ──────────────────────────────────────────────────────────────

export type PublicationType = 'market' | 'local_service' | 'housing' | 'job_post' | 'job_seek' | 'listing'

export interface ClassifiedItem {
  id: string
  title: string
  category: string
  item_type: 'local_service' | 'housing' | 'market'
  status: 'pending' | 'approved' | 'rejected'
  is_active?: boolean
  price: string | null
  country: string
  city: string
  cover_image?: string | null
  images?: string[]
  created_at: string
  updated_at: string
  author?: { id: string; email: string; username: string }
  views_count: number
  phone_clicks_count: number
  impression_count?: number
}

export interface JobPost {
  id: string
  title: string
  company: string | null
  status: 'pending' | 'approved' | 'rejected'
  is_active?: boolean
  country: string
  city: string
  cover_image?: string | null
  created_at: string
  author?: { id: string; email: string; username: string }
  views_count: number
  impression_count?: number
}

export interface JobSeek {
  id: string
  title: string
  status: 'pending' | 'approved' | 'rejected'
  is_active?: boolean
  country: string
  city: string
  created_at: string
  author?: { id: string; email: string; username: string }
  impression_count?: number
}

export interface Listing {
  id: string
  name: string
  status: 'pending' | 'approved' | 'rejected' | 'deleted'
  country: string
  city: string
  cover_url?: string | null
  thumbnail_url?: string | null
  created_at: string
  views_count: number
  impression_count?: number
}

export interface PublicationAuthor {
  id: string
  email: string
  username: string | null
}

export interface PublicationDetails {
  // Common
  description?: string
  country?: string
  city?: string
  view_count?: number
  boosted_view_count?: number
  phone_click_count?: number
  is_sponsored?: boolean
  rejection_reason?: string
  reviewed_at?: string | null
  author?: PublicationAuthor | null
  updated_at?: string | null

  // Classified
  category?: string
  category_display?: string
  subcategory?: string
  sub_type?: string
  service_type?: string
  rate_type?: string
  supply_type?: string
  condition?: string
  condition_display?: string
  price?: number | null
  price_note?: string
  price_display?: string
  contact_phone?: string
  contact_wechat?: string
  wechat_qr_url?: string
  images?: string[]

  // Job
  industry?: string | null
  job_types?: string[]
  employment_types?: string[]
  employment_types_display?: string[]
  salary_type?: string
  salary_fixed?: number | null
  salary_min?: number | null
  salary_max?: number | null
  salary_period?: string
  salary_display?: string
  contact_name?: string
  contact_email?: string
  expires_at?: string | null
  years_experience?: number | null

  // Listing (商家)
  business_types?: string[]
  cuisine_types?: string[]
  price_range?: number | null
  capacity?: number
  rating?: number
  review_count?: number
  address?: string
  location_zone?: string
  latitude?: number | null
  longitude?: number | null
  phone?: string
  website?: string
  opening_hours?: Record<string, string | string[] | { open?: string; close?: string; closed?: boolean } | null>
  thumbnail?: string | null
  cover_image?: string | null

  // Raw FK ids for the admin classification editor (populated by the
  // stats endpoint). Shape varies by publication type.
  classification?: {
    // listing
    category_id?: string | null
    business_type_ids?: string[]
    cuisine_types?: string[]
    // jobs
    industry_id?: string | null
    job_type_ids?: string[]
    // classifieds
    category?: string
    subcategory?: string
    sub_type?: string
  }
}

export interface PublicationStats {
  id: string
  type: PublicationType
  title: string
  cover_image?: string | null
  daily: DailyDataPoint[]
  monthly: MonthlyDataPoint[]
  total_views: number
  total_phone_clicks: number
  total_saves: number
  total_impressions: number
  status: string
  created_at: string
  details?: PublicationDetails
}

// ── Forum ─────────────────────────────────────────────────────────────────────

export type ForumKind = 'post' | 'video'

export interface ForumPost {
  id: string
  title: string
  post_type: 'text' | 'photo' | 'video'
  category: string
  status: 'pending' | 'approved' | 'rejected'
  country: string
  city: string
  cover_image: string | null
  video_url: string | null
  view_count: number
  like_count: number
  comment_count: number
  saved_count: number
  impression_count: number
  is_anonymous: boolean
  is_sponsored: boolean
  is_active: boolean
  author_email: string | null
  author_username: string | null
  author_id: string | null
  author_is_bot: boolean
  created_at: string
}

export interface ForumPostDetails {
  body: string
  images: string[]
  video_url: string | null
  category: string
  category_display: string
  post_type: 'text' | 'photo' | 'video'
  tags: string[]
  country: string
  city: string
  latitude: number | null
  longitude: number | null
  view_count: number
  boosted_view_count: number
  like_count: number
  comment_count: number
  saved_count: number
  is_anonymous: boolean
  is_sponsored: boolean
  is_active: boolean
  rejection_reason: string
  reviewed_at: string | null
  author: PublicationAuthor | null
  linked_listing: { id: string; name: string } | null
  updated_at: string | null
}

export interface ForumPostStats {
  id: string
  type: 'forum_post' | 'forum_video'
  title: string
  status: string
  created_at: string
  cover_image: string | null
  total_views: number
  total_phone_clicks: number
  total_saves: number
  total_impressions: number
  daily: DailyDataPoint[]
  monthly: MonthlyDataPoint[]
  details: ForumPostDetails
}

// ── Admin Activity Log ────────────────────────────────────────────────────────

export type AdminActionType =
  | 'approve' | 'reject' | 'ban_user' | 'unban_user'
  | 'role_change' | 'broadcast' | 'staff_change'

export interface AdminActivityLog {
  id: string
  admin_id: string | null
  admin_email: string | null
  admin_username: string | null
  action: AdminActionType
  target_type: string
  target_id: string
  details: Record<string, unknown>
  created_at: string
}

export interface AdminActivityLogList {
  count: number
  results: AdminActivityLog[]
}

// ── Currency ──────────────────────────────────────────────────────────────────

export interface CurrencyHolder {
  id: string
  email: string
  username: string | null
  candy: number
  coin: number
  is_candy_anomaly?: boolean
  is_coin_anomaly?: boolean
}

export interface CurrencyTopupRecord {
  id: string
  source: 'admin' | 'stripe'
  admin_email: string
  target_email: string
  target_username: string
  candy_amount: number
  coin_amount: number
  note: string
  created_at: string
}

export type CurrencyMovementSource =
  | 'recharge'
  | 'mission_reward'
  | 'mission_fund'
  | 'mission_refund'
  | 'promotion_paid'
  | 'promotion_refund'
  | 'recommend'
  | 'specialist_charge'
  | 'specialist_refund'
  | 'admin_adjust'
  | 'daily_replenish'
  | 'other'

export type CurrencyMovementsRange = '50' | 'month' | 'year' | 'all'

export interface CurrencyMovement {
  id: string
  source: CurrencyMovementSource
  kind: 'in' | 'out'
  admin_email: string
  target_email: string
  target_username: string
  candy_amount: number
  coin_amount: number
  note: string
  created_at: string
}

export interface CurrencyMovementsResponse {
  count: number
  page: number
  page_size: number
  results: CurrencyMovement[]
}

export interface CandyAnomalyLog {
  id: string
  status: 'cleared' | 'deducted'
  discrepancy: number
  note: string
  created_at: string
  admin_email: string
  target_email: string
  target_username: string
}

export interface CandyAnomaly {
  user_id: string
  email: string
  username: string
  actual: number
  expected: number
  discrepancy: number
  anomaly_type: 'wallet' | 'spending'
  stripe_in: number
  admin_net: number
  promo_net: number
  spending_excess: number
  last_review: {
    status: 'cleared' | 'deducted'
    note: string
    created_at: string
  } | null
}

export interface CurrencyStats {
  // Wallet totals
  total_candy: number
  total_coin: number
  total_users: number
  // Candy reconciliation
  stripe_candy_in: number
  admin_candy_net: number
  admin_coin_net: number
  promotions_gross: number
  promotions_refunded: number
  promotions_net: number
  expected_candy: number
  candy_discrepancy: number
  // Top holders & history
  top_candy_holders: CurrencyHolder[]
  top_coin_holders: CurrencyHolder[]
  recent_topups: CurrencyTopupRecord[]
}

export type CandyPackagePlatform = 'default' | 'ios'

export interface CandyPackage {
  id: number
  currency: string
  platform: CandyPackagePlatform
  amount: number
  candy: number
  apple_product_id: string   // required for iOS, empty string for other platforms
  is_popular: boolean
  popular_label: string
  display_order: number
  is_active: boolean
}

export type CandyPackageInput = Omit<CandyPackage, 'id'>

// ── Service Navigation ────────────────────────────────────────────────────────

export interface NavItem {
  id: number
  slug: string
  label: string
  icon_name: string
  display_order: number
}

export interface NavSection {
  id: number
  title: string
  icon_name: string
  group: number | null
  group_title: string | null
  display_order: number
  facets: string[]
  items: NavItem[]
}

export interface NavGroup {
  id: number
  title: string
  display_order: number
}

export interface NavCategory {
  id: number
  slug: string
  label: string
  display_order: number
  groups: NavGroup[]
  sections: NavSection[]
}

export interface NavCategoryInput {
  slug: string
  label: string
  display_order: number
}

export interface NavGroupInput {
  category: number
  title: string
  display_order: number
}

export interface NavSectionInput {
  category: number
  group?: number | null
  title: string
  icon_name?: string
  display_order: number
  facets?: string[]
}

export interface NavItemInput {
  section: number
  slug: string
  label: string
  icon_name: string
  display_order: number
}

// ── Classifieds taxonomy (housing / market / local_service) ──────────────────

export type ClassifiedCategoryRoot = 'housing' | 'market' | 'local_service'

export interface ClassifiedSubType {
  id: number
  subcategory_id: number
  name: string
  sort_order: number
  is_active: boolean
}

export interface ClassifiedSubcategory {
  id: number
  category: ClassifiedCategoryRoot
  name: string
  sort_order: number
  is_active: boolean
  sub_types: ClassifiedSubType[]
}

export interface ClassifiedSubcategoryInput {
  category: ClassifiedCategoryRoot
  name: string
  sort_order?: number
  is_active?: boolean
}

export interface ClassifiedSubTypeInput {
  subcategory: number
  name: string
  sort_order?: number
  is_active?: boolean
}

// ── Broadcast ─────────────────────────────────────────────────────────────────

export interface BroadcastPayload {
  title: string
  body: string
  target_role?: string
  target_country?: string
  image?: File
}

export interface BroadcastResult {
  sent_to: number
}

// ── Listing Claims ────────────────────────────────────────────────────────────

export type ListingClaimStatus = 'pending' | 'matched' | 'rejected'

export interface ListingClaim {
  id: string
  status: ListingClaimStatus
  phone: string
  note: string
  rejection_reason: string
  created_at: string
  handled_at: string | null
  listing: {
    id: string
    name: string
    city: string
    cover: string | null
    status: string
  }
  requester: {
    id: string
    display: string
    username: string
    avatar: string | null
    phone: string
  }
}

// ── Cosmetics (头像框/背景) ────────────────────────────────────────────────
export type CosmeticKind = 'frame' | 'background'
export type CosmeticAcquireType = 'coin' | 'candy' | 'rent_coin' | 'rent_candy' | 'event'

export interface Cosmetic {
  id: string
  kind: CosmeticKind
  name: string
  image_url: string | null
  acquire_type: CosmeticAcquireType
  price: number
  rent_days: number | null
  is_active: boolean
  sort_order: number
  owner_count: number
  created_at: string
}

export interface CosmeticCreate {
  image?: File
  kind: CosmeticKind
  name: string
  acquire_type: CosmeticAcquireType
  price?: number
  rent_days?: number
  is_active?: boolean
  sort_order?: number
}

// ── Events (活动 / 抽奖) ─────────────────────────────────────────────────────
export interface AdminEvent {
  id: string
  name: string
  dragon_image_url: string | null
  banner_image_url: string | null
  description: string
  listing_id: string | null
  listing_name: string | null
  start_at: string | null
  end_at: string | null
  is_active: boolean
  is_live: boolean
  participant_count: number
  created_at: string
}

export interface AdminEventCreate {
  dragon_image?: File
  banner_image?: File
  name: string
  description?: string
  listing_id?: string
  start_at?: string
  end_at?: string
  is_active?: boolean
}

export type EventPrizeKind = 'coin' | 'candy' | 'cosmetic' | 'merchant'

export interface EventPrize {
  id: string
  event_id: string
  kind: EventPrizeKind
  name: string
  image_url: string | null
  amount: number
  cosmetic_id: string | null
  weight: number
  stock: number | null
  sort_order: number
  win_count: number
}

export interface EventPrizeCreate {
  image?: File
  kind: EventPrizeKind
  name: string
  amount?: number
  cosmetic_id?: string
  weight?: number
  stock?: number
  sort_order?: number
}

// ── Content leaderboard ──────────────────────────────────────────────────────

export type LeaderboardContentType =
  | 'forum' | 'listing' | 'job_post' | 'job_seek' | 'housing' | 'market' | 'local_service' | 'news'

export type LeaderboardSort = 'score' | 'viewers' | 'engagement' | 'contacts'
export type LeaderboardSignal = 'viewers' | 'likes' | 'saves' | 'comments' | 'shares' | 'recommends' | 'contacts'

/** One row of the truthful 内容排行榜: every number is distinct real people in the period. */
export interface LeaderboardItem {
  id: string
  rank: number
  title: string
  score: number
  created_at: string
  viewers: number
  likes?: number
  saves?: number
  comments?: number
  shares?: number
  recommends?: number
  contacts?: number
  interacted: number
  engagement_rate: number | null
  promoted: boolean
  source: '官方' | '机器人' | '用户'
}

export interface LeaderboardResponse {
  count: number
  results: LeaderboardItem[]
  signals: LeaderboardSignal[]
  weights: Partial<Record<LeaderboardSignal, number>>
  totals: Partial<Record<LeaderboardSignal, number>>
  live_items: number
  min_viewers_for_rate: number
}

export interface ClientConfig {
  xindong_xinhao_enabled: boolean
  listing_rankings_enabled: boolean
  latest_ios_version: string
  latest_android_version: string
  ios_app_store_url: string
  android_play_store_url: string
}

// ── 心动信号 ──────────────────────────────────────────────────────────────────

export interface XindongCircle {
  id: number
  name: string
  description: string
  icon: string
  cover_image: string | null
  is_default: boolean
  is_active: boolean
  member_count: number
  created_at: string
}

export interface XindongCircleInput {
  name?: string
  description?: string
  icon?: string
  cover_image?: File
  is_default?: boolean
  is_active?: boolean
}

export type XindongCircleRequestStatus = 'pending' | 'approved' | 'rejected'

export interface XindongCircleRequest {
  id: string
  profile_numeric_id: string
  requested_name: string
  requested_description: string
  status: XindongCircleRequestStatus
  admin_response: string
  created_at: string
}

export interface OrderingStoreAdmin {
  login_id: string
  login_email: string | null
  is_enabled: boolean
  accepting_orders: boolean
  table_count: number
  order_count: number
  created_at: string
}

export type XindongPhotoStatus = 'pending' | 'approved' | 'rejected'

export interface XindongPhoto {
  id: string
  profile_numeric_id: string
  image_url: string
  media_type: 'photo' | 'video'
  video_url: string | null
  is_avatar: boolean
  status: XindongPhotoStatus
  rejection_reason: string
  created_at: string
}

export interface XindongReport {
  id: string
  match: string
  reporter_username: string | null
  reason: string
  reason_display: string
  detail: string
  resolved: boolean
  created_at: string
}

export interface XindongConfig {
  sub_daily_price: number
  sub_weekly_price: number
  sub_monthly_price: number
  sub_annual_price: number
  daily_free_matches: number
}

// ── 小程序 ───────────────────────────────────────────────────────────────────

export interface MiniApp {
  id: number
  slug: string
  kind: 'web' | 'builtin'  // builtin = one of the app's own 便民工具 (only label/visibility/order/countries editable)
  builtin_key: string
  name: string
  description: string
  icon_url: string | null
  icon_fa: string
  source: 'url' | 'bundle'
  url: string
  entry_url: string
  bundle_version: string
  requires_login: boolean
  countries: string[]
  is_active: boolean
  staff_only: boolean  // 内测: only staff see it in the app until published
  order: number
  updated_at: string
}

export interface MiniAppInput {
  slug?: string
  name?: string
  description?: string
  icon_fa?: string
  source?: 'url' | 'bundle'
  url?: string
  requires_login?: boolean
  countries?: string
  is_active?: boolean
  staff_only?: boolean
  order?: number
  icon?: File
  bundle?: File
}

export interface PatenteReportedQuestion {
  id: string
  chapter: string
  chapter_title: string
  text_it: string
  text_zh: string
  explanation_zh: string
  answer: boolean
  image: string | null
  reports: number
  is_active: boolean
}
