import domReady from '@wordpress/dom-ready'
import { createRoot } from '@wordpress/element'
import type { ReactElement } from 'react'
import { adminContext } from './context.ts'
import { SettingsScreen } from './SettingsScreen.tsx'
import { TemplateForm } from './TemplateForm.tsx'
import { TemplatesList } from './TemplatesList.tsx'
import './admin.css'

/** The screen the URL names: the list, a template, or a new one. */
function Screen(): ReactElement {
  const context = adminContext()
  if (context.screen === 'settings') {
    return <SettingsScreen context={context} />
  }
  const query = new URLSearchParams(window.location.search)
  const key = query.get('template')
  if (key !== null) {
    return <TemplateForm context={context} templateKey={key} />
  }
  if (query.get('action') === 'new') {
    return <TemplateForm context={context} templateKey={null} />
  }
  return <TemplatesList context={context} />
}

domReady((): void => {
  const root = document.getElementById('lumen-portfolio-admin')
  if (root !== null) {
    createRoot(root).render(<Screen />)
  }
})
