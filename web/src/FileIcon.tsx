import type { Doc } from './api'
import { downloadFormat } from './fileFormat'

const icons = {
  pdf: { ink: '#bc3340', paper: '#ffe0df', symbol: 'M10 17V9h4a3 3 0 0 1 0 6h-4' },
  docx: { ink: '#174997', paper: '#d5e9ff', symbol: 'M9 9l2.5 8 3-6 3 6L20 9' },
  md: {
    ink: '#7541c8',
    paper: '#eee4ff',
    symbol: 'M9 17V9l4 4.5L17 9v8m6-5v5m-2.5-2.5L23 17l2.5-2.5',
  },
  txt: { ink: '#087d72', paper: '#d5f4ed', symbol: 'M10 11V9h10v2m-5-2v8m-3 0h6' },
}

export default function FileIcon({ type, size = 34 }: { type: Doc['fileType'] | 'pdf'; size?: number }) {
  const { extension, name } = type === 'pdf' ? { extension: type, name: 'PDF' } : downloadFormat(type)
  const { ink, paper, symbol } = icons[extension]
  return (
    <span className="file-icon" role="img" aria-label={name} title={name}>
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 36 36">
        <path fill={paper} d="M8 1h13l9 9v21a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Z" />
        <path fill={ink} opacity=".45" d="M21 1v6a3 3 0 0 0 3 3h6Z" />
        <path
          d={symbol}
          fill="none"
          stroke={ink}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="2" y="20" width="30" height="14" rx="3" fill={ink} />
        <text
          x="17"
          y="30.5"
          fill="#fff"
          fontSize={extension === 'docx' ? 8.6 : 10.2}
          fontWeight="780"
          letterSpacing=".1"
          textAnchor="middle"
        >
          {extension.toUpperCase()}
        </text>
      </svg>
    </span>
  )
}
