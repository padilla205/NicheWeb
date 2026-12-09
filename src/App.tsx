import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppLayout } from '@/components/AppLayout'
import { RequireAuth } from '@/components/RequireAuth'
import { ChatPage } from '@/pages/chat/ChatPage'
import { ClosetPage } from '@/pages/closet/ClosetPage'
import { ItemPage } from '@/pages/closet/ItemPage'
import { FeedPage } from '@/pages/feed/FeedPage'
import { PostPage } from '@/pages/feed/PostPage'
import { LoginPage } from '@/pages/login/LoginPage'
import { NewPasswordPage } from '@/pages/login/NewPasswordPage'
import { ListingDetailPage } from '@/pages/marketplace/ListingDetailPage'
import { MarketplacePage } from '@/pages/marketplace/MarketplacePage'
import { OutfitPage } from '@/pages/outfits/OutfitPage'
import { OutfitsPage } from '@/pages/outfits/OutfitsPage'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'
import { ProfilePage } from '@/pages/profile/ProfilePage'
import { PrivacyPage } from '@/pages/legal/PrivacyPage'
import { TermsPage } from '@/pages/legal/TermsPage'
import { ReportsPage } from '@/pages/reports/ReportsPage'
import { MoreOptionsPage } from '@/pages/settings/MoreOptionsPage'
import { WelcomePage } from '@/pages/welcome/WelcomePage'
import { WelcomeLegalLayout } from '@/pages/welcome/WelcomeLegalLayout'
import { useSession } from '@/hooks/useAuth'
import { SplashScreen } from '@/components/SplashScreen'
import { UpdatePrompt } from '@/components/UpdatePrompt'
import { SearchPage } from '@/pages/search/SearchPage'
import { UserProfilePage } from '@/pages/profile/UserProfilePage'

function App() {
  return (
    <BrowserRouter>
      {/* Aviso de version nueva, en cualquier pantalla */}
      <UpdatePrompt />
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="nueva-contrasena" element={<NewPasswordPage />} />
        {/* La raiz: con sesion va al closet; sin sesion, la pagina de bienvenida */}
        <Route index element={<Home />} />
        <Route path="bienvenida" element={<WelcomePage />} />
        {/* Textos legales desde la bienvenida: sin la barra de la app */}
        <Route path="bienvenida" element={<WelcomeLegalLayout />}>
          <Route path="privacidad" element={<PrivacyPage />} />
          <Route path="terminos" element={<TermsPage />} />
        </Route>
        {/* La pagina de una venta se puede ver sin cuenta, para que funcionen los links compartidos */}
        <Route element={<AppLayout />}>
          <Route path="marketplace/:id" element={<ListingDetailPage />} />
          <Route path="o/:id" element={<OutfitPage />} />
          <Route path="privacidad" element={<PrivacyPage />} />
          <Route path="terminos" element={<TermsPage />} />
          {/* Solo en tu computadora: una pantalla que falla a proposito para ver la pantalla de error */}
          {import.meta.env.DEV && <Route path="probar-error" element={<BrokenPage />} />}
          {/* Cualquier otra direccion: pagina 404, con o sin cuenta */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="closet" element={<ClosetPage />} />
            <Route path="outfits" element={<OutfitsPage />} />
            <Route path="feed" element={<FeedPage />} />
            <Route path="marketplace" element={<MarketplacePage />} />
            <Route path="chat/:id?" element={<ChatPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="u/:username" element={<UserProfilePage />} />
            <Route path="buscar" element={<SearchPage />} />
            <Route path="p/:id" element={<PostPage />} />
            <Route path="prenda/:id" element={<ItemPage />} />
            <Route path="reportes" element={<ReportsPage />} />
            <Route path="mas-opciones" element={<MoreOptionsPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

// Mientras se lee la sesion guardada se ve la pantalla de carga, para no mostrar la bienvenida
// un instante a quien ya tiene cuenta
function Home() {
  const session = useSession()
  if (session === undefined) return <SplashScreen />
  if (session) return <Navigate to="/closet" replace />
  return <WelcomePage />
}

// Falla al dibujarse (solo existe en desarrollo)
function BrokenPage(): never {
  throw new Error('Error de prueba')
}

export default App
