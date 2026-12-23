import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'

/** The first screen as plain HTML, so it shows before any JavaScript arrives. */
export const html = () => renderToString(<StrictMode><App /></StrictMode>)
