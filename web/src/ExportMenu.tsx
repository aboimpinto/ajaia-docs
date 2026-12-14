import * as Menu from '@radix-ui/react-dropdown-menu'
import { ChevronDown, Download } from 'lucide-react'
import type { Doc } from './api'
import { downloadFormat } from './fileFormat'
import FileIcon from './FileIcon'

type Props = {
  type: Doc['fileType']
  busy: boolean
  download: (target?: 'pdf' | 'md') => void
}

export default function ExportMenu({ type, busy, download }: Props) {
  const format = downloadFormat(type)
  return (
    <div className="downloads">
      <button
        type="button"
        aria-label={format.label}
        title={format.label}
        disabled={busy}
        className="secondary download"
        onClick={() => download()}
      >
        <Download size={16} />
        <span>{busy ? '…' : '.' + format.extension}</span>
      </button>
      <Menu.Root>
        <Menu.Trigger
          disabled={busy}
          className="secondary export-toggle"
          title="Export as"
          aria-label="Export as"
        >
          <span>Export</span>
          <ChevronDown size={15} />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content
            aria-label="Export as"
            className="menu export-menu"
            collisionPadding={10}
            align="end"
            sideOffset={7}
          >
            <Menu.Label>Export a copy</Menu.Label>
            <Menu.Item onSelect={() => download('pdf')} aria-label="PDF">
              <FileIcon type="pdf" size={29} /> PDF <small>.pdf</small>
            </Menu.Item>
            {format.extension !== 'md' && (
              <Menu.Item onSelect={() => download('md')} aria-label="Markdown">
                <FileIcon type="md" size={29} /> Markdown <small>.md</small>
              </Menu.Item>
            )}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </div>
  )
}
