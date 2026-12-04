import { useEffect, useRef, useState } from 'react'
import { useCinemaVideo } from '../hooks/useCinemaVideo.js'
import { selwynTributeArtwork } from '../../../data/selwynTributeArtwork.js'

/** Remove only transparent margins while keeping the generated lettering intact. */
function TributeLettering({ artwork, alt, maxWidth, maxHeight }) {
  const [x, y, width, height] = artwork.crop
  return <span className="cinema-tribute-lettering" style={{
    '--tribute-lettering-width': `${Math.min(maxWidth, width / height * maxHeight)}px`,
    '--tribute-lettering-aspect': `${width} / ${height}`,
    '--tribute-lettering-left': `${-x / width * 100}%`,
    '--tribute-lettering-top': `${-y / height * 100}%`,
    '--tribute-lettering-image-width': `${artwork.width / width * 100}%`,
    '--tribute-lettering-image-height': `${artwork.height / height * 100}%`,
  }}>
    <img src={artwork.src} alt={alt} width={artwork.width} height={artwork.height}
      decoding="async" draggable={false} />
  </span>
}

/** Enlarge the local clip within a cinema frame, preserving the complete picture. */
export function CinemaVideoSlide({ slide, holding = false }) {
  const videoRef = useRef(null)
  const viewportRef = useRef(null)
  const source = `${import.meta.env.BASE_URL}${slide.video}`
  const playback = useCinemaVideo(videoRef, { source, holding,
    width: slide.videoWidth || 360, height: slide.videoHeight || 640 })
  const [available, setAvailable] = useState({ width: 3400, height: 1600 })
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const observer = new ResizeObserver(() => {
      const style = getComputedStyle(viewport)
      setAvailable({
        width: Math.max(1, viewport.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)),
        height: Math.max(1, viewport.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)),
      })
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])
  // Crop only the clip's baked-in black bands; retain the original local file.
  const [cropX, cropY, cropWidth, cropHeight] = slide.videoCrop || [0, 0, playback.width, playback.height]
  const scale = Math.min(slide.videoScale || 1, available.width / cropWidth, available.height / cropHeight)
  const title = slide.heading?.join(' ') || 'Rocky'
  const tribute = slide.tribute === 'selwyn'

  return <div className={`slide-content cinema-video-content${tribute ? ' cinema-video-content--tribute' : ''}`}>
    {tribute ? <h2 id={`${slide.id}-heading`} className="cinema-tribute-heading">
      <TributeLettering artwork={selwynTributeArtwork.name} alt="Selwyn Scott" maxWidth={1800} maxHeight={250} />
    </h2> : <h2 id={`${slide.id}-heading`} className="visually-hidden">{title}</h2>}
    <div ref={viewportRef} className="cinema-video-viewport">
      <div className="cinema-screen" style={{
        '--cinema-video-width': `${cropWidth * scale}px`,
        '--cinema-video-height': `${cropHeight * scale}px`,
      }}>
        <div className="cinema-video-picture">
        <video ref={videoRef} src={source} playsInline preload="metadata"
          width={slide.videoWidth || 360} height={slide.videoHeight || 640}
          style={{ width: `${playback.width / cropWidth * 100}%`, height: `${playback.height / cropHeight * 100}%`,
            left: `${-cropX / cropWidth * 100}%`, top: `${-cropY / cropHeight * 100}%` }}
          aria-label={`${title} video`} disablePictureInPicture controlsList="nofullscreen nodownload noremoteplayback">
          Your browser cannot play this video.
        </video>
        </div>
        {playback.error ? <div className="cinema-video-overlay" role="alert">
          <p>{playback.error}</p>
          <button type="button" onClick={playback.retry}>Try again</button>
        </div> : playback.blocked ? <div className="cinema-video-overlay">
          <button type="button" onClick={playback.toggle}>Play film</button>
        </div> : !playback.ready && <p className="cinema-video-loading" role="status">Loading film…</p>}
      </div>
    </div>
    {tribute && <p className="cinema-tribute-thanks">
      <TributeLettering artwork={selwynTributeArtwork.thanks} alt="thank you" maxWidth={1050} maxHeight={200} />
    </p>}
    <div className="cinema-video-controls" aria-label="Film playback">
      <button type="button" onClick={playback.toggle} disabled={Boolean(playback.error)}>
        {playback.ended ? 'Play again' : playback.playing ? 'Pause' : 'Play'}
      </button>
      <button type="button" onClick={playback.restart} disabled={!playback.ready}>Restart</button>
      <button type="button" onClick={playback.toggleMuted} aria-pressed={playback.muted}>
        {playback.muted ? 'Unmute' : 'Mute'}
      </button>
    </div>
  </div>
}
