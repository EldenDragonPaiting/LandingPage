import { useState } from 'react';
import { CalendarDays, Instagram, MapPin, Paintbrush } from 'lucide-react';
import type { Course, StudioContent } from '../types/studio';
import { formatCourseDate, isExternalUrl } from '../lib/catalog';

export function Hero({ brand, hero, courses }: { brand: StudioContent['brand']; hero: StudioContent['hero']; courses: Course[] }) {
  const [imageIndex, setImageIndex] = useState(0);
  const image = hero.images[imageIndex] ?? hero.images[0];
  const course = courses.find(item => item.id === image?.courseId);
  return (
    <section className="hero" id="topo" aria-labelledby="studio-title">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" />{hero.eyebrow}</p>
          <h1 id="studio-title">{brand.name}</h1>
          <div className="hero-ornament" aria-hidden="true"><span /><Paintbrush size={21} strokeWidth={1.3} /><span /></div>
          <p className="hero-description">{hero.description}</p>
          <div className="hero-actions">
            {course ? <a className="button button-gold" href={`#title-${course.id}`} aria-label={`Ver detalhes do workshop: ${course.title}`}><CalendarDays size={19} aria-hidden="true" />Inscrições</a> : <button className="button button-gold" type="button" disabled><CalendarDays size={19} aria-hidden="true" />Inscrições</button>}
            <a className="text-link" href="#materiais">Explorar materiais</a>
            {isExternalUrl(brand.instagramUrl) && <a className="text-link hero-instagram" href={brand.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label={`${brand.instagramHandle} no Instagram (abre em nova aba)`}><Instagram size={18} aria-hidden="true" />{brand.instagramHandle}</a>}
          </div>
          {course && !isExternalUrl(course.enrollmentUrl) && <p className="hero-enrollment-pending">Inscrições em breve.</p>}
          {course && <div className="hero-event"><span className="mini-label">CURSO SELECIONADO</span><p><CalendarDays size={16} aria-hidden="true" />{formatCourseDate(course.date)}</p><p><MapPin size={16} aria-hidden="true" />{course.location}</p></div>}
        </div>
        <div className="hero-gallery">
          {hero.images.length > 1 && <div className="poster-selectors" role="group" aria-label="Escolher cartaz do curso">{hero.images.map((item, index) => {
            const posterCourse = courses.find(entry => entry.id === item.courseId);
            const [, month, day] = posterCourse?.date.split('-') ?? [];
            const tabLabel = posterCourse && item.label ? `${item.label} · ${day}/${month}` : item.label ?? `Cartaz ${index + 1}`;
            return <button type="button" key={item.src} aria-pressed={imageIndex === index} onClick={() => setImageIndex(index)}>{tabLabel}</button>;
          })}</div>}
          {image && <figure className="poster-frame">
            <div className="poster-topline"><span>APRENDER FAZ PARTE DA ARTE</span></div>
            <a className="poster-media" href={image.src} target="_blank" rel="noopener noreferrer" aria-label={`Ampliar cartaz: ${course && image.label ? `${image.label} · ${course.date.slice(8, 10)}/${course.date.slice(5, 7)}` : image.label ?? 'Workshop de Pintura de Miniaturas'} (abre em nova aba)`}><img src={image.src} alt={image.alt} width={image.width} height={image.height} /></a>
          </figure>}
        </div>
      </div>
      <div className="hero-bottom"><div className="container"><span>Aprenda na prática</span><span aria-hidden="true">✦</span><span>Crie com personalidade</span><span aria-hidden="true">✦</span><span>Encontre seus materiais</span></div></div>
    </section>
  );
}
