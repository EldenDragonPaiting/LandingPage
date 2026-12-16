import { useState } from 'react';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import { filterMaterials, isExternalUrl } from '../lib/catalog';
import type { Material, StudioContent } from '../types/studio';

type Props = {
  studio: StudioContent;
  onSaved: (studio: StudioContent) => void;
  onBusyChange: (busy: boolean) => void;
};

type ProductEditor = Pick<Material, 'name' | 'store' | 'category' | 'description' | 'url'> & {
  id?: string;
  otherStore?: string;
  otherCategory?: string;
  photo?: File;
};

const OTHER_OPTION = '__other__';
const PHOTO_LIMIT = 8 * 1024 * 1024;

function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject();
    reader.onerror = () => reject();
    reader.onabort = () => reject();
    reader.readAsDataURL(file);
  });
}

export function ProductLinksAdmin({ studio, onSaved, onBusyChange }: Props) {
  const [editor, setEditor] = useState<ProductEditor>();
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const product = studio.materials.items.find(item => item.id === editor?.id);
  const products = filterMaterials(studio.materials.items, 'all', query);
  const stores = [...new Set(studio.materials.items.map(item => item.store))];

  function openEdit(item: Material) {
    setNotice(undefined);
    setEditor({ id: item.id, name: item.name, store: item.store, category: item.category, description: item.description, url: item.url });
  }

  function openNew() {
    setNotice(undefined);
    setEditor({ name: '', store: '', category: studio.materials.categories[0]?.id ?? '', description: '', url: '' });
  }

  function closeEditor() {
    setNotice(undefined);
    setEditor(undefined);
  }

  async function saveLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || saving) return;
    const url = editor.url.trim();
    if (!isExternalUrl(url)) return setNotice({ text: 'Informe um link HTTPS válido, sem usuário ou senha.', error: true });
    const creating = !editor.id;
    const store = (editor.store === OTHER_OPTION ? editor.otherStore ?? '' : editor.store).trim();
    const newCategoryName = editor.category === OTHER_OPTION ? editor.otherCategory?.trim() : undefined;
    if (creating && (!store || (editor.category === OTHER_OPTION && !newCategoryName))) {
      return setNotice({ text: 'Informe o nome da outra loja e da outra categoria selecionadas.', error: true });
    }
    if (creating && [editor.name, editor.store, editor.category, editor.description].some(value => !value.trim())) {
      return setNotice({ text: 'Informe nome, loja, descrição e categoria do produto.', error: true });
    }
    if (editor.photo && (editor.photo.size === 0 || editor.photo.size > PHOTO_LIMIT || !['image/jpeg', 'image/png', 'image/webp'].includes(editor.photo.type))) {
      return setNotice({ text: 'Selecione uma foto JPEG, PNG ou WebP válida com até 8 MB.', error: true });
    }
    setSaving(true);
    onBusyChange(true);
    setNotice({ text: !editor.photo && !product?.image
      ? 'Buscando a foto no site da loja e preparando a publicação…'
      : 'Salvando o produto e gerando a versão para publicação…' });
    try {
      const imageDataUrl = editor.photo ? await readPhoto(editor.photo).catch(() => undefined) : undefined;
      if (editor.photo && !imageDataUrl) {
        setNotice({ text: 'Não foi possível ler a foto selecionada. Selecione o arquivo novamente.', error: true });
        return;
      }
      const response = await fetch(creating ? '/__local_admin/materials' : `/__local_admin/materials/${encodeURIComponent(editor.id!)}`, {
        method: creating ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(creating ? { name: editor.name.trim(), store, category: editor.category, newCategoryName,
          description: editor.description.trim(), url, imageDataUrl } : { url, imageDataUrl }),
      });
      const result = await response.json() as { studio?: StudioContent; saved?: boolean; built?: boolean; error?: string };
      if (result.studio) onSaved(result.studio);
      if (result.saved) {
        setEditor(undefined);
        if (creating) setQuery('');
      }
      if (!response.ok || !result.built) {
        setNotice({ text: result.error ?? 'Não foi possível salvar o link e gerar a versão para publicação.', error: true });
        return;
      }
      setNotice({ text: 'Produto salvo. A prévia e os links de compartilhamento foram atualizados em dist/. Publique a nova versão para atualizar o site público.' });
    } catch {
      setNotice({ text: 'Não foi possível concluir o salvamento. Confira se o servidor local continua ativo e recarregue o painel para verificar o link salvo.', error: true });
    } finally {
      setSaving(false);
      onBusyChange(false);
    }
  }

  async function deleteProduct(item: Material) {
    if (saving || !window.confirm(`Excluir o produto "${item.name}"? Uma foto local usada apenas por este produto também será apagada. O link de compartilhamento ficará indisponível após publicar a nova versão.`)) return;
    setSaving(true);
    onBusyChange(true);
    setNotice({ text: 'Excluindo o produto e gerando a versão para publicação…' });
    try {
      const response = await fetch(`/__local_admin/materials/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      const result = await response.json() as { studio?: StudioContent; built?: boolean; error?: string };
      if (result.studio) onSaved(result.studio);
      setNotice({ text: response.ok && result.built
        ? 'Produto excluído. A prévia e a versão em dist/ foram atualizadas. Publique a nova versão para atualizar o site público.'
        : result.error ?? 'Não foi possível concluir a exclusão.', error: !response.ok || !result.built });
    } catch {
      setNotice({ text: 'Não foi possível concluir a exclusão. Confira se o servidor local continua ativo e recarregue o painel para verificar o cadastro.', error: true });
    } finally {
      setSaving(false);
      onBusyChange(false);
    }
  }

  return <>
    <header className="admin-header">
      <div><p className="admin-eyebrow">ELDEN DRAGON STUDIO · AMBIENTE LOCAL</p><h1>{editor ? (editor.id ? 'Editar link do produto' : 'Adicionar Produto') : 'Produtos cadastrados'}</h1><p>Cadastre ou atualize os links das lojas e gere a versão pronta para publicar.</p></div>
      {editor ? <button className="admin-button admin-button-quiet" type="button" onClick={closeEditor} disabled={saving}><ArrowLeft size={17} />Voltar à lista</button>
        : <button className="admin-button admin-button-primary" type="button" onClick={openNew} disabled={saving}><Plus size={18} />Adicionar Produto</button>}
    </header>
    {notice && <div className={`admin-notice${notice.error ? ' is-error' : ''}`} role="status">{notice.text}</div>}
    {editor ? <form className="admin-form" onSubmit={saveLink}>
      <section className="admin-form-section"><h2>{product?.name ?? 'Novo produto'}</h2>{product && <p className="admin-product-context">{product.store} · {studio.materials.categories.find(category => category.id === product.category)?.name}</p>}
        <div className="admin-fields">
          {!editor.id && <>
            <label className="admin-field admin-field-full"><span>Nome do produto</span><input autoFocus required value={editor.name} onChange={event => setEditor({ ...editor, name: event.target.value })} disabled={saving} /></label>
            <div className="admin-field">
              <label className="admin-field"><span>Loja</span><select required value={editor.store} onChange={event => setEditor({ ...editor, store: event.target.value })} disabled={saving}><option value="" disabled>Selecione uma loja</option>{stores.map(store => <option value={store} key={store}>{store}</option>)}<option value={OTHER_OPTION}>Outro</option></select></label>
              {editor.store === OTHER_OPTION && <label className="admin-field"><span>Nome da outra loja</span><input required value={editor.otherStore ?? ''} onChange={event => setEditor({ ...editor, otherStore: event.target.value })} disabled={saving} placeholder="Informe a loja" /></label>}
            </div>
            <div className="admin-field">
              <label className="admin-field"><span>Categoria</span><select required value={editor.category} onChange={event => setEditor({ ...editor, category: event.target.value })} disabled={saving}><option value="" disabled>Selecione uma categoria</option>{studio.materials.categories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}<option value={OTHER_OPTION}>Outro</option></select></label>
              {editor.category === OTHER_OPTION && <label className="admin-field"><span>Nome da outra categoria</span><input required value={editor.otherCategory ?? ''} onChange={event => setEditor({ ...editor, otherCategory: event.target.value })} disabled={saving} placeholder="Informe a categoria" /></label>}
            </div>
            <label className="admin-field admin-field-full"><span>Descrição</span><textarea required rows={3} value={editor.description} onChange={event => setEditor({ ...editor, description: event.target.value })} disabled={saving} placeholder="Uma breve descrição para o card do produto." /></label>
          </>}
          <label className="admin-field admin-field-full"><span>Link do produto</span><input autoFocus={!!editor.id} required type="url" value={editor.url} onChange={event => setEditor({ ...editor, url: event.target.value })} placeholder="https://…" disabled={saving} /><small>Cole o link completo da loja, incluindo os parâmetros de afiliado.</small></label>
          <label className="admin-field admin-field-full">
            <span>Foto do produto</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="product-photo-help" onChange={event => setEditor({ ...editor, photo: event.target.files?.[0] })} disabled={saving} />
            <small id="product-photo-help">{product?.image
              ? 'Selecione um arquivo para trocar a foto cadastrada.'
              : 'O painel busca a foto pelo link ao salvar. Você também pode selecionar um arquivo JPEG, PNG ou WebP de até 8 MB.'}</small>
          </label>
        </div>
      </section>
      <div className="admin-form-actions"><button className="admin-button admin-button-quiet" type="button" onClick={closeEditor} disabled={saving}>Cancelar</button><button className="admin-button admin-button-primary" type="submit" disabled={saving}><Save size={17} />{saving ? 'Salvando…' : 'Salvar e gerar versão para publicação'}</button></div>
    </form> : <section className="admin-list" aria-labelledby="product-list-title">
      <div className="admin-list-heading"><h2 id="product-list-title">Links de produtos</h2><p>{products.length} de {studio.materials.items.length} produtos</p></div>
      <label className="admin-field admin-product-search"><span>Buscar produto</span><input type="search" placeholder="Nome, loja ou descrição…" value={query} onChange={event => setQuery(event.target.value)} /></label>
      {products.length ? <div className="admin-table-wrap"><table className="admin-table admin-products-table"><thead><tr><th>Produto</th><th>Loja</th><th>Link atual</th><th>Editar</th><th>Excluir</th></tr></thead><tbody>
        {products.map(item => <tr key={item.id}><td data-label="Produto">{item.name}</td><td data-label="Loja">{item.store}</td><td data-label="Link atual"><a className="admin-product-url" href={isExternalUrl(item.url) ? item.url : undefined} target="_blank" rel="sponsored noopener noreferrer" aria-label={`Abrir link de ${item.name} (nova aba)`}>{item.url}</a></td><td data-label="Editar"><button className="admin-table-action" type="button" onClick={() => openEdit(item)} disabled={saving} aria-label={`Editar link de ${item.name}`}>Editar link</button></td><td data-label="Excluir"><button className="admin-delete" type="button" onClick={() => void deleteProduct(item)} disabled={saving} aria-label={`Excluir produto ${item.name}`}><Trash2 size={17} /><span>Excluir</span></button></td></tr>)}
      </tbody></table></div> : <div className="admin-empty"><p>{studio.materials.items.length ? 'Nenhum produto encontrado. Tente outra busca.' : 'Nenhum produto cadastrado.'}</p></div>}
      <aside className="admin-publish-note"><strong>Publicação</strong><p>Ao salvar ou excluir, a prévia local e os destinos dos links de compartilhamento são atualizados na pasta <code>dist/</code>. Publique essa pasta para aplicar as alterações no site público.</p></aside>
    </section>}
  </>;
}
