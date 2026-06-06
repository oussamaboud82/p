/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { useState, useEffect } from 'react'
import { database, Sale } from '../utils/database'
import { useLanguage } from '../i18n'

type AnalyticsTab = 'weekly' | 'monthly'

interface DayStat {
  date: Date
  label: string
  shortLabel: string
  total: number
  count: number
  isToday: boolean
  sales: Sale[]
}

export default function AnalyticsPage() {
  const { t, lang, dir } = useLanguage()
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('weekly')
  const [sales, setSales] = useState<Sale[]>([])
  const [selectedDay, setSelectedDay] = useState<DayStat | null>(null)

  useEffect(() => {
    loadSales()
  }, [])

  async function loadSales() {
    const all = await database.getSales()
    setSales(all)
  }

  const dayNames = [
    t('day_sun'), t('day_mon'), t('day_tue'),
    t('day_wed'), t('day_thu'), t('day_fri'), t('day_sat')
  ]

  // ── Build weekly data (last 7 days starting from Monday) ──
  const getWeekDays = (): DayStat[] => {
    const today = new Date()
    const days: DayStat[] = []
    // Start from Monday of current week
    const dayOfWeek = today.getDay() // 0=Sun
    const monday = new Date(today)
    monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7))
    monday.setHours(0, 0, 0, 0)

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      const dayEnd = new Date(d)
      dayEnd.setHours(23, 59, 59, 999)

      const daySales = sales.filter(s => {
        const sd = new Date(s.saleDate)
        return sd >= d && sd <= dayEnd
      })

      const isToday = d.toDateString() === today.toDateString()

      days.push({
        date: d,
        label: dayNames[d.getDay()],
        shortLabel: d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'fr-FR', { day: '2-digit', month: '2-digit' }),
        total: daySales.reduce((s, x) => s + x.totalPrice, 0),
        count: daySales.length,
        isToday,
        sales: daySales
      })
    }
    return days
  }

  // ── Build monthly data (all days of current month) ──
  const getMonthDays = (): DayStat[] => {
    const today = new Date()
    const year = today.getFullYear()
    const month = today.getMonth()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days: DayStat[] = []

    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i, 0, 0, 0, 0)
      const dayEnd = new Date(year, month, i, 23, 59, 59, 999)

      const daySales = sales.filter(s => {
        const sd = new Date(s.saleDate)
        return sd >= d && sd <= dayEnd
      })

      const isToday = d.toDateString() === today.toDateString()

      days.push({
        date: d,
        label: dayNames[d.getDay()],
        shortLabel: `${i}`,
        total: daySales.reduce((s, x) => s + x.totalPrice, 0),
        count: daySales.length,
        isToday,
        sales: daySales
      })
    }
    return days
  }

  const weekDays = getWeekDays()
  const monthDays = getMonthDays()

  const currentDays = activeTab === 'weekly' ? weekDays : monthDays

  // Summary stats
  const totalRevenue = currentDays.reduce((s, d) => s + d.total, 0)
  const totalCount = currentDays.reduce((s, d) => s + d.count, 0)
  const activeDays = currentDays.filter(d => d.total > 0)
  const avgDaily = activeDays.length > 0 ? Math.round(totalRevenue / activeDays.length) : 0
  const bestDay = [...currentDays].sort((a, b) => b.total - a.total)[0]
  const maxValue = Math.max(...currentDays.map(d => d.total), 1)

  const currentMonth = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'fr-FR', { month: 'long', year: 'numeric' })

  return (
    <div className="page-container analytics-page" dir={dir}>
      <div className="page-header">
        <h2 className="page-title">📊 {t('analytics_title')}</h2>
        <div className="tab-buttons">
          <button
            className={`tab-btn ${activeTab === 'weekly' ? 'active' : ''}`}
            onClick={() => { setActiveTab('weekly'); setSelectedDay(null) }}
          >
            📅 {t('tab_weekly')}
          </button>
          <button
            className={`tab-btn ${activeTab === 'monthly' ? 'active' : ''}`}
            onClick={() => { setActiveTab('monthly'); setSelectedDay(null) }}
          >
            📆 {t('tab_monthly')}
          </button>
        </div>
      </div>

      {/* Period Label */}
      <div className="analytics-period-label">
        <span className="period-icon">{activeTab === 'weekly' ? '🗓️' : '📆'}</span>
        <span>{activeTab === 'weekly' ? t('week_label') : `${t('month_label')} ${currentMonth}`}</span>
        <span className="period-hint">{t('analytics_hint')}</span>
      </div>

      {/* Summary Cards */}
      <div className="analytics-summary-grid">
        <div className="analytics-stat-card blue">
          <div className="asc-icon">💰</div>
          <div className="asc-label">{activeTab === 'weekly' ? t('total_week') : t('total_month')}</div>
          <div className="asc-value">{totalRevenue.toLocaleString()}</div>
          <div className="asc-unit">{t('currency')}</div>
        </div>
        <div className="analytics-stat-card purple">
          <div className="asc-icon">🧾</div>
          <div className="asc-label">{t('sales_count')}</div>
          <div className="asc-value">{totalCount}</div>
          <div className="asc-unit">&nbsp;</div>
        </div>
        <div className="analytics-stat-card amber">
          <div className="asc-icon">⭐</div>
          <div className="asc-label">{t('avg_daily')}</div>
          <div className="asc-value">{avgDaily.toLocaleString()}</div>
          <div className="asc-unit">{t('currency')}</div>
        </div>
      </div>

      {/* Best / Worst */}
      {activeDays.length > 0 && (
        <div className="best-worst-row">
          <div className="bw-card best">
            <span className="bw-icon">🏆</span>
            <div className="bw-info">
              <span className="bw-label">{t('best_day')}</span>
              <span className="bw-day">{bestDay.label} ({bestDay.shortLabel})</span>
              <span className="bw-val">{bestDay.total.toLocaleString()} {t('currency')}</span>
            </div>
          </div>
        </div>
      )}

      {/* Bar Chart */}
      <div className="chart-container">
        {totalRevenue === 0 ? (
          <div className="chart-empty">
            <div className="chart-empty-icon">📊</div>
            <p>{activeTab === 'weekly' ? t('no_data_week') : t('no_data_month')}</p>
          </div>
        ) : (
          <div className={`bar-chart ${activeTab === 'monthly' ? 'monthly-chart' : ''}`}>
            {currentDays.map((day, idx) => {
              const heightPct = maxValue > 0 ? (day.total / maxValue) * 100 : 0
              const isSelected = selectedDay?.date.toDateString() === day.date.toDateString()
              return (
                <div
                  key={idx}
                  className={`bar-item ${day.isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${day.total === 0 ? 'empty' : ''}`}
                  onClick={() => setSelectedDay(isSelected ? null : day)}
                  title={`${day.label}: ${day.total.toLocaleString()} ${t('currency')}`}
                >
                  <div className="bar-value-label">
                    {day.total > 0 && <span>{day.total.toLocaleString()}</span>}
                  </div>
                  <div className="bar-wrapper">
                    <div
                      className="bar-fill"
                      style={{ height: `${Math.max(heightPct, day.total > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                  <div className="bar-label">
                    <span className="bar-day">{activeTab === 'weekly' ? day.label : day.shortLabel}</span>
                    {day.isToday && <span className="bar-today-badge">{t('today_badge')}</span>}
                  </div>
                  {day.count > 0 && (
                    <div className="bar-count">{day.count} ×</div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Selected Day Detail */}
      {selectedDay && (
        <div className="day-detail-panel">
          <div className="ddp-header">
            <div className="ddp-title">
              <span className="ddp-icon">📋</span>
              <span>{selectedDay.label} — {selectedDay.date.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </div>
            <div className="ddp-stats">
              <span className="ddp-stat blue">{t('revenue')}: {selectedDay.total.toLocaleString()} {t('currency')}</span>
              <span className="ddp-stat purple">{t('sales_count')}: {selectedDay.count}</span>
            </div>
          </div>

          {selectedDay.sales.length === 0 ? (
            <p className="ddp-empty">—</p>
          ) : (
            <div className="ddp-sales-list">
              {selectedDay.sales.map((sale, i) => (
                <div key={sale.id} className="ddp-sale-row">
                  <span className="ddp-sale-num">{i + 1}</span>
                  <span className="ddp-sale-time">
                    {new Date(sale.saleDate).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <div className="ddp-sale-items">
                    {sale.items.map((item, j) => (
                      <span key={j} className="ddp-item-badge">
                        {item.type === 'service' ? '🔧' : '📦'} {item.name} ×{item.quantity}
                      </span>
                    ))}
                  </div>
                  <span className="ddp-sale-total">{sale.totalPrice.toLocaleString()} {t('currency')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Monthly Summary Table */}
      {activeTab === 'monthly' && activeDays.length > 0 && (
        <div className="monthly-table-wrapper">
          <h3 className="monthly-table-title">📋 {t('tab_monthly')} — {currentMonth}</h3>
          <table className="data-table monthly-summary-table">
            <thead>
              <tr>
                <th>{t('day_mon')}/{t('day_tue')}/...</th>
                <th>{t('revenue')}</th>
                <th>{t('sales_count')}</th>
              </tr>
            </thead>
            <tbody>
              {currentDays.filter(d => d.count > 0).map((day, i) => (
                <tr
                  key={i}
                  className={`monthly-row ${day.isToday ? 'today-row' : ''}`}
                  onClick={() => setSelectedDay(selectedDay?.date.toDateString() === day.date.toDateString() ? null : day)}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <span className="monthly-day-label">
                      {day.label} {day.shortLabel}
                      {day.isToday && <span className="today-tag"> ← {t('today_badge')}</span>}
                    </span>
                  </td>
                  <td className="sale-total">{day.total.toLocaleString()} {t('currency')}</td>
                  <td style={{ color: '#94a3b8' }}>{day.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
