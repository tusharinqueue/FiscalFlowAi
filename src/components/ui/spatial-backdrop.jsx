import { useState, useEffect } from 'react'
import { DEFAULT_WALLPAPER, useTheme } from '../../member3/context/ThemeContext'

/**
 * Fixed full-viewport atmospheric backdrop shared across the entire FiscalFlow AI app.
 * Reads the persisted custom wallpaper or preset from ThemeContext.
 */
export default function SpatialBackdrop({ src }) {
  const { wallpaper } = useTheme()
  const activeWallpaper = src || wallpaper || DEFAULT_WALLPAPER
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [activeWallpaper])

  const isGradient = activeWallpaper.startsWith('gradient:')
  const gradientBg = isGradient ? activeWallpaper.slice('gradient:'.length) : undefined
  const resolvedSrc = imgFailed ? DEFAULT_WALLPAPER : activeWallpaper

  return (
    <div className="ff-spatial-backdrop" aria-hidden="true">
      {isGradient ? (
        <div
          className="ff-spatial-bg ff-spatial-bg--gradient"
          style={{ background: gradientBg }}
        />
      ) : (
        <img
          className="ff-spatial-bg"
          src={resolvedSrc}
          alt=""
          fetchPriority="high"
          onError={() => setImgFailed(true)}
        />
      )}
      <div className="ff-spatial-veil" />
    </div>
  )
}
