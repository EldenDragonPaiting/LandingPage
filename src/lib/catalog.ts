import type { Material, StudioContent } from '../types/studio';

export function isExternalUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function uniqueMaterials(items: Material[]): Material[] {
  const seen = new Set<string>();
  return items.filter(item => {
    if (!isExternalUrl(item.url) || seen.has(item.url.trim())) return false;
    seen.add(item.url.trim());
    return true;
  });
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
}

export function filterMaterials(items: Material[], category: string, query = ''): Material[] {
  const search = normalize(query.trim());
  return items.filter(item =>
    (category === 'all' || item.category === category) &&
    normalize(`${item.name} ${item.description} ${item.store}`).includes(search),
  );
}

export function formatCourseDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Data a confirmar';
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return 'Data a confirmar';
  }
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(date);
}

export function formatDateInput(value: string): string {
  return formatCourseDate(value) === 'Data a confirmar' ? '' : value.split('-').reverse().join('/');
}

export function parseDateInput(value: string): string | null {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return null;
  const isoDate = value.split('/').reverse().join('-');
  return formatCourseDate(isoDate) === 'Data a confirmar' ? null : isoDate;
}

export function validateStudioContent(content: StudioContent): string[] {
  const errors: string[] = [];
  for (const [label, entries] of [
    ['curso', content.courses],
    ['material', content.materials.items],
    ['categoria', content.materials.categories],
  ] as const) {
    const ids = new Set<string>();
    for (const entry of entries) {
      if (!entry.id.trim()) errors.push(`ID de ${label} vazio.`);
      if (ids.has(entry.id)) errors.push(`ID de ${label} repetido: ${entry.id}`);
      ids.add(entry.id);
    }
  }
  for (const course of content.courses) {
    if ([course.date, course.depositDeadline].some(date => formatCourseDate(date) === 'Data a confirmar')) {
      errors.push(`Data inválida no curso: ${course.id}`);
    }
    if (course.enrollmentUrl && !isExternalUrl(course.enrollmentUrl)) errors.push(`URL de inscrição inválida: ${course.id}`);
    if (!Number.isFinite(course.price) || !Number.isFinite(course.deposit) || course.price < 0 || course.deposit < 0 || course.deposit > course.price) {
      errors.push(`Valor ou reserva inválidos: ${course.id}`);
    }
  }
  for (const material of content.materials.items) {
    if (!isExternalUrl(material.url)) errors.push(`URL de material inválida: ${material.id}`);
    if (!content.materials.categories.some(category => category.id === material.category)) {
      errors.push(`Categoria desconhecida: ${material.id}`);
    }
  }
  for (const poster of content.hero.images) {
    if (!content.courses.some(course => course.id === poster.courseId)) {
      errors.push(`Curso do cartaz não encontrado: ${poster.src}`);
    }
  }
  if (!isExternalUrl(content.brand.instagramUrl)) errors.push('URL do Instagram inválida.');
  return errors;
}
