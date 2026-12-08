import { CalendarDays, Clock3, Gift, MapPin, Paintbrush, Sparkles, Target } from 'lucide-react';
import type { Course } from '../types/studio';
import { formatCourseDate, isExternalUrl } from '../lib/catalog';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export function Courses({ courses }: { courses: Course[] }) {
  return (
    <section className="courses section-space" id="cursos" aria-labelledby="courses-title">
      <div className="container">
        <div className="section-heading"><p className="eyebrow">APRENDA NA PRÁTICA</p><h2 id="courses-title">Seu próximo encontro<br /><em>com a criatividade.</em></h2><p>Conheça os cursos e venha pintar com a gente.</p></div>
        {courses.length === 0 && <p className="empty-state">Em breve, novas datas de cursos por aqui.</p>}
        {courses.map(course => <article className="course" key={course.id} aria-labelledby={`title-${course.id}`}>
          <div className="course-grid">
            <div className="course-main">
              <div className="course-badges"><span className="badge badge-green"><Paintbrush size={14} aria-hidden="true" />{course.audience}</span><span className="badge badge-outline">Presencial</span></div>
              <h3 id={`title-${course.id}`}>{course.title}</h3>
              <p className="course-subtitle">{course.subtitle}</p>
              <dl className="course-facts">
                <div><dt><CalendarDays size={19} aria-hidden="true" /><span>Data</span></dt><dd><time dateTime={course.date}>{formatCourseDate(course.date)}</time></dd></div>
                <div><dt><Clock3 size={19} aria-hidden="true" /><span>Horário</span></dt><dd>Das {course.startTime.replace(':', 'h').replace('h00', 'h')} às {course.endTime.replace(':', 'h').replace('h00', 'h')}</dd></div>
                <div className="location-fact"><dt><MapPin size={19} aria-hidden="true" /><span>Local</span></dt><dd>{course.location}<small>{course.address}</small></dd></div>
              </dl>
            </div>
            <aside className="enrollment-card" aria-label={`Inscrição: ${course.title}`}>
              <span className="mini-label">SEU LUGAR NA BANCADA</span>
              <div className="course-price">{currency.format(course.price)}<span>por pessoa · materiais inclusos</span></div>
              <div className="payment-steps"><p><strong>{currency.format(course.deposit)}</strong><span>para reservar até <time dateTime={course.depositDeadline}>{formatCourseDate(course.depositDeadline).replace(/ de \d{4}$/, '')}</time></span></p><p><strong>{currency.format(Math.max(0, course.price - course.deposit))}</strong><span>restantes na entrada do evento</span></p></div>
              {isExternalUrl(course.enrollmentUrl) ? <a className="button button-gold enrollment-button" href={course.enrollmentUrl} target="_blank" rel="noopener noreferrer" aria-label={`${course.enrollmentLabel}: ${course.title} (abre em nova aba)`}><CalendarDays size={18} aria-hidden="true" />{course.enrollmentLabel}</a> : <><button className="button button-gold enrollment-button" type="button" disabled aria-describedby={`pending-${course.id}`}><CalendarDays size={18} aria-hidden="true" />Inscrições</button><p className="enrollment-pending" id={`pending-${course.id}`}>Inscrições em breve.</p></>}
              <p className="limited-note">Vagas limitadas. Confirme sua presença para garantir a sua.</p>
            </aside>
          </div>
          <div className="course-details">
            {[{ title: 'O que vamos aprender', Icon: Paintbrush, items: course.content }, { title: 'Para começar com autonomia', Icon: Target, items: course.objectives }, { title: 'Materiais inclusos', Icon: Gift, items: course.included }].map(({ title, Icon, items }) => <section className="detail-group" key={title}><Icon size={24} strokeWidth={1.4} aria-hidden="true" /><h4>{title}</h4><ul>{items.map(item => <li key={item}>{item}</li>)}</ul></section>)}
          </div>
          <p className="material-notice"><Sparkles size={19} aria-hidden="true" />{course.materialNotice}</p>
        </article>)}
      </div>
    </section>
  );
}
