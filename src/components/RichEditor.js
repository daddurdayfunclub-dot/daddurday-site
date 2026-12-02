// src/components/RichEditor.js
// What-you-see-is-what-you-get editor for blog posts and activity guides.
// Headings, bold, italic, underline, lists, quotes, links, photos, YouTube/Vimeo
// videos and PDF attachments. Output is HTML, sanitized again when displayed.

import { useRef, useState } from 'react'
import { useEditor, EditorContent, Node, mergeAttributes } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Underline from '@tiptap/extension-underline'
import Placeholder from '@tiptap/extension-placeholder'
import { uploadImage, uploadPdf, videoEmbedUrl } from '../lib/media'

const Video = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() { return { src: { default: null } } },
  parseHTML() {
    return [{ tag: 'div[data-video]', getAttrs: el => ({ src: el.querySelector('iframe')?.getAttribute('src') }) }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { 'data-video': '', class: 'video-embed' },
      ['iframe', mergeAttributes({
        src: HTMLAttributes.src, frameborder: '0', allowfullscreen: 'true', loading: 'lazy',
        allow: 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
      })]]
  },
  addCommands() {
    return { setVideo: src => ({ commands }) => commands.insertContent({ type: this.name, attrs: { src } }) }
  }
})

function ToolButton({ onClick, active, label, children, disabled }) {
  return (
    <button type="button" onMouseDown={e => e.preventDefault()} onClick={onClick} disabled={disabled}
      aria-label={label} title={label} aria-pressed={!!active}
      className={`rte-btn${active ? ' is-active' : ''}`}>{children}</button>
  )
}

export default function RichEditor({ value, onChange, placeholder = 'Start writing...', folder = 'images' }) {
  const [mode, setMode] = useState(null) // 'link' | 'video' | null
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const photoInput = useRef(null)
  const pdfInput = useRef(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer' } }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder }),
      Video
    ],
    content: value || '',
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML())
  })

  if (!editor) return null

  function openBar(next) {
    setError('')
    if (mode === next) { setMode(null); return }
    setUrl(next === 'link' ? (editor.getAttributes('link').href || '') : '')
    setMode(next)
  }

  function applyUrl() {
    const value = url.trim()
    if (mode === 'link') {
      if (!value) editor.chain().focus().unsetLink().run()
      else {
        const href = /^(https?:|mailto:|\/)/i.test(value) ? value : `https://${value}`
        if (editor.state.selection.empty) editor.chain().focus().insertContent(`<a href="${href}">${value}</a> `).run()
        else editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
      }
    } else if (mode === 'video') {
      const embed = videoEmbedUrl(value)
      if (!embed) { setError('Paste a YouTube or Vimeo link.'); return }
      editor.chain().focus().setVideo(embed).run()
    }
    setMode(null); setUrl('')
  }

  async function onPhoto(e) {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    setBusy('Uploading photo...'); setError('')
    try {
      const src = await uploadImage(file, folder)
      editor.chain().focus().setImage({ src, alt: '' }).run()
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }

  async function onPdf(e) {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    setBusy('Uploading PDF...'); setError('')
    try {
      const href = await uploadPdf(file, 'files')
      const name = file.name.replace(/\.pdf$/i, '').replace(/[&<>"]/g, '')
      editor.chain().focus().insertContent(`<p><a href="${href}">Download PDF: ${name}</a></p>`).run()
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }

  const c = () => editor.chain().focus()
  return (
    <div className="rte">
      <div className="rte-toolbar" role="toolbar" aria-label="Formatting">
        <ToolButton label="Heading" active={editor.isActive('heading', { level: 2 })} onClick={() => c().toggleHeading({ level: 2 }).run()}>H2</ToolButton>
        <ToolButton label="Subheading" active={editor.isActive('heading', { level: 3 })} onClick={() => c().toggleHeading({ level: 3 }).run()}>H3</ToolButton>
        <span className="rte-sep" />
        <ToolButton label="Bold" active={editor.isActive('bold')} onClick={() => c().toggleBold().run()}><b>B</b></ToolButton>
        <ToolButton label="Italic" active={editor.isActive('italic')} onClick={() => c().toggleItalic().run()}><i>I</i></ToolButton>
        <ToolButton label="Underline" active={editor.isActive('underline')} onClick={() => c().toggleUnderline().run()}><u>U</u></ToolButton>
        <span className="rte-sep" />
        <ToolButton label="Bullet list" active={editor.isActive('bulletList')} onClick={() => c().toggleBulletList().run()}>• List</ToolButton>
        <ToolButton label="Numbered list" active={editor.isActive('orderedList')} onClick={() => c().toggleOrderedList().run()}>1. List</ToolButton>
        <ToolButton label="Quote" active={editor.isActive('blockquote')} onClick={() => c().toggleBlockquote().run()}>“ ”</ToolButton>
        <span className="rte-sep" />
        <ToolButton label="Link" active={editor.isActive('link') || mode === 'link'} onClick={() => openBar('link')}>Link</ToolButton>
        <ToolButton label="Add photo" onClick={() => photoInput.current?.click()} disabled={!!busy}>Photo</ToolButton>
        <ToolButton label="Add video" active={mode === 'video'} onClick={() => openBar('video')}>Video</ToolButton>
        <ToolButton label="Attach PDF" onClick={() => pdfInput.current?.click()} disabled={!!busy}>PDF</ToolButton>
        <span className="rte-sep" />
        <ToolButton label="Undo" onClick={() => c().undo().run()} disabled={!editor.can().undo()}>↺</ToolButton>
        <ToolButton label="Redo" onClick={() => c().redo().run()} disabled={!editor.can().redo()}>↻</ToolButton>
      </div>
      {mode && (
        <div className="rte-bar">
          <input className="form-input" autoFocus value={url} onChange={e => setUrl(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); applyUrl() } if (e.key === 'Escape') setMode(null) }}
            placeholder={mode === 'link' ? 'Paste a web address (leave empty to remove the link)' : 'Paste a YouTube or Vimeo link'} />
          <button type="button" className="btn btn-primary btn-sm" onClick={applyUrl}>{mode === 'link' ? 'Apply' : 'Insert'}</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMode(null)}>Cancel</button>
        </div>
      )}
      {(busy || error) && <div className={`rte-status${error ? ' is-error' : ''}`}>{error || busy}</div>}
      <EditorContent editor={editor} className="rte-body rich-content" />
      <input ref={photoInput} type="file" accept="image/*" hidden onChange={onPhoto} />
      <input ref={pdfInput} type="file" accept="application/pdf" hidden onChange={onPdf} />
    </div>
  )
}
