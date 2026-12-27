import { startLanguage } from './i18n'
import { disableAutoOpenUIDevtools } from '@/features/chat/openui/devtools'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { AccessGate } from './features/settings/Access'
import App from './App'
import './style.css'

startLanguage()
disableAutoOpenUIDevtools()

const root = document.getElementById('root')
if (!root) throw new Error('缺少应用挂载节点。')
ReactDOM.createRoot(root).render(<React.StrictMode>{import.meta.env.MODE === 'demo' ? <App /> : <AccessGate><App /></AccessGate>}</React.StrictMode>)
