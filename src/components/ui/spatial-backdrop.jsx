const STUDIO_BACKDROP =
  'https://cdn.21st.dev/assets/mirror/ea/ea9270b3b7246283219ac52fa77a1213e9d1efb285d76348d3620609ba6cefa7.jpg'

/**
 * Fixed full-viewport atmospheric backdrop shared across the entire FiscalFlow AI app.
 */
export default function SpatialBackdrop({ src = STUDIO_BACKDROP }) {
  return (
    <div className="ff-spatial-backdrop" aria-hidden="true">
      <img className="ff-spatial-bg" src={src} alt="" fetchPriority="high" />
      <div className="ff-spatial-veil" />
    </div>
  )
}

