// Картинка комнаты в цветах стиля. У каждого стиля свои детали
function Decor({ code, accent, wood }) {
  // национальный: сюзане на стене
  if (code === 'national') return <g transform="translate(212 40)">
    <circle r="24" fill={accent} /><circle r="17" fill="#f3d9a4" /><circle r="10" fill="#1f5f6b" /><circle r="4" fill="#f3d9a4" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} r="4" cy="-28" fill={accent} transform={`rotate(${a})`} />)}
  </g>
  // классический: картины в рамах
  if (code === 'classic') return <g stroke="#c9a14a" strokeWidth="3">
    <rect x="180" y="20" width="30" height="40" fill="#6b7f86" /><rect x="220" y="28" width="26" height="30" fill="#8a6a4f" />
  </g>
  // скандинавский: круглое зеркало и полка
  if (code === 'scandi') return <g>
    <circle cx="206" cy="42" r="22" fill="#dfeaf0" stroke={wood} strokeWidth="3" />
    <path d="M240 40h38" stroke={wood} strokeWidth="4" /><rect x="246" y="28" width="7" height="10" fill={accent} /><circle cx="268" cy="33" r="5" fill="#6f9a6a" />
  </g>
  // современный: большая картина
  return <g>
    <rect x="176" y="18" width="82" height="48" rx="3" fill="#fff" /><circle cx="202" cy="42" r="14" fill={accent} /><path d="M218 56l18-28 16 28z" fill={wood} />
  </g>
}

export default function ThemePicture({ theme }) {
  const { code, wallColor: wall, accentColor: accent, woodColor: wood } = theme
  return (
    <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`shade-${code}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".22" /></linearGradient>
        <radialGradient id={`light-${code}`}><stop offset="0" stopColor="#ffd98a" stopOpacity=".85" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="320" height="112" fill={wall} />
      <rect width="320" height="112" fill={`url(#shade-${code})`} />
      {/* окно */}
      <rect x="22" y="14" width="66" height="70" rx="3" fill="#a9d6f5" stroke={wood} strokeWidth="4" />
      <path d="M22 66q20-18 34-6t32-10v34H22z" fill="#8fc08a" /><circle cx="70" cy="32" r="8" fill="#ffe08a" />
      <path d="M55 14v70M22 49h66" stroke={wood} strokeWidth="2" />
      <path d="M14 10h16q-4 40 2 90H14zM96 10H80q4 40-2 90h18z" fill={accent} opacity=".75" />
      <Decor code={code} accent={accent} wood={wood} />
      {/* пол и ковёр */}
      <rect y="112" width="320" height="38" fill={wood} />
      <path d="M0 124h320M0 138h320M60 112v12M150 124v14M250 112v12M100 138v12M220 138v12" stroke="#0003" />
      <ellipse cx="176" cy="133" rx="104" ry="13" fill={accent} opacity=".45" />
      {code === 'national' && <ellipse cx="176" cy="133" rx="84" ry="9" fill="none" stroke="#f3d9a4" strokeWidth="2" strokeDasharray="6 4" />}
      {/* диван с подушками */}
      <ellipse cx="166" cy="128" rx="78" ry="5" fill="#0004" />
      <rect x="104" y="72" width="124" height="34" rx="12" fill={accent} />
      <rect x="92" y="90" width="148" height="30" rx="10" fill={accent} stroke="#0003" />
      <path d="M166 92v26" stroke="#0003" />
      <path d="M108 120v8M224 120v8" stroke={wood} strokeWidth="5" />
      <rect x="112" y="80" width="26" height="20" rx="6" fill="#fff" opacity=".8" transform="rotate(-8 125 90)" />
      <rect x="194" y="80" width="26" height="20" rx="6" fill="#f3d9a4" opacity=".9" transform="rotate(8 207 90)" />
      {/* торшер и цветок */}
      <circle cx="262" cy="80" r="34" fill={`url(#light-${code})`} />
      <path d="M262 82v46M252 128h20" stroke="#333" strokeWidth="2.5" /><path d="M252 68h20l6 18h-32z" fill="#fff3d6" />
      <path d="M298 112c-16-6-18-30-6-34 2 10 8 12 6 34zM298 112c14-10 20-28 10-36-6 8-12 16-10 36zM298 112c-4-20 0-40 6-44 6 12 4 28-6 44z" fill="#4f8a5b" />
      <path d="M288 110h20l-4 20h-12z" fill="#c9744f" />
    </svg>
  )
}
