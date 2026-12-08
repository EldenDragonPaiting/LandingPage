import { useRef, useState } from 'react';
import type { KeyboardEvent, TouchEvent } from 'react';
import type { StudioContent } from '../types/studio';
import { nextGalleryIndex } from '../lib/gallery';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function WorkshopGallery({ content }: { content: NonNullable<StudioContent['gallery']> }) {
  const [index, setIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const { images } = content;
  if (!images.length) return null;
  const current = index % images.length;
  const image = images[current];

  function move(direction: -1 | 1) {
    setIndex(previous => nextGalleryIndex(previous, direction, images.length));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
    if (event.key === 'Home') setIndex(0);
    if (event.key === 'End') setIndex(images.length - 1);
  }

  function handleTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = touchStart.current;
    const end = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !end) return;
    const horizontal = end.clientX - start.x;
    const vertical = end.clientY - start.y;
    if (Math.abs(horizontal) > 50 && Math.abs(horizontal) > Math.abs(vertical)) {
      move(horizontal < 0 ? 1 : -1);
    }
  }

  return (
    <section className="workshop-gallery section-space" id="galeria" aria-labelledby="gallery-title" aria-roledescription="carrossel" onKeyDown={handleKeyDown}>
      <div className="container workshop-gallery-grid">
        <div className="gallery-intro section-heading">
          <p className="eyebrow">GALERIA DE FOTOS</p>
          <h2 id="gallery-title">{content.title}</h2>
          <p>{content.description}</p>
        </div>
        <div className="gallery-content">
          <div className="gallery-stage">
            <div className="gallery-controls" role="group" aria-label="Navegar pelas fotos">
              <button type="button" onClick={() => move(-1)} disabled={images.length < 2} aria-label="Foto anterior"><ChevronLeft size={24} aria-hidden="true" /></button>
            </div>
            <figure className="gallery-frame" role="group" aria-roledescription="slide" aria-label={`Foto ${current + 1} de ${images.length}`}>
            <a className="gallery-photo" href={image.src} target="_blank" rel="noopener noreferrer" aria-label={`Ampliar foto: ${image.label} (abre em nova aba)`}
              onTouchStart={event => { const touch = event.touches[0]; touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null; }}
              onTouchEnd={handleTouchEnd} onTouchCancel={() => { touchStart.current = null; }}>
              <img key={image.src} src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" draggable={false} />
            </a>
            <figcaption><span>{image.label}</span><span role="status" aria-live="polite" aria-atomic="true">Foto {current + 1} de {images.length}</span></figcaption>
            </figure>
            <div className="gallery-controls" role="group" aria-label="Navegar pelas fotos">
              <button type="button" onClick={() => move(1)} disabled={images.length < 2} aria-label="Próxima foto"><ChevronRight size={24} aria-hidden="true" /></button>
            </div>
          </div>
          {images.length > 1 && <div className="gallery-thumbnails" role="group" aria-label="Escolher foto">
            {images.map((photo, photoIndex) => <button type="button" key={photo.src} aria-label={`Ver foto ${photoIndex + 1}: ${photo.label}`} aria-pressed={current === photoIndex} onClick={() => setIndex(photoIndex)}>
              <img src={photo.src} alt="" width={photo.width} height={photo.height} loading="lazy" draggable={false} />
            </button>)}
          </div>}
        </div>
        <div className="gallery-print-grid" aria-hidden="true">
          {images.map(photo => <figure className="gallery-print-card" key={photo.src}><img src={photo.src} alt="" width={photo.width} height={photo.height} /><figcaption>{photo.label}</figcaption></figure>)}
        </div>
      </div>
    </section>
  );
}
