// Значки меню: тонкие линии, цвет берётся от текста
const paths = {
  home: 'M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5',
  folder: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  ai: 'M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.5 18.5h5',
  plan: 'M3 3h18v18H3zM3 12h8M11 3v5M11 12v9M16 12h5',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  facade: 'M3 21h18M5 21V9l7-5 7 5v12M9 12h2v2H9zM13 12h2v2h-2zM10 21v-4h4v4',
  walk: 'M13 5.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM12 8l-3 6 4 3 1 5M9 14l-3 7M12 8l3 4 4 1M12 8l-4 2-1 3',
  sofa: 'M5 12V8a2 2 0 012-2h10a2 2 0 012 2v4M3 12a2 2 0 012 2v1h14v-1a2 2 0 014 0v4H1v-4a2 2 0 012-2zM5 18v2M19 18v2',
  tree: 'M12 3l6 8h-3l4 6H5l4-6H6zM12 17v4',
  pdf: 'M6 3h8l5 5v13H6zM14 3v5h5M12.5 11v7M9.5 15.5l3 3 3-3',
  catalog: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  users: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M18 14.5a7 7 0 014 6.5',
  user: 'M12 12a4.5 4.5 0 100-9 4.5 4.5 0 000 9zM4 21a8 8 0 0116 0',
  mic: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6',
  exit: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9'
}

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
