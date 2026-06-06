/* eslint-disable @typescript-eslint/explicit-function-return-type */
import React, { useState, useEffect } from 'react'
import { database } from '../utils/database'

interface Website {
  id: string
  name: string
  url: string
  username?: string
  password?: string
  createdAt: string
}

function WebsitesPage(): React.JSX.Element {
  const [websites, setWebsites] = useState<Website[]>([])
  const [showModal, setShowModal] = useState(false)
  const [editingWebsite, setEditingWebsite] = useState<Website | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    username: '',
    password: ''
  })

  useEffect(() => {
    loadWebsites()
  }, [])

  async function loadWebsites() {
    try {
      const data = await database.getWebsites()
      setWebsites(data)
    } catch (error) {
      console.error('Error loading websites:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingWebsite) {
        await database.updateWebsite(editingWebsite.id, formData)
      } else {
        await database.addWebsite(formData)
      }
      setShowModal(false)
      setEditingWebsite(null)
      setFormData({
        name: '',
        url: '',
        username: '',
        password: ''
      })
      loadWebsites()
    } catch (error) {
      console.error('Error saving website:', error)
    }
  }

  const handleEdit = (website: Website) => {
    setEditingWebsite(website)
    setFormData({
      name: website.name,
      url: website.url,
      username: website.username || '',
      password: website.password || ''
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الموقع؟')) {
      try {
        await database.deleteWebsite(id)
        loadWebsites()
      } catch (error) {
        console.error('Error deleting website:', error)
      }
    }
  }

  const openWebsite = (url: string) => {
    window.open(url, '_blank')
  }

  const copyPassword = (password: string) => {
    navigator.clipboard.writeText(password)
    alert('تم نسخ كلمة المرور')
  }

  const openModal = () => {
    setEditingWebsite(null)
    setFormData({
      name: '',
      url: '',
      username: '',
      password: ''
    })
    setShowModal(true)
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">إدارة المواقع</h2>
        <button className="primary-btn" onClick={openModal}>
          + إضافة موقع
        </button>
      </div>

      <div className="websites-grid">
        {websites.map((website) => (
          <div key={website.id} className="website-card">
            <div className="website-header">
              <div className="website-icon">🌐</div>
              <h3>{website.name}</h3>
            </div>

            <div className="website-details">
              <p className="website-url">
                <a href={website.url} target="_blank" rel="noopener noreferrer">
                  {website.url}
                </a>
              </p>
              {website.username && (
                <p className="website-username">
                  <span>اسم المستخدم:</span> {website.username}
                </p>
              )}
              {website.password && (
                <p className="website-password">
                  <span>كلمة المرور:</span> {'*'.repeat(8)}
                </p>
              )}
            </div>

            <div className="website-actions">
              <button
                className="action-btn"
                onClick={() => openWebsite(website.url)}
                title="فتح الموقع"
              >
                🚀 فتح
              </button>
              {website.password && (
                <button
                  className="action-btn"
                  onClick={() => copyPassword(website.password!)}
                  title="نسخ كلمة المرور"
                >
                  📋 نسخ
                </button>
              )}
              <button className="action-btn edit" onClick={() => handleEdit(website)} title="تعديل">
                ✏️ تعديل
              </button>
              <button
                className="action-btn delete"
                onClick={() => handleDelete(website.id)}
                title="حذف"
              >
                🗑️ حذف
              </button>
            </div>
          </div>
        ))}
      </div>

      {websites.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🌐</div>
          <h3>لا توجد مواقع محفوظة</h3>
          <p>ابدأ بإضافة المواقع التي تستخدمها بشكل متكرر</p>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{editingWebsite ? 'تعديل بيانات الموقع' : 'إضافة موقع جديد'}</h3>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label>اسم الموقع</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="مثال: Facebook"
                />
              </div>
              <div className="form-group">
                <label>الرابط (URL)</label>
                <input
                  type="url"
                  required
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://example.com"
                />
              </div>
              <div className="form-group">
                <label>اسم المستخدم (اختياري)</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="username@example.com"
                />
              </div>
              <div className="form-group">
                <label>كلمة المرور (اختياري)</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="********"
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="secondary-btn" onClick={() => setShowModal(false)}>
                  إلغاء
                </button>
                <button type="submit" className="primary-btn">
                  {editingWebsite ? 'تحديث' : 'إضافة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default WebsitesPage
