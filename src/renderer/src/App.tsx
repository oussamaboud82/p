import React, { useState } from 'react'
import './assets/main.css'

import { LanguageProvider, useLanguage } from './i18n'
import FileConverterPage from './pages/FileConverterPage'
import WebsitesPage from './pages/WebsitesPage'
import ProductsServicesPage from './pages/ProductsServicesPage'
import AnalyticsPage from './pages/AnalyticsPage'

type Page = 'converter' | 'websites' | 'pos' | 'analytics'

function AppInner(): React.JSX.Element {
  const [currentPage, setCurrentPage] = useState<Page>('pos')
  const { t, lang, setLang, dir } = useLanguage()

  const renderPage = (): React.JSX.Element => {
    switch (currentPage) {
      case 'converter':
        return <FileConverterPage />
      case 'websites':
        return <WebsitesPage />
      case 'pos':
        return <ProductsServicesPage />
      case 'analytics':
        return <AnalyticsPage />
      default:
        return <ProductsServicesPage />
    }
  }

  return (
    <div className="app-container" dir={dir}>
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1 className="app-title">{t('appTitle')}</h1>
          <p className="app-subtitle">{t('appSubtitle')}</p>
        </div>

        <ul className="nav-menu">
          <li
            className={`nav-item ${currentPage === 'pos' ? 'active' : ''}`}
            onClick={() => setCurrentPage('pos')}
          >
            <span className="nav-icon">🛒</span>
            <span>{t('nav_pos')}</span>
          </li>
          <li
            className={`nav-item ${currentPage === 'converter' ? 'active' : ''}`}
            onClick={() => setCurrentPage('converter')}
          >
            <span className="nav-icon">🔄</span>
            <span>{t('nav_converter')}</span>
          </li>
          <li
            className={`nav-item ${currentPage === 'websites' ? 'active' : ''}`}
            onClick={() => setCurrentPage('websites')}
          >
            <span className="nav-icon">🌐</span>
            <span>{t('nav_websites')}</span>
          </li>
          <li
            className={`nav-item ${currentPage === 'analytics' ? 'active' : ''}`}
            onClick={() => setCurrentPage('analytics')}
          >
            <span className="nav-icon">📊</span>
            <span>{t('nav_analytics')}</span>
          </li>
        </ul>

        {/* Language Toggle */}
        <div className="lang-switcher">
          <button
            className={`lang-btn ${lang === 'ar' ? 'active' : ''}`}
            onClick={() => setLang('ar')}
            title="العربية"
          >
            🇩🇿 عربي
          </button>
          <button
            className={`lang-btn ${lang === 'fr' ? 'active' : ''}`}
            onClick={() => setLang('fr')}
            title="Français"
          >
            🇫🇷 FR
          </button>
        </div>
      </nav>

      <main className="main-content">{renderPage()}</main>
    </div>
  )
}

function App(): React.JSX.Element {
  return (
    <LanguageProvider>
      <AppInner />
    </LanguageProvider>
  )
}

export default App
