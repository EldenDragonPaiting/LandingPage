import { useEffect, useState } from 'react';
import { ArrowLeft, Clock3, ImagePlus, MapPin, Plus, Save, Trash2 } from 'lucide-react';
import type { Course, CoursePoster, StudioContent } from '../types/studio';
import { formatCourseDate, formatDateInput, parseDateInput } from '../lib/catalog';
import { DateField } from './DateField';
import { ProductLinksAdmin } from './ProductLinksAdmin';

type Editor = {
  courseId?: string;
  city: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  address: string;
  price: string;
  deposit: string;
  enrollmentUrl: string;
  depositDeadline: string;
  posterAlt: string;
  imageDataUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
};

type ApiResult = { studio?: StudioContent; saved?: boolean; built?: boolean; error?: string };

const defaultCourseCopy = {
  subtitle: 'Sua primeira miniatura, com orientação em cada pincelada.',
  audience: 'Para iniciantes',
  enrollmentLabel: 'Inscrições',
  content: [
    'Teoria básica: base coating e cel shading.',
    'Prática na miniatura, com acompanhamento individual do progresso e espaço para tirar dúvidas.',
  ],
  objectives: [
    'Aprender o básico para pintar suas miniaturas com autonomia.',
    'Receber mentoria sobre o que comprar para começar.',
  ],
  included: [
    'Uma miniatura individual para pintar na aula e levar para casa.',
    'Um pincel individual utilizado na aula, também seu para levar.',
    'Tintas disponibilizadas para a prática em sala.',
  ],
  materialNotice: 'Não precisa trazer nenhum material. É só chegar com vontade de criar.',
};

function cityOf(course: Course) {
  return course.title.split('·').at(-1)?.trim() || course.location.split('·').at(-1)?.trim() || 'Workshop';
}

function slug(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'curso';
}

function editorFrom(course?: Course, poster?: CoursePoster): Editor {
  return {
    courseId: course?.id,
    city: course ? cityOf(course) : '',
    date: formatDateInput(course?.date ?? ''),
    startTime: course?.startTime ?? '14:00',
    endTime: course?.endTime ?? '18:00',
    location: course?.location ?? '',
    address: course?.address ?? '',
    price: course ? String(course.price) : '160',
    deposit: course ? String(course.deposit) : '50',
    enrollmentUrl: course?.enrollmentUrl ?? '',
    depositDeadline: formatDateInput(course?.depositDeadline ?? ''),
    posterAlt: poster?.alt ?? '',
  };
}

function readImage(file: File): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o banner.'));
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const image = new Image();
      image.onerror = () => reject(new Error('O arquivo escolhido não parece ser uma imagem válida.'));
      image.onload = () => resolve({ dataUrl, width: image.naturalWidth, height: image.naturalHeight });
      image.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function measureImage(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onerror = () => reject(new Error('Não foi possível identificar as dimensões do banner.'));
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.src = dataUrl;
  });
}

async function parseResponse(response: Response) {
  return (await response.json()) as ApiResult;
}

export function LocalAdmin() {
  const [studio, setStudio] = useState<StudioContent>();
  const [section, setSection] = useState<'courses' | 'products'>('courses');
  const [editor, setEditor] = useState<Editor>();
  const [bannerPreview, setBannerPreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();

  useEffect(() => {
    let active = true;
    fetch('/__local_admin/studio', { cache: 'no-store' })
      .then(parseResponse)
      .then(result => {
        if (active && result.studio) setStudio(result.studio);
        else if (active) setNotice({ text: result.error ?? 'Não foi possível carregar o cadastro.', error: true });
      })
      .catch(() => active && setNotice({ text: 'Não foi possível conectar ao painel local. Confira se o servidor de desenvolvimento está ativo.', error: true }))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const posterFor = (courseId: string) => studio?.hero.images.find(poster => poster.courseId === courseId);

  function openNew() {
    setNotice(undefined);
    setBannerPreview('');
    setEditor(editorFrom());
  }

  function openEdit(course: Course) {
    setNotice(undefined);
    const poster = posterFor(course.id);
    setBannerPreview(poster?.src ?? '');
    setEditor(editorFrom(course, poster));
  }

  function closeEditor() {
    setEditor(undefined);
    setBannerPreview('');
  }

  async function onBannerChange(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setNotice({ text: 'Escolha um arquivo JPEG, PNG ou WebP.', error: true });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setNotice({ text: 'O banner precisa ter até 8 MB.', error: true });
      return;
    }
    try {
      const image = await readImage(file);
      setEditor(current => current ? {
        ...current,
        imageDataUrl: image.dataUrl,
        imageWidth: image.width,
        imageHeight: image.height,
        posterAlt: current.posterAlt || `Cartaz do workshop de pintura de miniaturas em ${current.city || 'local a confirmar'}`,
      } : current);
      setBannerPreview(image.dataUrl);
      setNotice(undefined);
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : 'Não foi possível carregar o banner.', error: true });
    }
  }

  async function saveCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || !studio) return;
    const city = editor.city.trim();
    if (!city) return setNotice({ text: 'Informe a cidade do curso.', error: true });
    const date = parseDateInput(editor.date);
    const depositDeadline = parseDateInput(editor.depositDeadline);
    if (!date) return setNotice({ text: 'Informe uma data válida para o curso no formato DD/MM/AAAA.', error: true });
    if (!depositDeadline) return setNotice({ text: 'Informe uma data limite válida para reservar no formato DD/MM/AAAA.', error: true });
    const selectedImageDataUrl = editor.imageDataUrl ?? (bannerPreview.startsWith('data:image/') ? bannerPreview : undefined);
    if (!editor.courseId && !selectedImageDataUrl) return setNotice({ text: 'Selecione o banner do curso.', error: true });
    let selectedImageDimensions: { width: number; height: number } | undefined;
    if (selectedImageDataUrl) {
      try {
        selectedImageDimensions = editor.imageWidth && editor.imageHeight
          ? { width: editor.imageWidth, height: editor.imageHeight }
          : await measureImage(selectedImageDataUrl);
      } catch (error) {
        return setNotice({ text: error instanceof Error ? error.message : 'Não foi possível validar o banner.', error: true });
      }
    }
    const courseId = editor.courseId ?? `workshop-pintura-miniaturas-${slug(city)}-${date}`;
    const template = editor.courseId
      ? studio.courses.find(course => course.id === editor.courseId)
      : studio.courses[0];
    if (editor.courseId && !template) return setNotice({ text: 'O curso selecionado não está mais cadastrado.', error: true });
    const templateCopy = template ?? defaultCourseCopy;
    const currentPoster = posterFor(courseId);
    const course: Course = {
      ...templateCopy,
      id: courseId,
      title: `Workshop de Pintura de Miniaturas · ${city}`,
      date,
      startTime: editor.startTime,
      endTime: editor.endTime,
      location: editor.location.trim(),
      address: editor.address.trim(),
      price: Number(editor.price),
      deposit: Number(editor.deposit),
      depositDeadline,
      enrollmentUrl: editor.enrollmentUrl.trim(),
    };
    const poster: CoursePoster = {
      courseId,
      src: currentPoster?.src ?? '',
      label: city,
      alt: editor.posterAlt.trim() || currentPoster?.alt || `Cartaz do workshop de pintura de miniaturas em ${city}.`,
      width: editor.imageWidth ?? currentPoster?.width ?? 1,
      height: editor.imageHeight ?? currentPoster?.height ?? 1,
    };

    setSaving(true);
    setNotice({ text: 'Salvando os dados e gerando a versão para publicação…' });
    try {
      const response = await fetch(editor.courseId ? `/__local_admin/courses/${encodeURIComponent(courseId)}` : '/__local_admin/courses', {
        method: editor.courseId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course, poster, image: selectedImageDataUrl && selectedImageDimensions ? { dataUrl: selectedImageDataUrl, ...selectedImageDimensions } : undefined }),
      });
      const result = await parseResponse(response);
      if (result.studio) setStudio(result.studio);
      if (!response.ok || !result.built) {
        setNotice({ text: result.error ?? 'Os dados foram salvos, mas a versão para publicação não foi gerada.', error: true });
        if (result.saved) closeEditor();
        return;
      }
      closeEditor();
      setNotice({ text: 'Curso salvo. A prévia foi atualizada e a versão pronta para publicação está em dist/.' });
    } catch {
      setNotice({ text: 'Não foi possível salvar o curso. Confira se o servidor local continua ativo.', error: true });
    } finally {
      setSaving(false);
    }
  }

  async function deleteCourse(course: Course) {
    if (!window.confirm(`Excluir o curso de ${cityOf(course)}? Esta ação remove também o cartaz das opções do topo.`)) return;
    setSaving(true);
    setNotice({ text: 'Excluindo e gerando a versão para publicação…' });
    try {
      const response = await fetch(`/__local_admin/courses/${encodeURIComponent(course.id)}`, { method: 'DELETE' });
      const result = await parseResponse(response);
      if (result.studio) setStudio(result.studio);
      setNotice({ text: result.built ? 'Curso excluído. A prévia e a versão em dist/ foram atualizadas.' : result.error ?? 'Não foi possível concluir a exclusão.', error: !result.built });
    } catch {
      setNotice({ text: 'Não foi possível excluir o curso. Confira se o servidor local continua ativo.', error: true });
    } finally {
      setSaving(false);
    }
  }

  function update<K extends keyof Editor>(key: K, value: Editor[K]) {
    setEditor(current => current ? { ...current, [key]: value } : current);
  }

  if (loading) return <main className="local-admin"><div className="local-admin-shell"><p>Carregando o cadastro…</p></div></main>;
  if (!studio) return <main className="local-admin"><div className="local-admin-shell"><h1>Painel local</h1><p className="admin-notice is-error">{notice?.text ?? 'Não foi possível carregar o cadastro.'}</p></div></main>;

  return <main className="local-admin">
    <div className="local-admin-shell">
      <nav className="admin-sections" aria-label="Seções do painel">
        <button type="button" aria-current={section === 'courses' ? 'page' : undefined} disabled={saving} onClick={() => { setSection('courses'); setNotice(undefined); }}>Cursos</button>
        <button type="button" aria-current={section === 'products' ? 'page' : undefined} disabled={saving} onClick={() => { closeEditor(); setSection('products'); setNotice(undefined); }}>Produtos</button>
      </nav>
      {section === 'products' ? <ProductLinksAdmin studio={studio} onSaved={setStudio} onBusyChange={setSaving} /> : <>
      <header className="admin-header">
        <div><p className="admin-eyebrow">ELDEN DRAGON STUDIO · AMBIENTE LOCAL</p><h1>{editor ? (editor.courseId ? 'Editar curso' : 'Adicionar curso') : 'Cursos cadastrados'}</h1><p>Altere os cursos e gere a versão pronta para publicar.</p></div>
        {editor ? <button className="admin-button admin-button-quiet" type="button" onClick={closeEditor} disabled={saving}><ArrowLeft size={17} />Voltar à lista</button> : <button className="admin-button admin-button-primary" type="button" onClick={openNew} disabled={saving}><Plus size={18} />Adicionar mais cursos</button>}
      </header>

      {notice && <div className={`admin-notice${notice.error ? ' is-error' : ''}`} role="status">{notice.text}</div>}

      {editor ? <form className="admin-form" onSubmit={saveCourse}>
        <section className="admin-banner-field">
          <div><h2>Banner do curso</h2><p>Use uma imagem JPEG, PNG ou WebP de até 8 MB.</p></div>
          <label className="admin-upload">
            {bannerPreview ? <img src={bannerPreview} alt="Prévia do banner selecionado" /> : <span><ImagePlus size={30} /><span>Selecionar banner</span></span>}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void onBannerChange(event.target.files?.[0])} aria-label="Selecionar banner do curso" />
          </label>
          <label className="admin-field admin-field-full"><span>Descrição da imagem</span><input value={editor.posterAlt} onChange={event => update('posterAlt', event.target.value)} placeholder="Ex.: Cartaz do workshop em Sorocaba" /></label>
        </section>

        <section className="admin-form-section"><h2>Dados do curso</h2><div className="admin-fields">
          <label className="admin-field"><span>Cidade</span><input required value={editor.city} onChange={event => update('city', event.target.value)} placeholder="Sorocaba" /></label>
          <DateField id="course-date" label="Data do curso" value={editor.date} onChange={value => update('date', value)} />
          <label className="admin-field"><span>Horário de início</span><span className="admin-input-icon"><Clock3 size={16} /><input required type="time" value={editor.startTime} onChange={event => update('startTime', event.target.value)} /></span></label>
          <label className="admin-field"><span>Horário de término</span><span className="admin-input-icon"><Clock3 size={16} /><input required type="time" value={editor.endTime} onChange={event => update('endTime', event.target.value)} /></span></label>
          <label className="admin-field"><span>Local</span><span className="admin-input-icon"><MapPin size={16} /><input required value={editor.location} onChange={event => update('location', event.target.value)} placeholder="Mancha Ateliê · Sorocaba/SP" /></span></label>
          <label className="admin-field admin-field-full"><span>Endereço</span><input value={editor.address} onChange={event => update('address', event.target.value)} placeholder="Rua, número, bairro, cidade e CEP" /></label>
          <label className="admin-field"><span>Valor total (R$)</span><input required type="number" min="0" step="1" value={editor.price} onChange={event => update('price', event.target.value)} /></label>
          <label className="admin-field"><span>Valor para reservar (R$)</span><input required type="number" min="0" step="1" value={editor.deposit} onChange={event => update('deposit', event.target.value)} /></label>
          <DateField id="deposit-deadline" label="Data limite para reservar" value={editor.depositDeadline} onChange={value => update('depositDeadline', value)} />
          <label className="admin-field admin-field-full"><span>Link de inscrição <small>(pode ficar vazio até a abertura)</small></span><input type="url" value={editor.enrollmentUrl} onChange={event => update('enrollmentUrl', event.target.value)} placeholder="https://…" /></label>
        </div></section>

        <div className="admin-form-actions"><button className="admin-button admin-button-quiet" type="button" onClick={closeEditor} disabled={saving}>Cancelar</button><button className="admin-button admin-button-primary" type="submit" disabled={saving}><Save size={17} />{saving ? 'Gerando versão…' : 'Salvar e gerar versão para publicação'}</button></div>
      </form> : <section className="admin-list" aria-labelledby="course-list-title">
        <div className="admin-list-heading"><h2 id="course-list-title">Postagens salvas</h2><p>{studio.courses.length} {studio.courses.length === 1 ? 'curso cadastrado' : 'cursos cadastrados'}</p></div>
        {studio.courses.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Cidade</th><th>Data do curso</th><th>Horário do curso</th><th>Editar os dados</th><th>Excluir</th></tr></thead><tbody>
          {studio.courses.map(course => <tr key={course.id}><td data-label="Cidade">{cityOf(course)}</td><td data-label="Data do curso">{formatCourseDate(course.date)}</td><td data-label="Horário do curso">{course.startTime.replace(':', 'h').replace('h00', 'h')} às {course.endTime.replace(':', 'h').replace('h00', 'h')}</td><td data-label="Editar os dados"><button className="admin-table-action" type="button" onClick={() => openEdit(course)} disabled={saving}>Editar os dados</button></td><td data-label="Excluir"><button className="admin-delete" type="button" onClick={() => void deleteCourse(course)} disabled={saving} aria-label={`Excluir curso de ${cityOf(course)}`}><Trash2 size={17} /><span>Excluir</span></button></td></tr>)}
        </tbody></table></div> : <div className="admin-empty"><p>Nenhum curso cadastrado ainda.</p><button className="admin-button admin-button-primary" type="button" onClick={openNew}><Plus size={17} />Adicionar mais cursos</button></div>}
        <aside className="admin-publish-note"><strong>Publicação</strong><p>Ao salvar ou excluir um curso, a prévia local e a pasta <code>dist/</code> são atualizadas. A publicação no GitHub ou na Cloudflare continua manual.</p></aside>
      </section>}
      </>}
      <footer className="admin-footer"><span>Os dados são salvos no projeto local.</span><span>As alterações em dist/ ficam prontas para publicação manual.</span></footer>
    </div>
  </main>;
}
