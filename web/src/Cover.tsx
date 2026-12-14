// Small original vector prints. Reuse the same linework in a second palette.
const colors = [
  ['#9ac5fc', '#f2e9fb', '#fffadd', '#99b6eb', '#688fdd', '#426bc2', '#244696', '#162e71'],
  ['#ffb697', '#ffe4b9', '#fff6c9', '#faa78a', '#ef7f6a', '#cd5250', '#9e3f4d', '#622c46'],
  ['#89d6cf', '#edf6d4', '#fffee0', '#8bcec3', '#5ab7ad', '#29978f', '#126e73', '#0b4857'],
  ['#c7aff9', '#ffdfda', '#fff4da', '#c3ace4', '#a78bda', '#8266c4', '#564693', '#302968'],
  ['#eed997', '#fff4d4', '#fffad9', '#e7bc75', '#d68c51', '#af6240', '#844135', '#543036'],
  ['#a5d9f4', '#fff2e7', '#fffcee', '#81c8dd', '#5aa5d0', '#3180bf', '#275991', '#143d70'],
]

export default function Cover({ index }: { index: number }) {
  const [sky, mist, sun, far, mid, near, front, ink] = colors[index % colors.length]
  const scene = index % 3
  const id = 'sky' + index
  return (
    <svg className="cover" viewBox="0 0 480 165" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset=".82" stopColor={mist} />
        </linearGradient>
      </defs>
      <path d="M0 0H480V165H0Z" fill={'url(#' + id + ')'} />
      <circle cx={[310, 154, 277][scene]} cy={[57, 67, 63][scene]} r={[30, 39, 32][scene]} fill={sun} />
      <g fill="white" opacity=".52">
        <path d="M-10 56q63-3 81-8t40-3q15 4 39 2l70 9Z" />
        <path d="M301 34l35-4q14-6 29-3t20 3l68 4Z" />
      </g>
      {scene === 0 ? (
        <g>
          <path
            fill={far}
            d="M0 100L80 54 131 84 218 33 235 48 246 45 304 86 350 58 395 74 480 33V165H0Z"
          />
          <path
            fill="#fff"
            opacity=".85"
            d="M157 69L218 33 235 48 246 45 280 69 244 55 250 64 218 43 209 59 207 51 196 63 196 55Z"
          />
          <path
            fill={mid}
            d="M0 53L44 86 93 65 151 105 224 80 254 92 288 78 341 101 415 57 480 19V165H0Z"
          />
          <path
            fill={near}
            d="M0 87L33 77 132 121 178 113 228 128 314 106 353 90 390 88 480 50V165H0Z"
          />
          <path fill={mist} d="M96 126h274l-60 39H160Z" />
          <path fill={far} d="M127 130h98l-12 4h77l-14 3H174l-12 4h100l-34 5 73-3-30 19H121Z" />
          <path fill={front} d="M0 71Q117 128 224 142l-89 23H0ZM480 93Q397 127 294 133l-42 32H480Z" />
          <path fill={ink} d="M0 118L215 165H0ZM480 87L284 165H480Z" />
          {Array.from({ length: 74 }, (_, i) => {
            const x = i * 6.7
            const y = x < 230 ? 120 + x * 0.22 : 90 + (480 - x) * 0.4
            const h = (13 + ((i * 47) % 38)) * Math.pow(Math.abs(x - 245) / 245, 1.25)
            return (
              <path
                key={i}
                transform={'translate(' + x + ' ' + y + ') scale(' + h / 100 + ')'}
                fill={ink}
                d="M0-100L-14-58H-9L-22-29H-15L-29 6H29L15-29H22L9-58H14Z"
              />
            )
          })}
        </g>
      ) : scene === 1 ? (
        <g>
          <path fill={far} d="M0 111Q38 77 82 86T202 80T313 66T480 44V165H0Z" />
          <path fill={mid} d="M0 77Q65 65 179 107Q230 124 327 78T480 66V165H0Z" />
          <path fill={near} d="M480 72Q350 61 183 132L50 165H480Z" />
          <path fill={front} d="M0 93Q105 81 301 154L480 146V165H0Z" />
          <path fill={mist} d="M303 97Q216 117 272 123T210 165H107Q310 131 253 126T303 97" />
          <path fill={ink} d="M480 101Q381 94 274 165H480Z" />
          {[44, 59, 88, 351, 368, 385, 432, 441].map((x, i) => {
            const y = x < 100 ? 92 : 105 + Math.pow((455 - x) / 16, 2)
            const h = [53, 32, 23, 33, 59, 43, 34, 23][i]
            return (
              <path
                key={x}
                fill={ink}
                transform={'translate(' + x + ' ' + y + ') scale(' + h / 60 + ')'}
                d="M-1 4V-6Q-12-6 0-60Q12-6 1-6V4Z"
              />
            )
          })}
          <path d="M0 123Q84 128 149 165H0Z" fill={ink} />
          <path
            d="M0 130Q60 135 121 165M0 139Q56 147 89 165M0 153L57 165"
            stroke={front}
            strokeWidth="2"
            fill="none"
          />
        </g>
      ) : (
        <g>
          <path fill={far} d="M0 42Q54 76 91 72T165 80T245 93H480V165H0Z" />
          <path fill={mid} d="M480 52Q413 56 369 78T286 95H480ZM0 48Q45 63 83 85T157 96H0Z" />
          <path fill={near} d="M0 96H480V165H0Z" />
          <path fill={mid} d="M0 97H480L321 109 412 111 245 117 69 108 155 104Z" />
          <path fill={mist} d="M243 97H316L278 100 325 103H262L286 107H199L273 102Z" />
          <path
            fill={front}
            d="M0 65L78 86 95 100 122 103H0ZM480 51L428 71 408 91 364 98 354 102H480Z"
          />
          <path fill={sun} d="M214 71L185 123H214ZM217 82V123H233Z" />
          <path fill={ink} d="M179 126H237L229 134H192Z" />
          <path stroke={ink} strokeWidth="1.4" d="M215 69V128" />
          <path
            fill={mist}
            opacity=".6"
            d="M161 136H239L212 138 223 140H186L209 137ZM260 122H362L308 124ZM47 113H137L112 115Z"
          />
          <path fill={ink} d="M0 115Q62 131 125 165H0ZM480 102L412 120 405 129 351 137 306 165H480Z" />
        </g>
      )}
      <g
        transform={['translate(120 31)', 'translate(236 41)', 'translate(116 37)'][scene]}
        stroke={ink}
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <path d="M0 0q7 0 10 5q3-7 10-8M28 12q5 0 7 4q3-5 7-6M-21 13q4 0 6 3q1-4 6-5" />
      </g>
    </svg>
  )
}
