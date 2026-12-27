import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import '@/styles/global.css'
import { models } from './shaft/routeLoading'
import cabinUrl from './shaft/cabin/cabin.glb?url'
import garageUrl from './shaft/garage.glb?url'

if (typeof WebGL2RenderingContext !== 'undefined') {
  models.preload(cabinUrl)
  models.preload(garageUrl)
}

const container = document.getElementById('root')
if (!container) throw new Error('Root element #root not found')

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
