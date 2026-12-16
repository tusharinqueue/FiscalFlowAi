import { useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Check, Image, RotateCcw, Upload, X } from 'lucide-react'
import { DEFAULT_WALLPAPER, WALLPAPER_PRESETS, useTheme } from '../../member3/context/ThemeContext'

const MAX_WALLPAPER_DIM = 1920

function compressWallpaperFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (JPG, PNG, or WebP).'))
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      reject(new Error('Image is too large (max 20 MB).'))
      return
    }

    const objectUrl = URL.createObjectURL(file)
    const img = new window.Image()
    img.onload = () => {
      try {
        const scale = Math.min(1, MAX_WALLPAPER_DIM / Math.max(img.width, img.height))
        const width = Math.max(1, Math.round(img.width * scale))
        const height = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        canvas.getContext('2d').drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      } catch {
        reject(new Error('Could not process this image.'))
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Could not decode the selected image.'))
    }
    img.src = objectUrl
  })
}

export default function WallpaperModal({ isOpen, onClose }) {
  const { wallpaper, setWallpaper, resetWallpaper } = useTheme()
  const [urlInput, setUrlInput] = useState('')
  const [error, setError] = useState('')
  const [loadingUpload, setLoadingUpload] = useState(false)
  const fileInputRef = useRef(null)

  if (!isOpen || typeof document === 'undefined') return null

  const handleApplyUrl = (e) => {
    e.preventDefault()
    const trimmed = urlInput.trim()
    if (!trimmed) {
      setError('Paste an image URL first.')
      return
    }
    if (!/^https?:\/\//i.test(trimmed) && !/^data:image\//i.test(trimmed)) {
      setError('Please enter a valid http(s):// image URL.')
      return
    }
    setError('')
    setWallpaper(trimmed)
    setUrlInput('')
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setLoadingUpload(true)
    try {
      const dataUrl = await compressWallpaperFile(file)
      const saved = setWallpaper(dataUrl)
      if (!saved) {
        setError('Image was applied for this session, but browser storage is full.')
      }
    } catch (err) {
      setError(err.message || 'Could not load image.')
    } finally {
      setLoadingUpload(false)
    }
  }

  return createPortal(
    <div
      className="ff-quick-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Background Wallpaper"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="ff-quick-modal ff-wallpaper-modal">
        <div className="ff-quick-head">
          <div className="ff-quick-brand">
            <span className="ff-wallpaper-badge" aria-hidden="true">
              <Image size={16} />
            </span>
            <div>
              <h2>Background Wallpaper</h2>
              <p className="ff-wallpaper-sub">Choose a scene, paste a URL, or upload your own photo.</p>
            </div>
          </div>
          <button
            type="button"
            className="ff-quick-close"
            aria-label="Close wallpaper settings"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="ff-wallpaper-presets">
          {WALLPAPER_PRESETS.map((preset) => {
            const active = wallpaper === preset.value
            const isGrad = preset.value.startsWith('gradient:')
            const thumbStyle = isGrad
              ? { background: preset.value.slice('gradient:'.length) }
              : { backgroundImage: `url("${preset.value}")` }

            return (
              <button
                key={preset.id}
                type="button"
                className={`ff-wallpaper-preset ${active ? 'active' : ''}`}
                onClick={() => {
                  setError('')
                  setWallpaper(preset.value)
                }}
              >
                <span className="ff-wallpaper-thumb" style={thumbStyle} aria-hidden="true">
                  {active && <Check size={14} />}
                </span>
                <span>{preset.label}</span>
              </button>
            )
          })}
        </div>

        <div className="ff-wallpaper-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            hidden
          />
          <button
            type="button"
            className="ff-wallpaper-upload-btn"
            disabled={loadingUpload}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} aria-hidden="true" />
            {loadingUpload ? 'Loading photo…' : 'Upload Photo from Device'}
          </button>

          {wallpaper !== DEFAULT_WALLPAPER && (
            <button
              type="button"
              className="ff-wallpaper-reset-btn"
              onClick={() => {
                setError('')
                resetWallpaper()
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </button>
          )}
        </div>

        <form className="ff-wallpaper-url-form" onSubmit={handleApplyUrl}>
          <input
            type="url"
            className="ff-wallpaper-url-input"
            placeholder="Or paste image URL (https://...)"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value)
              if (error) setError('')
            }}
          />
          <button type="submit" className="ff-wallpaper-apply-btn">
            Apply URL
          </button>
        </form>

        {error && (
          <p className="ff-wallpaper-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>,
    document.body,
  )
}

