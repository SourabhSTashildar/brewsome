import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { watchInstall } from './install'

watchInstall()

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)
if (root.childElementCount) hydrateRoot(root, app)
else createRoot(root).render(app)
