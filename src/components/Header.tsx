import { Instagram, Paintbrush } from 'lucide-react';
import type { StudioContent } from '../types/studio';
import { isExternalUrl } from '../lib/catalog';

export function Header({ brand }: { brand: StudioContent['brand'] }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#topo" aria-label={`${brand.name} — início`}>
          <span className="brand-symbol"><Paintbrush size={23} strokeWidth={1.5} aria-hidden="true" /></span>
          <span>Elden Dragon<span className="brand-studio">STUDIO</span></span>
        </a>
        <nav aria-label="Navegação principal">
          <a href="#cursos">Cursos</a>
          <a href="#materiais">Materiais</a>
          {isExternalUrl(brand.instagramUrl) && <a className="header-social" href={brand.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram do Elden Dragon Studio (abre em nova aba)"><Instagram size={18} aria-hidden="true" /><span>Instagram</span></a>}
        </nav>
      </div>
    </header>
  );
}
