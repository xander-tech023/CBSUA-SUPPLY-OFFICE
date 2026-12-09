import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import logo from './Image/logo.png'
import { pageDocuments } from './page-markup'
import './CSS/style.css'

Object.assign(window, { React, ReactDOM: { createRoot } })

type LegacyModule = { initializeLogin?: () => void };
type PageMarkup = {
  title: string;
  bodyClass: string;
  language: string;
  markup: string;
  inlineScripts: string[];
};

const moduleLoaders = import.meta.glob<LegacyModule>(
  './Ts file/{accounts,asset-scanner,dashboard,end-user-dashboard,form-validation,inventory,issue-supply,login,records,receive-stock,scanner-link,script,stock-requests,suppliers}.ts'
)
const pageModules: Record<string, string[]> = {
  'asset_scanner.html': ['asset-scanner'],
  'dashboard.html': ['records', 'accounts', 'script', 'form-validation', 'dashboard', 'scanner-link'],
  'end_user_dashboard.html': ['records', 'accounts', 'script', 'form-validation', 'end-user-dashboard'],
  'index.html': ['records', 'accounts', 'script', 'form-validation', 'login'],
  'inventory.html': ['records', 'accounts', 'script', 'form-validation', 'inventory'],
  'issue_supply.html': ['records', 'accounts', 'script', 'form-validation', 'issue-supply'],
  'navigation.html': ['records', 'accounts', 'script', 'form-validation'],
  'offices.html': ['records', 'accounts', 'script', 'form-validation'],
  'privacy.html': [],
  'receive_stock.html': ['records', 'accounts', 'script', 'form-validation', 'receive-stock'],
  'stock_request.html': ['records', 'accounts', 'script', 'form-validation', 'stock-requests'],
  'suppliers.html': ['records', 'suppliers', 'accounts', 'script', 'form-validation'],
  'terms.html': []
}

function parsePage(documentMarkup: string): PageMarkup {
  const parsed = new DOMParser().parseFromString(documentMarkup, 'text/html')
  const inlineScripts = [...parsed.querySelectorAll<HTMLScriptElement>('script:not([src])')]
    .filter(script => script.type !== 'module')
    .map(script => script.textContent || '')
    .filter(Boolean)

  parsed.body.querySelectorAll('script').forEach(script => script.remove())

  return {
    title: parsed.title,
    bodyClass: parsed.body.className,
    language: parsed.documentElement.lang || 'en',
    markup: parsed.body.innerHTML.replaceAll('../Image/logo.png', logo),
    inlineScripts
  }
}

function App() {
  const pageName = window.location.pathname.split('/').pop() || 'index.html'
  const documentMarkup = pageDocuments[pageName] || pageDocuments['404.html']
  const page = useMemo(() => parsePage(documentMarkup), [documentMarkup])
  const initialized = useRef(false)
  const [cookieNoticeVisible, setCookieNoticeVisible] = useState(() =>
    !document.cookie.split(';').some(cookie => cookie.trim() === 'cbsua_cookie_notice=seen')
  )

  useLayoutEffect(() => {
    document.title = page.title
    document.body.className = page.bodyClass
    document.documentElement.lang = page.language

    if (initialized.current) return
    initialized.current = true

    if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
      window.history.replaceState(
        null,
        '',
        `/src/html/index.html${window.location.search}${window.location.hash}`
      )
    }

    const initializePage = async () => {
      let loginModule: LegacyModule | undefined
      for (const moduleName of pageModules[pageName] ?? []) {
        const loadModule = moduleLoaders[`./Ts file/${moduleName}.ts`]
        if (!loadModule) throw new Error(`The ${moduleName} page module could not be loaded.`)
        const module = await loadModule()
        if (moduleName === 'login') loginModule = module
      }

      page.inlineScripts.forEach(source => {
        const script = document.createElement('script')
        script.textContent = source
        document.body.append(script)
      })

      loginModule?.initializeLogin?.()
      document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }))
    }

    void initializePage().catch(error => {
      console.error(`The ${pageName} page could not be initialized.`, error)
    })
  }, [page, pageName])

  function dismissCookieNotice() {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `cbsua_cookie_notice=seen; Max-Age=31536000; Path=/; SameSite=Lax${secure}`
    setCookieNoticeVisible(false)
  }

  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: page.markup }} />
      {cookieNoticeVisible && (
        <aside
          aria-labelledby="cookieNoticeTitle"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-4xl flex-col gap-4 rounded-xl border border-cbsua-border bg-white p-5 text-cbsua-text shadow-xl sm:flex-row sm:items-center sm:justify-between"
          role="region"
        >
          <div className="max-w-2xl">
            <h2 className="font-semibold" id="cookieNoticeTitle">Cookie and analytics notice</h2>
            <p className="mt-1 text-sm text-cbsua-muted">
              Essential cookies keep your sign-in session working. This system does not currently use
              analytics tools or analytics cookies. Read our{' '}
              <a className="font-medium text-cbsua-primary underline" href="/src/html/privacy.html">Privacy Policy</a>
              {' '}and{' '}
              <a className="font-medium text-cbsua-primary underline" href="/src/html/terms.html">Terms</a>.
            </p>
          </div>
          <button
            className="shrink-0 rounded-lg bg-cbsua-primary px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
            onClick={dismissCookieNotice}
            type="button"
          >
            Got it
          </button>
        </aside>
      )}
    </>
  )
}

export default App
