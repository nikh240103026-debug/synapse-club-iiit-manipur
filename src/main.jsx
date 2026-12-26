import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { loadContent } from './lib/content'

const start = async () => {
  // The pages read their content as they load, so it has to be ready first.
  await loadContent()
  const { default: App } = await import('./App.jsx')
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
start()
