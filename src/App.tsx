import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { LanguageProvider } from './context/LanguageContext'
import Layout from './components/Layout'

const Home        = lazy(() => import('./pages/Home'))
const Events      = lazy(() => import('./pages/Events'))
const EventDetail = lazy(() => import('./pages/events/EventPage'))
const Members     = lazy(() => import('./pages/Members'))
const MemberPage  = lazy(() => import('./pages/members/MemberPage'))
const Gallery     = lazy(() => import('./pages/Gallery'))
const Contact     = lazy(() => import('./pages/Contact'))
const Admin       = lazy(() => import('./pages/Admin'))
const NotFound    = lazy(() => import('./pages/NotFound'))

function PageFallback() {
  return <div className="min-h-screen bg-kanade-charcoal" />
}

/** Every page, without a router: the browser wraps it in BrowserRouter, the build in StaticRouter. */
export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index                      element={<Home />}        />
          <Route path="events"              element={<Events />}      />
          <Route path="events/:slug"        element={<EventDetail />} />
          <Route path="members"             element={<Members />}     />
          <Route path="members/:slug"       element={<MemberPage />}  />
          <Route path="gallery"             element={<Gallery />}     />
          <Route path="contact"             element={<Contact />}     />
          <Route path="admin"               element={<Admin />}       />
          <Route path="*"                   element={<NotFound />}    />
        </Route>
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <LanguageProvider>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppRoutes />
    </BrowserRouter>
    </LanguageProvider>
  )
}
