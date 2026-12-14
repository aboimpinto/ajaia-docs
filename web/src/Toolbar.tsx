import { type Editor, useEditorState } from '@tiptap/react'
import {
  Bold,
  ChevronDown,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
  Underline,
  RemoveFormatting,
  type LucideIcon,
} from 'lucide-react'

export default function Toolbar({ editor, markdown }: { editor: Editor; markdown: boolean }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      undo: e.can().undo(),
      redo: e.can().redo(),
      heading: e.getAttributes('heading').level || 0,
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
    }),
  })
  const tool = (
    Icon: LucideIcon,
    title: string,
    action: () => void,
    active?: boolean,
    disabled = false,
  ) => (
    <button
      className="icon"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={action}
    >
      <Icon size={18} />
    </button>
  )
  const chain = () => editor.chain().focus()
  return (
    <div className="toolbar" role="group" aria-label="Text formatting">
      {tool(Undo2, 'Undo', () => chain().undo().run(), undefined, !state.undo)}
      {tool(Redo2, 'Redo', () => chain().redo().run(), undefined, !state.redo)}
      <i />
      <label>
        <select
          aria-label="Text style"
          value={state.heading}
          onChange={(e) => {
            const level = Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6
            if (level) chain().setHeading({ level }).run()
            else chain().setParagraph().run()
          }}
        >
          <option value="0">Normal text</option>
          {(markdown ? [1, 2, 3, 4, 5, 6] : [1, 2, 3]).map((n) => (
            <option key={n} value={n}>
              Heading {n}
            </option>
          ))}
        </select>
        <ChevronDown size={14} />
      </label>
      <i />
      {tool(Bold, 'Bold', () => chain().toggleBold().run(), state.bold)}
      {tool(Italic, 'Italic', () => chain().toggleItalic().run(), state.italic)}
      {tool(Underline, 'Underline', () => chain().toggleUnderline().run(), state.underline)}
      {tool(Strikethrough, 'Strikethrough', () => chain().toggleStrike().run(), state.strike)}
      <i />
      {tool(List, 'Bulleted list', () => chain().toggleBulletList().run(), state.bullet)}
      {tool(ListOrdered, 'Numbered list', () => chain().toggleOrderedList().run(), state.ordered)}
      {tool(Quote, 'Block quote', () => chain().toggleBlockquote().run(), state.quote)}
      <i />
      {tool(RemoveFormatting, 'Clear formatting', () => chain().unsetAllMarks().clearNodes().run())}
    </div>
  )
}
