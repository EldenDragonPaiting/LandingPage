import { useState } from 'react';
import { Brush, LampDesk, Layers3, PackageOpen, Paintbrush, Palette, Search, ShieldCheck, X } from 'lucide-react';
import type { StudioContent } from '../types/studio';
import { filterMaterials, uniqueMaterials } from '../lib/catalog';
import { MaterialShare } from './MaterialShare';

const categoryIcons = { tintas: Palette, pinceis: Brush, equipamentos: LampDesk, cenarios: Layers3, acessorios: PackageOpen };

export function Materials({ content }: { content: StudioContent['materials'] }) {
  const [selectedCategory, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const items = uniqueMaterials(content.items);
  const categoryIds = new Set(items.map(item => item.category));
  const categories = content.categories.filter(group => categoryIds.has(group.id));
  const category = categories.some(group => group.id === selectedCategory) ? selectedCategory : 'all';
  const visible = filterMaterials(items, category, query);

  return (
    <section className="materials section-space" id="materiais" aria-labelledby="materials-title">
      <div className="container">
        <div className="materials-heading"><div className="section-heading"><p className="eyebrow">PARA A SUA BANCADA</p><h2 id="materials-title">{content.title}</h2><p>{content.description}</p></div><div className="materials-stamp" aria-hidden="true"><Paintbrush size={30} strokeWidth={1.2} /><span>CRIE.<br />PINTE.<br />REPITA.</span></div></div>
        {items.length > 0 && <div className="catalog-tools"><div className="category-filters" role="group" aria-label="Filtrar materiais por categoria"><button type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>Todos os materiais</button>{categories.map(group => <button type="button" key={group.id} aria-pressed={category === group.id} onClick={() => setCategory(group.id)}>{group.name}</button>)}</div><label className="search-field"><Search size={18} aria-hidden="true" /><span className="sr-only">Buscar material</span><input type="search" placeholder="Buscar material…" value={query} onChange={event => setQuery(event.target.value)} />{query && <button type="button" onClick={() => setQuery('')} aria-label="Limpar busca"><X size={16} aria-hidden="true" /></button>}</label></div>}
        <p className="catalog-count" role="status" aria-live="polite">{visible.length} {visible.length === 1 ? 'material encontrado' : 'materiais encontrados'}</p>
        <div className="materials-grid">
          {visible.map(item => {
            const Icon = categoryIcons[item.category as keyof typeof categoryIcons] ?? PackageOpen;
            const categoryName = categories.find(group => group.id === item.category)?.name ?? 'Materiais';
            return <article className={`material-card category-${item.category}`} key={item.id}>
              <div className={`material-art${item.image ? ' has-image' : ''}`}>
                {item.image ? <img src={item.image.src} alt={item.image.alt} width={item.image.width} height={item.image.height} loading="lazy" /> : <><span className="art-ring art-ring-outer" /><span className="art-ring art-ring-inner" /><Icon className="material-icon" size={56} strokeWidth={1.05} aria-hidden="true" /><span className="art-spark">✦</span></>}
                <span className="material-type">{categoryName}</span>
              </div>
              <div className="material-card-body"><span className="store-name">{item.store}</span><h3>{item.name}</h3><p>{item.description}</p><div className="material-actions"><a className="store-link" href={item.url} target="_blank" rel="sponsored noopener noreferrer" aria-label={`Ver ${item.name}: ${item.store} (abre em nova aba)`}>{item.store === 'Mercado Livre' ? 'Ver no Mercado Livre' : `Ver na ${item.store}`}</a><MaterialShare item={item} /></div></div>
            </article>;
          })}
        </div>
        {visible.length === 0 && <div className="empty-state"><PackageOpen size={30} aria-hidden="true" /><h3>{items.length ? 'Nenhum material por aqui.' : 'Novas indicações em breve.'}</h3><p>{items.length ? 'Tente outro termo ou explore todas as categorias.' : 'Estamos preparando as indicações para sua bancada.'}</p>{items.length > 0 && <button className="button button-dark" type="button" onClick={() => { setQuery(''); setCategory('all'); }}>Ver todos os materiais</button>}</div>}
        <div className="affiliate-note"><ShieldCheck size={21} strokeWidth={1.5} aria-hidden="true" /><div><strong>Indicações com transparência</strong><p>{content.disclosure}</p><p>{content.amazonDisclosure}</p></div></div>
      </div>
    </section>
  );
}
