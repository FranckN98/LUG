'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Markdown } from '@tiptap/markdown';

type Props = {
  value: string;
  onChange: (markdown: string) => void;
  onRequestImage: () => void;
};

export function BlogRichEditor({ value, onChange, onRequestImage }: Props) {
  const extensions = useMemo(() => [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: false,
    }),
    Link.configure({ openOnClick: false, autolink: true }),
    Image.configure({ inline: false, allowBase64: false }),
    Placeholder.configure({ placeholder: 'Commencez à écrire. Utilisez les styles de titre pour structurer votre article…' }),
    Markdown,
  ], []);

  const editor = useEditor({
    extensions,
    content: value,
    contentType: 'markdown',
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'blog-rich-editor min-h-[24rem] px-5 py-5 text-[1.05rem] leading-8 text-[#342c25] outline-none sm:px-7',
        'aria-label': 'Corps de l’article. Utilisez la barre d’outils pour mettre en forme le texte.',
      },
      transformPastedHTML: (html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        doc.querySelectorAll('*').forEach((element) => {
          element.removeAttribute('style');
          element.removeAttribute('class');
          element.removeAttribute('id');
        });
        return doc.body.innerHTML;
      },
    },
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getMarkdown()),
  });

  useEffect(() => {
    if (!editor || editor.isFocused || editor.getMarkdown() === value) return;
    editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false });
  }, [editor, value]);

  const setHeading = useCallback((level: 2 | 3) => {
    if (!editor) return;
    const active = editor.isActive('heading', { level });
    editor.chain().focus().toggleHeading({ level }).run();
    if (active) editor.commands.setParagraph();
  }, [editor]);

  const insertLink = useCallback(() => {
    if (!editor) return;
    const current = editor.getAttributes('link').href as string | undefined;
    const href = window.prompt('Adresse du lien (https://…)', current ?? 'https://');
    if (href === null) return;
    const trimmed = href.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|mailto:|\/|#)/i.test(trimmed)) {
      window.alert('Utilisez une adresse https://, mailto:, un chemin interne ou une ancre.');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
  }, [editor]);

  const insertImage = useCallback((url: string, alt: string, caption = '') => {
    if (!editor) return;
    editor.chain().focus().setImage({ src: url, alt, title: caption || undefined }).run();
  }, [editor]);

  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ url: string; alt: string; caption: string }>).detail;
      if (detail?.url) insertImage(detail.url, detail.alt, detail.caption);
    };
    window.addEventListener('blog-editor-insert-image', listener);
    return () => window.removeEventListener('blog-editor-insert-image', listener);
  }, [insertImage]);

  if (!editor) return <div className="min-h-[24rem] animate-pulse rounded-b-xl border border-white/10 bg-white/[0.03]" aria-label="Chargement de l’éditeur" />;

  const buttonClass = (active = false) => `min-h-9 rounded-lg border px-3 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${active ? 'border-accent/50 bg-accent/15 text-white' : 'border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/10 hover:text-white'}`;
  const run = (action: () => void) => action();

  return <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
    <div role="toolbar" aria-label="Mise en forme de l’article" className="flex flex-wrap gap-1.5 border-b border-white/10 bg-[#21100f] p-2">
      <button type="button" className={buttonClass(editor.isActive('paragraph'))} aria-label="Paragraphe" title="Paragraphe" onClick={() => run(() => editor.chain().focus().setParagraph().run())}>¶</button>
      <button type="button" className={buttonClass(editor.isActive('heading', { level: 2 }))} aria-label="Titre de section" title="Titre de section" onClick={() => setHeading(2)}>H2</button>
      <button type="button" className={buttonClass(editor.isActive('heading', { level: 3 }))} aria-label="Sous-titre" title="Sous-titre" onClick={() => setHeading(3)}>H3</button>
      <span className="mx-1 w-px bg-white/10" aria-hidden="true" />
      <button type="button" className={`${buttonClass(editor.isActive('bold'))} font-bold`} aria-label="Gras" aria-pressed={editor.isActive('bold')} title="Gras (Ctrl+B)" onClick={() => editor.chain().focus().toggleBold().run()}>B</button>
      <button type="button" className={`${buttonClass(editor.isActive('italic'))} italic`} aria-label="Italique" aria-pressed={editor.isActive('italic')} title="Italique (Ctrl+I)" onClick={() => editor.chain().focus().toggleItalic().run()}>I</button>
      <button type="button" className={buttonClass(editor.isActive('link'))} aria-label="Ajouter ou modifier un lien" title="Ajouter ou modifier un lien" onClick={insertLink}>Lien</button>
      <button type="button" className={buttonClass(editor.isActive('bulletList'))} aria-label="Liste à puces" title="Liste à puces" onClick={() => editor.chain().focus().toggleBulletList().run()}>• Liste</button>
      <button type="button" className={buttonClass(editor.isActive('orderedList'))} aria-label="Liste numérotée" title="Liste numérotée" onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. Liste</button>
      <button type="button" className={buttonClass(editor.isActive('blockquote'))} aria-label="Citation" title="Citation" onClick={() => editor.chain().focus().toggleBlockquote().run()}>Citation</button>
      <button type="button" className={buttonClass()} aria-label="Ajouter une image" title="Ajouter une image" onClick={onRequestImage}>Image</button>
      <button type="button" className={buttonClass()} aria-label="Insérer un séparateur" title="Insérer un séparateur" onClick={() => editor.chain().focus().setHorizontalRule().run()}>Séparateur</button>
      <span className="mx-1 w-px bg-white/10" aria-hidden="true" />
      <button type="button" className={buttonClass()} aria-label="Annuler" title="Annuler (Ctrl+Z)" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>↶</button>
      <button type="button" className={buttonClass()} aria-label="Rétablir" title="Rétablir (Ctrl+Maj+Z)" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>↷</button>
      <span className="ml-auto self-center px-2 text-[0.65rem] text-white/45">Mise en forme visuelle · historique annulable</span>
    </div>
    <EditorContent editor={editor} />
  </div>;
}
