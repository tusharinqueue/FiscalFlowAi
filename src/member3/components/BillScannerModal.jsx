import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  Plus,
  ReceiptText,
  ScanLine,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { readImageAsBase64, scanBillImage } from '../services/geminiBillScanner'

const MAX_CAPTURE_DIM = 1600

export default function BillScannerModal({ isOpen, members, onAddBill, onClose }) {
  const [cameraActive, setCameraActive] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [imagePayload, setImagePayload] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState('')

  const [billTitle, setBillTitle] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [items, setItems] = useState([])

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const fileInputRef = useRef(null)
  const scanAbortRef = useRef(null)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setCameraActive(false)
  }, [])

  const handleClose = useCallback(() => {
    scanAbortRef.current?.abort()
    scanAbortRef.current = null
    stopCamera()
    setPreviewUrl('')
    setImagePayload(null)
    setScanning(false)
    setError('')
    setBillTitle('')
    setPaidBy('')
    setItems([])
    onClose()
  }, [onClose, stopCamera])

  // Attach active MediaStream once the <video> element mounts
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [cameraActive])

  // Cleanup camera, abort in-flight scans, and listen for Escape when open
  useEffect(() => {
    if (!isOpen) {
      stopCamera()
      return
    }
    const onKeyDown = e => {
      if (e.key === 'Escape') {
        handleClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      scanAbortRef.current?.abort()
      stopCamera()
    }
  }, [isOpen, handleClose, stopCamera])

  const { billTotal, memberShares, uniqueParticipants } = useMemo(() => {
    const shares = {}
    members.forEach(m => { shares[m] = 0 })

    let total = 0
    const participantSet = new Set()

    items.forEach(item => {
      const rowTotal = Math.max(0, Number(item.totalPrice) || 0)
      const sharedBy = Array.isArray(item.splitAmong) ? item.splitAmong : []
      total += rowTotal
      if (rowTotal > 0 && sharedBy.length > 0) {
        const perPerson = rowTotal / sharedBy.length
        sharedBy.forEach(m => {
          shares[m] = (shares[m] ?? 0) + perPerson
          participantSet.add(m)
        })
      }
    })

    return {
      billTotal: Number(total.toFixed(2)),
      memberShares: shares,
      uniqueParticipants: Array.from(participantSet),
    }
  }, [items, members])

  if (!isOpen) return null

  async function handleOpenCamera() {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not supported in this browser. Please upload a bill photo instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      streamRef.current = stream
      setPreviewUrl('')
      setImagePayload(null)
      setCameraActive(true)
    } catch {
      setError('Could not access camera. Please allow camera permission or upload a bill photo.')
    }
  }

  function handleCapturePhoto() {
    const video = videoRef.current
    if (!video || !video.videoWidth) return

    const scale = Math.min(1, MAX_CAPTURE_DIM / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale))
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale))
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    setPreviewUrl(dataUrl)
    setImagePayload({
      base64Data: dataUrl.split(',')[1],
      mimeType: 'image/jpeg',
    })
    stopCamera()
  }

  async function handleFileSelect(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setError('')
    stopCamera()
    try {
      const payload = await readImageAsBase64(file)
      setImagePayload(payload)
      setPreviewUrl(`data:${payload.mimeType};base64,${payload.base64Data}`)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleScanBill() {
    if (!imagePayload) {
      setError('Capture or upload a bill photo first.')
      return
    }
    scanAbortRef.current?.abort()
    const controller = new AbortController()
    scanAbortRef.current = controller

    setScanning(true)
    setError('')
    try {
      const result = await scanBillImage(imagePayload, controller.signal)
      if (controller.signal.aborted) return
      setBillTitle(result.title)
      setItems(
        result.items.map(item => ({
          ...item,
          splitAmong: [...members],
        })),
      )
      if (!paidBy && members.length > 0) {
        setPaidBy(members[0])
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.message || 'Failed to scan bill.')
      }
    } finally {
      if (scanAbortRef.current === controller) {
        scanAbortRef.current = null
        setScanning(false)
      }
    }
  }

  function updateItem(id, patch) {
    setItems(prev =>
      prev.map(item => {
        if (item.id !== id) return item
        const updated = { ...item, ...patch }
        if ('quantity' in patch || 'unitPrice' in patch) {
          const qty = Math.max(0, Number(updated.quantity) || 0)
          const price = Math.max(0, Number(updated.unitPrice) || 0)
          updated.totalPrice = Number((qty * price).toFixed(2))
        }
        return updated
      }),
    )
  }

  function toggleItemMember(id, memberName) {
    setItems(prev =>
      prev.map(item => {
        if (item.id !== id) return item
        const exists = item.splitAmong.includes(memberName)
        const nextSplit = exists
          ? item.splitAmong.filter(m => m !== memberName)
          : [...item.splitAmong, memberName]
        return { ...item, splitAmong: nextSplit }
      }),
    )
  }

  function addBlankItem() {
    setItems(prev => [
      ...prev,
      {
        id: `${Date.now()}-${prev.length}`,
        name: '',
        quantity: 1,
        unitPrice: 0,
        totalPrice: 0,
        splitAmong: [...members],
      },
    ])
  }

  function removeItem(id) {
    setItems(prev => prev.filter(item => item.id !== id))
  }

  function splitAllEqually() {
    setItems(prev => prev.map(item => ({ ...item, splitAmong: [...members] })))
  }

  function handleSaveBill(e) {
    e.preventDefault()

    const trimmedTitle = billTitle.trim()
    if (!trimmedTitle) {
      setError('Please enter a bill title.')
      return
    }
    if (!paidBy) {
      setError('Please select who paid this bill.')
      return
    }
    if (items.length === 0 || billTotal <= 0) {
      setError('Add at least one item with a price greater than 0.')
      return
    }

    const invalidItem = items.find(
      item => !item.name.trim() || Number(item.totalPrice) <= 0 || item.splitAmong.length === 0,
    )
    if (invalidItem) {
      setError('Every item needs a name, a positive price, and at least one member sharing it.')
      return
    }

    // Round individual shares cleanly and keep sum matching billTotal
    const activeEntries = Object.entries(memberShares).filter(([, val]) => val > 0.001)
    const roundedShares = {}
    let runningSum = 0
    activeEntries.forEach(([memberName, val], idx) => {
      if (idx === activeEntries.length - 1) {
        roundedShares[memberName] = Number(Math.max(0, billTotal - runningSum).toFixed(2))
      } else {
        const rounded = Number(val.toFixed(2))
        roundedShares[memberName] = rounded
        runningSum += rounded
      }
    })

    onAddBill({
      title: trimmedTitle,
      amount: billTotal,
      paidBy,
      splitAmong: uniqueParticipants,
      expenseType: 'bill',
      items: items.map(item => ({
        name: item.name.trim(),
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        totalPrice: Number(item.totalPrice) || 0,
        splitAmong: [...item.splitAmong],
      })),
      memberShares: roundedShares,
    })

    handleClose()
  }

  return createPortal(
    <div
      className="m3-bill-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="m3-bill-modal-title"
      onClick={e => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div className="m3-bill-modal" onClick={e => e.stopPropagation()}>
        <div className="m3-bill-modal__header">
          <div className="m3-bill-modal__title-wrap">
            <span className="m3-bill-modal__icon" aria-hidden="true">
              <ReceiptText size={20} />
            </span>
            <div>
              <h2 id="m3-bill-modal-title">Scan Bill &amp; Split Items</h2>
              <p>Capture a receipt photo and let Gemini extract every item.</p>
            </div>
          </div>
          <button
            type="button"
            className="m3-bill-close"
            aria-label="Close bill scanner"
            onClick={handleClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="m3-bill-error" role="alert">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Step 1: Camera & Photo Controls */}
        <div className="m3-bill-capture-bar">
          <button type="button" className="m3-chip-btn" onClick={handleOpenCamera}>
            <Camera size={15} aria-hidden="true" />
            <span>{cameraActive ? 'Camera Active' : 'Open Camera'}</span>
          </button>

          <button
            type="button"
            className="m3-chip-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} aria-hidden="true" />
            <span>Upload Bill Photo</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />

          {imagePayload && (
            <button
              type="button"
              className="m3-btn-add m3-bill-scan-btn"
              onClick={handleScanBill}
              disabled={scanning}
            >
              {scanning ? (
                <>
                  <Loader2 size={15} className="m3-spin" aria-hidden="true" />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <ScanLine size={15} aria-hidden="true" />
                  <span>{items.length > 0 ? 'Re-scan Bill' : 'Scan Bill'}</span>
                </>
              )}
            </button>
          )}
        </div>

        {cameraActive && (
          <div className="m3-camera-box">
            <video ref={videoRef} autoPlay playsInline muted className="m3-camera-video" />
            <div className="m3-camera-actions">
              <button type="button" className="m3-btn-add" onClick={handleCapturePhoto}>
                <Camera size={15} aria-hidden="true" />
                <span>Capture Photo</span>
              </button>
              <button type="button" className="m3-chip-btn" onClick={stopCamera}>
                Cancel Camera
              </button>
            </div>
          </div>
        )}

        {previewUrl && !cameraActive && (
          <div className="m3-bill-preview">
            <img src={previewUrl} alt="Captured bill preview" />
          </div>
        )}

        {/* Step 2: Scanned Items & Distribution Form */}
        {items.length > 0 && (
          <form className="m3-bill-form" onSubmit={handleSaveBill}>
            <div className="m3-bill-meta-grid">
              <div className="m3-bill-field">
                <label htmlFor="m3-bill-title">Bill Title</label>
                <input
                  id="m3-bill-title"
                  type="text"
                  value={billTitle}
                  onChange={e => setBillTitle(e.target.value)}
                  placeholder="e.g. Supermarket Shopping"
                />
              </div>
              <div className="m3-bill-field">
                <label htmlFor="m3-bill-payer">Paid By</label>
                <select
                  id="m3-bill-payer"
                  value={paidBy}
                  onChange={e => setPaidBy(e.target.value)}
                >
                  <option value="">Who paid?</option>
                  {members.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="m3-bill-items-head">
              <h3>Scanned Items ({items.length})</h3>
              <div className="m3-bill-items-tools">
                <button type="button" className="m3-chip-btn" onClick={splitAllEqually}>
                  Split All Equally
                </button>
                <button type="button" className="m3-chip-btn" onClick={addBlankItem}>
                  <Plus size={14} aria-hidden="true" />
                  <span>Add Item</span>
                </button>
              </div>
            </div>

            <div className="m3-bill-items-list">
              {items.map(item => (
                <div key={item.id} className="m3-bill-item-card">
                  <div className="m3-bill-item-row">
                    <input
                      type="text"
                      className="m3-bill-item-name"
                      aria-label="Item name"
                      placeholder="Item name"
                      value={item.name}
                      onChange={e => updateItem(item.id, { name: e.target.value })}
                    />
                    <input
                      type="number"
                      className="m3-bill-item-num"
                      aria-label="Quantity"
                      min="0.01"
                      step="any"
                      value={item.quantity}
                      onChange={e => updateItem(item.id, { quantity: e.target.value })}
                      title="Quantity"
                    />
                    <input
                      type="number"
                      className="m3-bill-item-num"
                      aria-label="Price per unit"
                      min="0"
                      step="any"
                      value={item.unitPrice}
                      onChange={e => updateItem(item.id, { unitPrice: e.target.value })}
                      title="Price of each"
                    />
                    <span className="m3-bill-item-total">
                      ₹{Number(item.totalPrice || 0).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      className="m3-btn-delete"
                      aria-label={`Remove ${item.name || 'item'}`}
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="m3-bill-item-split">
                    <span>Split between:</span>
                    <div className="m3-bill-member-pills">
                      {members.map(m => {
                        const checked = item.splitAmong.includes(m)
                        return (
                          <button
                            key={m}
                            type="button"
                            aria-pressed={checked}
                            className={`m3-bill-member-pill ${checked ? 'selected' : ''}`}
                            onClick={() => toggleItemMember(item.id, m)}
                          >
                            {checked && <Check size={12} aria-hidden="true" />}
                            <span>{m}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="m3-bill-summary-bar">
              <div className="m3-bill-shares">
                {members.map(m => (
                  <span key={m} className="m3-bill-share-chip">
                    {m}: <strong>₹{(memberShares[m] || 0).toFixed(2)}</strong>
                  </span>
                ))}
              </div>
              <div className="m3-bill-footer-actions">
                <span className="m3-bill-grand-total">Total: ₹{billTotal.toFixed(2)}</span>
                <button type="submit" className="m3-btn-add">
                  Save Bill Expense
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  )
}
