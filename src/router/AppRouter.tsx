import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AdminLayout } from '../components/layout/AdminLayout'
import { useAuthStore } from '../store/authStore'
import { LoginPage } from '../pages/Login'
import { DataCenterPage } from '../pages/Data/DataCenterPage'
import { DashboardPage } from '../pages/Dashboard'
import { UserListPage } from '../pages/Users/UserList'
import { UserDetailPage } from '../pages/Users/UserDetail'
import { AdListPage } from '../pages/Advertisements/AdList'
import { AdFormPage } from '../pages/Advertisements/AdForm'
import { AdCardListPage } from '../pages/AdCards/AdCardList'
import { AdCardFormPage } from '../pages/AdCards/AdCardForm'
import { SplashListPage } from '../pages/SplashAds/SplashList'
import { SplashFormPage } from '../pages/SplashAds/SplashForm'
import { PublicationListPage } from '../pages/Publications/PublicationList'
import { PublicationDetailPage } from '../pages/Publications/PublicationDetail'
import { LeaderboardPage } from '../pages/Leaderboard/LeaderboardPage'
import { HomeQuestionsPage } from '../pages/HomeQuestions/HomeQuestionsPage'
import { ListingRatingsPage } from '../pages/ListingRatings/ListingRatingsPage'
import { ForumListPage } from '../pages/Forum/ForumList'
import { ForumDetailPage } from '../pages/Forum/ForumDetail'
import { HotKeywordsPage } from '../pages/Forum/HotKeywordsPage'
import { AdminLogPage } from '../pages/AdminLog/AdminLogPage'
import { ClientConfigPage } from '../pages/Settings/ClientConfigPage'
import { CircleListPage } from '../pages/Xindong/CircleList'
import { MiniAppListPage } from '../pages/MiniApps/MiniAppList'
import { PatenteReportsPage } from '../pages/MiniApps/PatenteReports'
import { CircleRequestListPage } from '../pages/Xindong/CircleRequestList'
import { ReviewQueuePage } from '../pages/Xindong/ReviewQueue'
import { XindongSettingsPage } from '../pages/Xindong/XindongSettingsPage'
import { BroadcastPage } from '../pages/Broadcast/BroadcastPage'
import { CurrencyPage } from '../pages/Currency/CurrencyPage'
import { FeedbackPage } from '../pages/Feedback/FeedbackPage'
import { BenefitsPage } from '../pages/Benefits/BenefitsPage'
import { XungenPage } from '../pages/Xungen/XungenPage'
import { PromotionsPage } from '../pages/Promotions/PromotionsPage'
import { SupportInboxPage } from '../pages/Support/SupportInboxPage'
import { CountryListPage } from '../pages/Geography/CountryListPage'
import { SpecialistsPage } from '../pages/Specialists/SpecialistsPage'
import { NavigationPage } from '../pages/Navigation/NavigationPage'
import { ClaimListPage } from '../pages/Claims/ClaimList'
import { UnbanRequestListPage } from '../pages/UnbanRequests/UnbanRequestList'
import { SpecialistRefundListPage } from '../pages/SpecialistRefunds/SpecialistRefundList'
import { NewsListPage } from '../pages/News/NewsList'
import { NewsEditPage } from '../pages/News/NewsEdit'
import { CosmeticListPage } from '../pages/Cosmetics/CosmeticList'
import { CosmeticFormPage } from '../pages/Cosmetics/CosmeticForm'
import { EventListPage } from '../pages/Events/EventList'
import { EventFormPage } from '../pages/Events/EventForm'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore()
  if (!user) return <Navigate to="/login" replace />
  const canAccess = user.role === 'admin' || user.is_staff || user.is_superuser
  if (!canAccess) return <Navigate to="/login" replace />
  return <>{children}</>
}

function SuperAdminRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore()
  if (!user) return <Navigate to="/login" replace />
  if (!user.is_superuser) return <Navigate to="/" replace />
  return <>{children}</>
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="data" element={<DataCenterPage />} />
          <Route path="users" element={<UserListPage />} />
          <Route path="users/:id" element={<UserDetailPage />} />
          <Route path="advertisements" element={<AdListPage />} />
          <Route path="advertisements/create" element={<AdFormPage />} />
          <Route path="advertisements/:id/edit" element={<AdFormPage />} />
          <Route path="adcards" element={<AdCardListPage />} />
          <Route path="adcards/create" element={<AdCardFormPage />} />
          <Route path="adcards/:id/edit" element={<AdCardFormPage />} />
          <Route path="splash" element={<SplashListPage />} />
          <Route path="splash/create" element={<SplashFormPage />} />
          <Route path="splash/:id/edit" element={<SplashFormPage />} />
          <Route path="publications/market" element={<PublicationListPage type="market" />} />
          <Route path="publications/local-services" element={<PublicationListPage type="local_service" />} />
          <Route path="publications/jobs" element={<PublicationListPage type="job_post" />} />
          <Route path="publications/housing" element={<PublicationListPage type="housing" />} />
          <Route path="publications/listings" element={<PublicationListPage type="listing" />} />
          <Route path="publications/:type/:id" element={<PublicationDetailPage />} />
          <Route path="forum/posts" element={<ForumListPage kind="post" />} />
          <Route path="forum/videos" element={<ForumListPage kind="video" />} />
          <Route path="forum/hot-keywords" element={<HotKeywordsPage />} />
          <Route path="forum/posts/:id" element={<ForumDetailPage />} />
          <Route path="leaderboard" element={<LeaderboardPage />} />
          <Route path="home-questions" element={<HomeQuestionsPage />} />
          <Route path="listing-ratings" element={<ListingRatingsPage />} />
          <Route path="broadcast" element={<BroadcastPage />} />
          <Route path="currency" element={<CurrencyPage />} />
          <Route path="feedback" element={<FeedbackPage />} />
          <Route path="benefits" element={<BenefitsPage />} />
          <Route path="xungen" element={<XungenPage />} />
          <Route path="promotions" element={<PromotionsPage />} />
          <Route path="support" element={<SupportInboxPage />} />
          <Route path="geography" element={<CountryListPage />} />
          <Route path="specialists" element={<SpecialistsPage />} />
          <Route path="specialist-refunds" element={<SpecialistRefundListPage />} />
          <Route path="navigation" element={<NavigationPage />} />
          <Route path="classifieds-taxonomy" element={<NavigationPage />} />
          <Route path="claims" element={<ClaimListPage />} />
          <Route path="unban-requests" element={<UnbanRequestListPage />} />
          <Route path="news" element={<NewsListPage />} />
          <Route path="news/create" element={<NewsEditPage />} />
          <Route path="news/:id/edit" element={<NewsEditPage />} />
          <Route path="cosmetics" element={<CosmeticListPage />} />
          <Route path="cosmetics/create" element={<CosmeticFormPage />} />
          <Route path="cosmetics/:id/edit" element={<CosmeticFormPage />} />
          <Route path="events" element={<EventListPage />} />
          <Route path="events/create" element={<EventFormPage />} />
          <Route path="events/:id/edit" element={<EventFormPage />} />
          <Route path="settings/client-config" element={<ClientConfigPage />} />
          <Route path="miniapps" element={<MiniAppListPage />} />
          <Route path="miniapps/patente-reports" element={<PatenteReportsPage />} />
          <Route path="xindong/circles" element={<CircleListPage />} />
          <Route path="xindong/circle-requests" element={<CircleRequestListPage />} />
          <Route path="xindong/review" element={<ReviewQueuePage />} />
          <Route path="xindong/settings" element={<XindongSettingsPage />} />
          <Route
            path="admin-log"
            element={
              <SuperAdminRoute>
                <AdminLogPage />
              </SuperAdminRoute>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
