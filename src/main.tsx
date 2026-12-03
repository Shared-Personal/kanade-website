import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { readInitialDataFromPage, setInitialData } from './data/initialData'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
)

// A prerendered page (see src/entry-server.tsx) is hydrated with the data it was
// built with; the dev server and the admin page start empty and render from scratch.
const initialData = readInitialDataFromPage()
if (initialData && root.hasChildNodes()) {
  setInitialData(initialData)
  hydrateRoot(root, app)
} else {
  createRoot(root).render(app)
}
