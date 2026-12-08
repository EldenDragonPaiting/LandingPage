import { useState } from 'react';
import { Copy, MessageCircle, Share2 } from 'lucide-react';
import type { Material } from '../types/studio';
import { materialShareMessage, materialShareUrl } from '../lib/material-sharing';

export function MaterialShare({ item }: { item: Material }) {
  const [message, setMessage] = useState('');
  const [manualLink, setManualLink] = useState('');
  const currentOrigin = typeof window === 'undefined' ? undefined : window.location.origin;
  const sharedUrl = materialShareUrl(item.id, currentOrigin);
  const localPreview = currentOrigin && new URL(sharedUrl).origin !== currentOrigin;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(materialShareMessage(item, currentOrigin))}`;

  async function copyLink() {
    const url = sharedUrl;
    try {
      await navigator.clipboard.writeText(url);
      setManualLink('');
      setMessage('Link público copiado!');
    } catch {
      setManualLink(url);
      setMessage('Selecione o endereço abaixo para copiar o link.');
    }
  }

  return <details className="material-share">
    <summary aria-label={`Compartilhar ${item.name}`}><Share2 size={16} aria-hidden="true" />Compartilhar</summary>
    <div className="share-options">
      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label={`Compartilhar ${item.name} no WhatsApp (abre em nova aba)`}><MessageCircle size={16} aria-hidden="true" />WhatsApp</a>
      <button type="button" onClick={copyLink} aria-label={`Copiar link de ${item.name}`}><Copy size={16} aria-hidden="true" />Copiar link</button>
    </div>
    {localPreview && <p className="share-feedback">Você está na prévia local. Publique esta versão do site antes de enviar o link público para que a foto e o destino funcionem.</p>}
    <p className="share-feedback" role="status" aria-live="polite">{message}</p>
    {manualLink && <label className="share-manual">Link do produto<input type="text" readOnly value={manualLink} onFocus={event => event.currentTarget.select()} /></label>}
  </details>;
}
