import { Instagram, Paintbrush } from 'lucide-react';
import type { StudioContent } from '../types/studio';
import { isExternalUrl } from '../lib/catalog';

export function Footer({ brand }: { brand: StudioContent['brand'] }) {
  return <footer className="site-footer"><div className="container footer-inner"><div><a className="footer-brand" href="#topo"><Paintbrush size={20} strokeWidth={1.4} aria-hidden="true" />{brand.name}</a><p>{brand.description}</p></div>{isExternalUrl(brand.instagramUrl) && <a className="footer-instagram" href={brand.instagramUrl} target="_blank" rel="noopener noreferrer"><Instagram size={19} aria-hidden="true" />{brand.instagramHandle}</a>}</div><div className="container footer-bottom"><span>© {new Date().getFullYear()} {brand.name}</span><span>Feito para quem gosta de criar.</span></div></footer>;
}
