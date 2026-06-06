/* eslint-disable @typescript-eslint/explicit-function-return-type */
import React, { useState, useEffect, useRef } from 'react'
import { database, Item, SaleItem, Sale, ServiceCategory, ProductCategory } from '../utils/database'
import { useLanguage } from '../i18n'

type Tab = 'pos' | 'inventory' | 'reports'
type FilterOption = 'all' | 'service' | 'product'
  | 'charging' | 'design' | 'documents' | 'flexy' | 'maintenance' | 'other'
  | 'it' | 'beverages' | 'sweets' | 'frozen' | 'stationery' | 'other_product'

const SERVICE_CATEGORIES: { value: ServiceCategory; icon: string }[] = [
  { value: 'charging',    icon: '🔋' },
  { value: 'design',      icon: '🎨' },
  { value: 'documents',   icon: '📄' },
  { value: 'flexy',       icon: '📱' },
  { value: 'maintenance', icon: '🔧' },
  { value: 'other',       icon: '💼' },
]

const PRODUCT_CATEGORIES: { value: ProductCategory; icon: string }[] = [
  { value: 'it',            icon: '💻' },
  { value: 'beverages',     icon: '☕' },
  { value: 'sweets',        icon: '🍬' },
  { value: 'frozen',        icon: '🍦' },
  { value: 'stationery',    icon: '📐' },
  { value: 'other_product', icon: '💼' },
]

export default function ProductsServicesPage() {
  const { t, lang, dir } = useLanguage()
  const [activeTab, setActiveTab] = useState<Tab>('pos')
  
  // Data
  const [items, setItems] = useState<Item[]>([])
  const [sales, setSales] = useState<Sale[]>([])
  
  // POS State
  const [cart, setCart] = useState<SaleItem[]>([])
  const [amountPaid, setAmountPaid] = useState<number | ''>('')
  
  // POS Search and Filter
  const [searchQuery, setSearchQuery] = useState('')
  const [currentFilter, setCurrentFilter] = useState<FilterOption>('all')

  // Inventory State
  const [showItemModal, setShowItemModal] = useState(false)
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    type: 'service' as 'product' | 'service',
    category: 'other' as ServiceCategory,
    productCategory: 'other_product' as ProductCategory,
    purchasePrice: 0,
    sellingPrice: 0,
    stockQuantity: 0,
    image: ''
  })
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const dbItems = await database.getItems()
      const dbSales = await database.getSales()
      setItems(dbItems)
      setSales(dbSales)
    } catch (err) {
      console.error('Error loading data:', err)
    }
  }

  // --- POS Actions ---
  const addToCart = (item: Item) => {
    if (item.type === 'product' && item.stockQuantity <= 0) {
      alert(t('out_of_stock'))
      return
    }

    setCart((prev) => {
      const existing = prev.find(i => i.itemId === item.id)
      if (existing) {
        if (item.type === 'product' && existing.quantity + 1 > item.stockQuantity) {
          alert(t('exceed_stock'))
          return prev
        }
        return prev.map(i => 
          i.itemId === item.id 
            ? { ...i, quantity: i.quantity + 1, subtotal: (i.quantity + 1) * i.unitPrice }
            : i
        )
      } else {
        return [...prev, {
          itemId: item.id,
          name: item.name,
          type: item.type,
          unitPrice: item.sellingPrice,
          quantity: 1,
          subtotal: item.sellingPrice
        }]
      }
    })
  }

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter(i => i.itemId !== itemId))
  }

  const changeQuantity = (itemId: string, delta: number) => {
    setCart((prev) => {
      return prev.map(i => {
        if (i.itemId === itemId) {
          const newQ = i.quantity + delta
          if (newQ <= 0) return i
          
          const dbItem = items.find(it => it.id === itemId)
          if (dbItem && dbItem.type === 'product' && newQ > dbItem.stockQuantity) {
            alert(t('exceed_stock'))
            return i
          }

          return { ...i, quantity: newQ, subtotal: newQ * i.unitPrice }
        }
        return i
      })
    })
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.subtotal, 0)
  const changeDue = typeof amountPaid === 'number' ? amountPaid - cartTotal : 0

  const handleCheckout = async () => {
    if (cart.length === 0) return
    if (typeof amountPaid === 'number' && amountPaid < cartTotal) {
      alert('المبلغ المدفوع أقل من الإجمالي!')
      return
    }

    try {
      await database.addSale({ items: cart })
      alert(t('checkout_success'))
      setCart([])
      setAmountPaid('')
      loadData()
    } catch (err) {
      console.error('Checkout error:', err)
      alert(t('checkout_error'))
    }
  }

  // --- Image Handling ---
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const MAX_WIDTH = 200
        const MAX_HEIGHT = 200
        let width = img.width
        let height = img.height

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width
            width = MAX_WIDTH
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height
            height = MAX_HEIGHT
          }
        }

        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx?.drawImage(img, 0, 0, width, height)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7)
        setFormData(prev => ({ ...prev, image: dataUrl }))
      }
      img.src = event.target?.result as string
    }
    reader.readAsDataURL(file)
  }

  // --- Inventory Actions ---
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingItem) {
        await database.updateItem(editingItem.id, formData)
      } else {
        await database.addItem(formData)
      }
      setShowItemModal(false)
      loadData()
    } catch (err) {
      console.error('Error saving item:', err)
      alert(t('save_error'))
    }
  }

  const handleDeleteItem = async (id: string) => {
    if (confirm(t('confirm_delete_item'))) {
      await database.deleteItem(id)
      loadData()
    }
  }

  const openItemModal = (item?: Item) => {
    if (item) {
      setEditingItem(item)
      setFormData({
        name: item.name,
        type: item.type,
        category: item.category ?? 'other',
        productCategory: item.productCategory ?? 'other_product',
        purchasePrice: item.purchasePrice,
        sellingPrice: item.sellingPrice,
        stockQuantity: item.stockQuantity,
        image: item.image ?? ''
      })
    } else {
      setEditingItem(null)
      setFormData({ name: '', type: 'service', category: 'other', productCategory: 'other_product', purchasePrice: 0, sellingPrice: 0, stockQuantity: 0, image: '' })
    }
    setShowItemModal(true)
  }

  // --- Filter Logic ---
  const SERVICE_CAT_VALUES = SERVICE_CATEGORIES.map(c => c.value)
  const PRODUCT_CAT_VALUES = PRODUCT_CATEGORIES.map(c => c.value)

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase())
    if (currentFilter === 'all')     return matchesSearch
    if (currentFilter === 'product') return matchesSearch && item.type === 'product'
    if (currentFilter === 'service') return matchesSearch && item.type === 'service'
    // Service category filter
    if (SERVICE_CAT_VALUES.includes(currentFilter as ServiceCategory))
      return matchesSearch && item.type === 'service' && item.category === currentFilter
    // Product category filter
    if (PRODUCT_CAT_VALUES.includes(currentFilter as ProductCategory))
      return matchesSearch && item.type === 'product' && item.productCategory === currentFilter
    return matchesSearch
  })

  // --- Reports ---
  const todaySales = sales.filter(s => {
    const saleDate = new Date(s.saleDate)
    const today = new Date()
    return saleDate.toDateString() === today.toDateString()
  })

  const todayTotal = todaySales.reduce((sum, s) => sum + s.totalPrice, 0)


  const handleDeleteSale = async (id: string) => {
    if (confirm(t('confirm_delete_sale'))) {
      await database.deleteSale(id)
      loadData()
    }
  }

  return (
    <div className="page-container" dir={dir}>
      <div className="page-header">
        <h2 className="page-title">{t('pos_title')}</h2>
        <div className="tab-buttons">
          <button
            className={`tab-btn ${activeTab === 'pos' ? 'active' : ''}`}
            onClick={() => setActiveTab('pos')}
          >
            {t('tab_pos')}
          </button>
          <button
            className={`tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
            onClick={() => setActiveTab('inventory')}
          >
            {t('tab_inventory')}
          </button>
          <button
            className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            {t('tab_reports')}
          </button>
        </div>
      </div>

      {activeTab === 'pos' && (
        <div className="pos-container">
          <div className="pos-grid-section">
            <div className="pos-filters-bar">
              <input 
                type="text" 
                className="pos-search-input"
                placeholder={t('search_placeholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="filter-chips">
                <button 
                  className={`chip ${currentFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setCurrentFilter('all')}
                >{t('filter_all')}</button>
                <button
                  className={`chip ${currentFilter === 'service' ? 'active' : ''}`}
                  onClick={() => setCurrentFilter('service')}
                >{t('filter_services')}</button>
                <button
                  className={`chip ${currentFilter === 'product' ? 'active' : ''}`}
                  onClick={() => setCurrentFilter('product')}
                >{t('filter_products')}</button>
              </div>
              {/* Service Sub-category Chips */}
              <div className="filter-chips category-chips">
                <span className="chips-group-label">🔧 {lang === 'ar' ? 'خدمات:' : 'Services:'}</span>
                {SERVICE_CATEGORIES.map(cat => {
                  const filterKey = `filter_${cat.value}` as keyof typeof import('../i18n/ar').ar
                  return (
                    <button
                      key={cat.value}
                      className={`chip cat-chip cat-${cat.value} ${currentFilter === cat.value ? 'active' : ''}`}
                      onClick={() => setCurrentFilter(currentFilter === cat.value ? 'all' : cat.value as FilterOption)}
                    >
                      {cat.icon} {t(filterKey)}
                    </button>
                  )
                })}
              </div>
              {/* Product Sub-category Chips */}
              <div className="filter-chips category-chips">
                <span className="chips-group-label">📎 {lang === 'ar' ? 'منتجات:' : 'Produits:'}</span>
                {PRODUCT_CATEGORIES.map(cat => {
                  const filterKey = `filter_${cat.value}` as keyof typeof import('../i18n/ar').ar
                  return (
                    <button
                      key={cat.value}
                      className={`chip cat-chip prod-cat-${cat.value} ${currentFilter === cat.value ? 'active' : ''}`}
                      onClick={() => setCurrentFilter(currentFilter === cat.value ? 'all' : cat.value as FilterOption)}
                    >
                      {cat.icon} {t(filterKey)}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="pos-grid">
              {filteredItems.map(item => {
                const catInfo = item.type === 'service' && item.category
                  ? SERVICE_CATEGORIES.find(c => c.value === item.category)
                  : item.type === 'product' && item.productCategory
                    ? PRODUCT_CATEGORIES.find(c => c.value === item.productCategory)
                    : null
                const isProductCat = item.type === 'product' && !!catInfo
                return (
                  <div
                    key={item.id}
                    className={[
                      'pos-item-card',
                      item.type === 'service'
                        ? `service-card cat-border-${item.category ?? 'other'}`
                        : `product-card prod-border-${item.productCategory ?? 'other_product'}`,
                      item.type === 'product' && item.stockQuantity <= 5 ? 'low-stock' : ''
                    ].join(' ')}
                    onClick={() => addToCart(item)}
                  >
                    <div className="item-image-container">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="item-image" />
                      ) : (
                        <div className="item-placeholder">
                          {catInfo ? catInfo.icon : item.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    {catInfo && (
                      <div className={`item-cat-badge ${isProductCat ? `prod-cat-${item.productCategory}` : `cat-${item.category}`}`}>
                        {catInfo.icon} {t(`filter_${isProductCat ? item.productCategory : item.category}` as keyof typeof import('../i18n/ar').ar)}
                      </div>
                    )}
                    <div className="item-details">
                      <div className="item-name">{item.name}</div>
                      <div className="item-price">{item.sellingPrice} {t('currency')}</div>
                      {item.type === 'product' && (
                        <div className="item-stock">{t('stock_label')}: {item.stockQuantity}</div>
                      )}
                    </div>
                  </div>
                )
              })}
              {filteredItems.length === 0 && (
                <p style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#888', marginTop: '20px' }}>
                  {t('no_results')}
                </p>
              )}
            </div>
          </div>

          <div className="pos-cart-section">
            {/* Invoice Header */}
            <div className="invoice-header">
              <div className="invoice-logo">🧾</div>
              <div className="invoice-title">
                <h3>{t('invoice_title')}</h3>
                <span className="invoice-date">{new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
              {cart.length > 0 && (
                <button className="clear-cart-btn" onClick={() => setCart([])}>
                  {t('clear_all')}
                </button>
              )}
            </div>

            {/* Cart Items */}
            <div className="cart-items">
              {cart.length === 0 ? (
                <div className="empty-cart-state">
                  <div className="empty-cart-icon">🛒</div>
                  <p>{t('empty_cart_msg')}</p>
                </div>
              ) : (
                <>
                  {/* Column Headers */}
                  <div className="cart-header-row">
                    <span>{t('col_item')}</span>
                    <span>{t('col_qty')}</span>
                    <span>{t('col_price')}</span>
                  </div>
                  {cart.map((item, index) => (
                    <div key={item.itemId} className={`cart-item ${index % 2 === 0 ? 'even' : 'odd'}`}>
                      <div className="cart-item-info">
                        <div className="cart-item-badge">{item.type === 'service' ? '🔧' : '📦'}</div>
                        <div>
                          <div className="cart-item-name">{item.name}</div>
                          <div className="cart-item-unit">@{item.unitPrice} {t('currency')} / {lang === 'ar' ? 'وحدة' : 'unité'}</div>
                        </div>
                      </div>
                      <div className="cart-item-actions">
                        <button className="qty-btn minus" onClick={() => changeQuantity(item.itemId, -1)}>−</button>
                        <span className="qty-value">{item.quantity}</span>
                        <button className="qty-btn plus" onClick={() => changeQuantity(item.itemId, 1)}>+</button>
                      </div>
                      <div className="cart-item-right">
                        <div className="cart-item-subtotal">{item.subtotal} دج</div>
                        <button className="remove-btn" onClick={() => removeFromCart(item.itemId)}>✕</button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Divider */}
            {cart.length > 0 && <div className="invoice-divider">- - - - - - - - - - - - - - - - - -</div>}

            {/* Summary & Payment */}
            <div className="cart-summary">
              <div className="summary-row items-count">
                <span>{t('col_item')}</span>
                <span>{cart.length} {lang === 'ar' ? 'صنف' : 'article(s)'} ({cart.reduce((s, i) => s + i.quantity, 0)} {lang === 'ar' ? 'قطعة' : 'pièce(s)'})</span>
              </div>
              <div className="summary-row total">
                <span>{t('total_label')}</span>
                <span>{cartTotal.toLocaleString()} {t('currency')}</span>
              </div>

              <div className="payment-input-group">
                <label>{t('amount_paid_label')}</label>
                <div className="payment-input-wrapper">
                  <span className="currency-badge">دج</span>
                  <input
                    type="number"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value ? Number(e.target.value) : '')}
                    placeholder="0"
                    style={{
                      flex: 1,
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: '#f8fafc',
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      fontFamily: 'Tajawal, sans-serif',
                      padding: '11px 12px',
                      width: '100%',
                      cursor: 'text',
                      pointerEvents: 'auto',
                      userSelect: 'text',
                      WebkitUserSelect: 'text',
                    }}
                  />
                </div>
              </div>

              {typeof amountPaid === 'number' && amountPaid > 0 && (
                <div className={`change-display ${changeDue < 0 ? 'insufficient' : 'sufficient'}`}>
                  <div className="change-icon">{changeDue < 0 ? '⚠️' : '✅'}</div>
                  <div className="change-info">
                    <span className="change-label">{changeDue < 0 ? t('insufficient_label') : t('change_label')}</span>
                    <span className="change-value">{Math.abs(changeDue).toLocaleString()} {t('currency')}</span>
                  </div>
                </div>
              )}

              <button
                className="checkout-btn primary-btn"
                disabled={cart.length === 0}
                onClick={handleCheckout}
              >
                <span className="checkout-icon">✓</span>
                {t('checkout_btn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="inventory-container">
          <div className="section-header">
            <h3>{t('inventory_title')}</h3>
            <button className="primary-btn" onClick={() => openItemModal()}>+ {t('add_new')}</button>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>{t('col_image')}</th>
                <th>{t('col_name')}</th>
                <th>{t('col_type')}</th>
                <th>{t('col_buy_price')}</th>
                <th>{t('col_sell_price')}</th>
                <th>{t('col_stock')}</th>
                <th>{t('col_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id} className={item.type === 'product' && item.stockQuantity <= 5 ? 'low-stock-row' : ''}>
                  <td>
                    {item.image ? (
                      <img src={item.image} alt={item.name} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '5px' }} />
                    ) : (
                      <div style={{ width: '40px', height: '40px', background: '#ddd', borderRadius: '5px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {item.name.charAt(0)}
                      </div>
                    )}
                  </td>
                  <td>{item.name}</td>
                  <td>{item.type === 'product' ? t('type_product') : t('type_service')}</td>
                  <td>{item.type === 'product' ? `${item.purchasePrice} ${t('currency')}` : '-'}</td>
                  <td>{item.sellingPrice} {t('currency')}</td>
                  <td>
                    {item.type === 'service' ? '-' : (
                      <span className={item.stockQuantity <= 5 ? 'warning-text' : ''}>
                        {item.stockQuantity}
                        {item.stockQuantity <= 5 && ' ⚠️'}
                      </span>
                    )}
                  </td>
                  <td>
                    <button className="icon-btn edit" onClick={() => openItemModal(item)}>✏️</button>
                    <button className="icon-btn delete" onClick={() => handleDeleteItem(item.id)}>🗑️</button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center' }}>{t('no_items')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="reports-container">

          {/* Live Summary Cards */}
          <div className="reports-header">
            <h3 className="reports-title">{t('report_title_prefix')} {new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h3>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">🧾</div>
              <div className="stat-title">{t('stat_operations')}</div>
              <div className="stat-value">{todaySales.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">💰</div>
              <div className="stat-title">{t('stat_revenue')}</div>
              <div className="stat-value">{todayTotal.toLocaleString()} {t('currency')}</div>
            </div>
          </div>

          {/* Sales Table */}
          <div className="report-table-header">
            <h3>{t('sales_log_title')}</h3>
            {todaySales.length > 0 && (
              <span className="report-hint">{t('delete_hint')}</span>
            )}
          </div>

          {todaySales.length === 0 ? (
            <div className="report-empty">
              <div className="report-empty-icon">📋</div>
              <p>{t('no_sales')}</p>
              <small>{t('no_sales_hint')}</small>
            </div>
          ) : (
            <div className="report-table-wrapper">
              <table className="data-table report-table">
                <thead>
                  <tr>
                    <th>{t('col_index')}</th>
                    <th>{t('col_time')}</th>
                    <th>{t('col_sold_items')}</th>
                    <th>{t('col_total')}</th>
                    <th>{t('col_delete')}</th>
                  </tr>
                </thead>
                <tbody>
                  {todaySales.map((sale, idx) => (
                    <tr key={sale.id} className="report-row">
                      <td>
                        <span className="row-number">{idx + 1}</span>
                      </td>
                      <td className="sale-time">
                        {new Date(sale.saleDate).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="sale-items">
                        <div className="sale-items-list">
                          {sale.items.map((item, i) => (
                            <span key={i} className="sale-item-badge">
                              {item.type === 'service' ? '🔧' : '📦'} {item.name} × {item.quantity}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="sale-total">{sale.totalPrice.toLocaleString()} {t('currency')}</td>
                      <td>
                        <button
                          className="delete-sale-btn"
                          onClick={() => handleDeleteSale(sale.id)}
                          title="حذف هذه العملية"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="report-totals-row">
                    <td colSpan={3} style={{ textAlign: 'right', fontWeight: 700, color: '#94a3b8' }}>{t('grand_total')}</td>
                    <td className="sale-total" style={{ fontSize: '1.1rem' }}>{todayTotal.toLocaleString()} {t('currency')}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

      {showItemModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{editingItem ? 'تعديل عنصر' : 'إضافة عنصر جديد'}</h3>
            <form onSubmit={handleSaveItem}>
              
              <div className="image-upload-section" style={{ textAlign: 'center', marginBottom: '20px' }}>
                <div 
                  className="image-preview" 
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    width: '120px', height: '120px', margin: '0 auto', border: '2px dashed rgba(255,255,255,0.15)', 
                    borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', overflow: 'hidden', background: 'rgba(30,41,59,0.6)'
                  }}
                >
                  {formData.image ? (
                    <img src={formData.image} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ color: '#64748b', fontSize: '0.85rem', textAlign: 'center', padding: '8px' }}>{t('upload_image')}</span>
                  )}
                </div>
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputRef} 
                  style={{ display: 'none' }} 
                  onChange={handleImageUpload}
                />
                {formData.image && (
                  <button type="button" onClick={() => setFormData({...formData, image: ''})} style={{ color: '#f87171', border: 'none', background: 'none', cursor: 'pointer', marginTop: '5px', fontFamily: 'inherit' }}>{t('remove_image')}</button>
                )}
              </div>

              <div className="form-group">
                <label>{t('item_type_label')}</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value as 'product' | 'service'})}
                >
                  <option value="service">{t('service_option')}</option>
                  <option value="product">{t('product_option')}</option>
                </select>
              </div>

              {/* Category — for services */}
              {formData.type === 'service' && (
                <div className="form-group">
                  <label>{t('cat_label')}</label>
                  <div className="cat-selector">
                    {SERVICE_CATEGORIES.map(cat => (
                      <button
                        key={cat.value}
                        type="button"
                        className={`cat-select-btn cat-${cat.value} ${formData.category === cat.value ? 'selected' : ''}`}
                        onClick={() => setFormData({...formData, category: cat.value})}
                      >
                        {cat.icon}
                        <span>{t(`filter_${cat.value}` as keyof typeof import('../i18n/ar').ar)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Category — for products */}
              {formData.type === 'product' && (
                <div className="form-group">
                  <label>{t('prod_cat_label')}</label>
                  <div className="cat-selector">
                    {PRODUCT_CATEGORIES.map(cat => (
                      <button
                        key={cat.value}
                        type="button"
                        className={`cat-select-btn prod-cat-btn prod-cat-${cat.value} ${formData.productCategory === cat.value ? 'selected' : ''}`}
                        onClick={() => setFormData({...formData, productCategory: cat.value})}
                      >
                        {cat.icon}
                        <span>{t(`filter_${cat.value}` as keyof typeof import('../i18n/ar').ar)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="form-group">
                <label>{t('name_label')}</label>
                <input 
                  type="text" 
                  required 
                  value={formData.name} 
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>

              {formData.type === 'product' && (
                <div className="form-group">
                  <label>{t('buy_price_label')}</label>
                  <input 
                    type="number" 
                    required 
                    min="0"
                    value={formData.purchasePrice} 
                    onChange={(e) => setFormData({...formData, purchasePrice: Number(e.target.value)})}
                  />
                </div>
              )}

              <div className="form-group">
                <label>{t('sell_price_label')}</label>
                <input 
                  type="number" 
                  required 
                  min="0"
                  value={formData.sellingPrice} 
                  onChange={(e) => setFormData({...formData, sellingPrice: Number(e.target.value)})}
                />
              </div>

              {formData.type === 'product' && (
                <div className="form-group">
                  <label>{t('quantity_label')}</label>
                  <input 
                    type="number" 
                    required 
                    min="0"
                    value={formData.stockQuantity} 
                    onChange={(e) => setFormData({...formData, stockQuantity: Number(e.target.value)})}
                  />
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="secondary-btn" onClick={() => setShowItemModal(false)}>
                  {t('cancel_btn')}
                </button>
                <button type="submit" className="primary-btn">
                  {t('save_btn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
