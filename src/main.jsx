import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/400.css'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/700.css'
import '@fontsource/cormorant-garamond/400-italic.css'
import '@fontsource/playfair-display/400-italic.css'
import '@fontsource/pinyon-script/400.css'
import '@fontsource/la-belle-aurore/400.css'
import './index.css'
import App from './App.jsx'

// Always start at the top on load or refresh: the loader hands over to the
// hero at scroll 0. The browser isn't allowed to restore the old position, the
// page is put back at the top as it's left (so nothing is remembered), and a
// page brought back from the back/forward cache is reset too.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
const toTop = () => window.scrollTo(0, 0)
toTop()
window.addEventListener('pagehide', toTop)
window.addEventListener('pageshow', (e) => e.persisted && toTop())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
