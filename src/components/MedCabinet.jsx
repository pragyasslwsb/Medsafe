import { useEffect, useState } from 'react'
import { useLanguage } from '../i18n.js'
import './MedCabinet.css'

const STORAGE_KEY = 'medsafe_pill_cabinet_v1'

const LABELS = [
  'Daily Care',
  'BP / Heart',
  'Diabetes',
  'Fever / Pain',
  'Antibiotic',
  'Gastric / Acidity',
  'Vitamin / Supplement',
  'First Aid'
]

export default function MedCabinet({ medicines = [] }) {
  const { t } = useLanguage()

  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [name, setName] = useState('')
  const [label, setLabel] = useState('Daily Care')
  const [stock, setStock] = useState('10')
  const [dailyDose, setDailyDose] = useState('1')
  const [expiryDate, setExpiryDate] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // ignore storage errors
    }
  }, [items])

  const handleAdd = (e) => {
    e.preventDefault()
    if (!name.trim()) return

    const initialStock = Math.max(0, parseInt(stock, 10) || 0)
    const newItem = {
      id: Date.now().toString(),
      name: name.trim(),
      label: label || 'Daily Care',
      stock: initialStock,
      maxStock: Math.max(initialStock, 10),
      dailyDose: Math.max(1, parseInt(dailyDose, 10) || 1),
      expiryDate: expiryDate || ''
    }

    setItems((prev) => [newItem, ...prev])
    setName('')
    setLabel('Daily Care')
    setStock('10')
    setDailyDose('1')
    setExpiryDate('')
  }

  const importFromPrescription = () => {
    if (!Array.isArray(medicines) || medicines.length === 0) return
    const existingNames = new Set(items.map((i) => i.name.toLowerCase()))
    const toAdd = medicines
      .map((m) => m.name || m.medicine || '')
      .filter((n) => n && !existingNames.has(n.toLowerCase()))
      .map((n, idx) => ({
        id: `${Date.now()}-${idx}`,
        name: n,
        label: 'Prescription',
        stock: 10,
        maxStock: 10,
        dailyDose: 1,
        expiryDate: ''
      }))
    if (toAdd.length > 0) setItems((prev) => [...toAdd, ...prev])
  }

  const takeOneDose = (id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, stock: Math.max(0, item.stock - 1) } : item
      )
    )
  }

  const addRefillStrip = (id) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item
        const nextStock = item.stock + 10
        return { ...item, stock: nextStock, maxStock: Math.max(item.maxStock || 10, nextStock) }
      })
    )
  }

  const deleteItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const evaluateStatus = (item) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    if (item.expiryDate) {
      const exp = new Date(`${item.expiryDate}T00:00:00`)
      const daysToExpiry = Math.ceil((exp - today) / (1000 * 60 * 60 * 24))
      if (daysToExpiry < 0) {
        return { level: 'danger', badge: t('Expired — Do Not Use'), daysLeft: 0 }
      }
      if (daysToExpiry <= 30) {
        return {
          level: 'warn',
          badge: t('Expires in {days}d', { days: daysToExpiry }),
          daysLeft: Math.floor(item.stock / item.dailyDose)
        }
      }
    }

    const daysLeft = Math.floor(item.stock / item.dailyDose)
    if (item.stock === 0) {
      return { level: 'danger', badge: t('Out of Stock'), daysLeft: 0 }
    }
    if (daysLeft <= 4) {
      return { level: 'warn', badge: t('Low Stock ({days}d left)', { days: daysLeft }), daysLeft }
    }
    return { level: 'ok', badge: t('Safe & Stocked'), daysLeft }
  }

  const alertsCount = items.filter((i) => evaluateStatus(i).level !== 'ok').length

  return (
    <section className="cab-container">
      <div className="cab-banner">
        <div>
          <span className="cab-banner-tag">{t('Home Medicine Inventory')}</span>
          <h2>{t('Pill Stock, Refill & Expiry Tracker')}</h2>
          <p>{t('Organize medicines by label, track strip counts, and catch expiry dates early.')}</p>
        </div>
        <div className="cab-stats-row">
          <div className="cab-stat-pill">
            <span className="cab-stat-num">{items.length}</span>
            <span>{t('Total Meds')}</span>
          </div>
          <div className="cab-stat-pill">
            <span className="cab-stat-num">{alertsCount}</span>
            <span>{t('Active Alerts')}</span>
          </div>
        </div>
      </div>

      <form className="cab-form-card" onSubmit={handleAdd}>
        <div className="cab-form-header">
          <h3 className="cab-form-title">{t('Add Medicine to Cabinet')}</h3>
          {Array.isArray(medicines) && medicines.length > 0 && (
            <button type="button" className="cab-btn-refill" onClick={importFromPrescription}>
              + {t('Sync from Prescription ({count})', { count: medicines.length })}
            </button>
          )}
        </div>

        <div className="cab-form-grid">
          <label className="cab-field">
            {t('Medicine Name *')}
            <input
              className="cab-input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('e.g. Telma 40 / Pan-D')}
            />
          </label>

          <label className="cab-field">
            {t('Category Label')}
            <select
              className="cab-input"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            >
              {LABELS.map((lbl) => (
                <option key={lbl} value={lbl}>{t(lbl)}</option>
              ))}
            </select>
          </label>

          <label className="cab-field">
            {t('Tablets Available')}
            <input
              type="number"
              min="0"
              className="cab-input"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
            />
          </label>

          <label className="cab-field">
            {t('Tablets / Day')}
            <input
              type="number"
              min="1"
              className="cab-input"
              value={dailyDose}
              onChange={(e) => setDailyDose(e.target.value)}
            />
          </label>

          <label className="cab-field">
            {t('Strip Expiry Date')}
            <input
              type="date"
              className="cab-input"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </label>
        </div>

        <button type="submit" className="cab-add-btn">+ {t('Save to Med Cabinet')}</button>
      </form>

      {items.length === 0 ? (
        <div className="cab-form-card" style={{ textAlign: 'center', color: '#64748b' }}>
          {t('Your medicine cabinet is empty. Add your daily medicines with a category label above!')}
        </div>
      ) : (
        <div className="cab-grid">
          {items.map((item) => {
            const status = evaluateStatus(item)
            const maxVal = Math.max(item.maxStock || 10, item.stock, 1)
            const pct = Math.min(100, Math.round((item.stock / maxVal) * 100))
            const itemLabelText = t(item.label || 'Daily Care')
            const waOrderText = encodeURIComponent(
              `${t('Hello, I need to reorder medicine:')}\n• ${item.name} [${itemLabelText}] (1-2 ${t('strips')})\n${t('Sent via MedSafe')}`
            )

            return (
              <div key={item.id} className={`cab-item-card ${status.level === 'ok' ? '' : status.level}`}>
                <div>
                  <div className="cab-item-top">
                    <div>
                      <span className="cab-label-pill">{itemLabelText}</span>
                      <h4 className="cab-item-name">{item.name}</h4>
                    </div>
                    <span className={`cab-status-badge badge-${status.level}`}>{status.badge}</span>
                  </div>

                  <div className="cab-stock-bar-wrap">
                    <div className="cab-stock-bar-meta">
                      <span>{t('{count} tablets left', { count: item.stock })}</span>
                      <span>~{t('{days} days supply', { days: status.daysLeft })}</span>
                    </div>
                    <div className="cab-stock-track">
                      <div
                        className={`cab-stock-fill fill-${status.level}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="cab-item-details">
                    <span><strong>{t('Dose')}:</strong> {t('{dose} / day', { dose: item.dailyDose })}</span>
                    <span><strong>{t('Expiry')}:</strong> {item.expiryDate || t('Not set')}</span>
                  </div>
                </div>

                <div className="cab-actions">
                  <button type="button" className="cab-btn-dose" onClick={() => takeOneDose(item.id)}>
                    {t('-1 Taken')}
                  </button>
                  <button type="button" className="cab-btn-refill" onClick={() => addRefillStrip(item.id)}>
                    {t('+10 Refill')}
                  </button>
                  <a
                    href={`https://wa.me/?text=${waOrderText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cab-btn-order"
                  >
                    {t('Order')}
                  </a>
                  <button type="button" className="cab-btn-del" onClick={() => deleteItem(item.id)}>
                    {t('Delete')}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
