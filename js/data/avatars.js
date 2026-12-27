// Avatarene fra Fristet. Nøklene lagres på profilen, så de må aldri endres.
const EYES = '<circle cx="9.5" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="14.5" cy="13" r="1" fill="currentColor" stroke="none"/>';

// 24×24 linjer, som ikonene ellers. Nøklene lagres, så de må aldri endres.
/** @type {Record<string, {label:string, svg:string}>} */
export const AVATARS = {
  katt: { label: 'Katt', svg: `<path d="M5 13V5l4 3a9 9 0 0 1 6 0l4-3v8a7 7 0 0 1-14 0Z"/>${EYES}<path d="M10.8 16l1.2 1 1.2-1"/>` },
  bjorn: { label: 'Bjørn', svg: `<path d="M6.3 9.2a2.8 2.8 0 1 1 3.4-3.4M17.7 9.2a2.8 2.8 0 1 0-3.4-3.4"/><circle cx="12" cy="13" r="7.5"/>${EYES}<path d="M10.5 16h3"/>` },
  kanin: { label: 'Kanin', svg: `<path d="M9.8 9.3C7.5 7.5 6.8 3 8.3 2.6S11.5 5.5 11.3 9M14.2 9.300C16.5 7.5 17.2 3 15.7 2.600S12.5 5.5 12.7 9"/><circle cx="12" cy="15" r="6.2"/><circle cx="9.8" cy="14.5" r="1" fill="currentColor" stroke="none"/><circle cx="14.2" cy="14.5" r="1" fill="currentColor" stroke="none"/><path d="M11 17.500h2"/>` },
  rev: { label: 'Rev', svg: `<path d="M4.5 4.5 9 7.500h6l4.5-3v7L12 20.5 4.5 11.500Z"/><circle cx="9.2" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="17.3" r="1" fill="currentColor" stroke="none"/>` },
  ugle: { label: 'Ugle', svg: '<path d="M5 4.500c2 1.5 4 2 7 2s5-.5 7-2V13a7 7 0 0 1-14 0Z"/><circle cx="9.2" cy="11.5" r="2.2"/><circle cx="14.8" cy="11.5" r="2.2"/><path d="M11 15l1 1.5 1-1.5"/>' },
  pingvin: { label: 'Pingvin', svg: `<path d="M5 20.500V11a7 7 0 0 1 14 0v9.500Z"/><path d="M8 20.500V13a2.3 2.3 0 0 1 4-1.5 2.3 2.3 0 0 1 4 1.500v7.5"/><circle cx="9.9" cy="13" r=".9" fill="currentColor" stroke="none"/><circle cx="14.1" cy="13" r=".9" fill="currentColor" stroke="none"/><path d="M11 15.500h2l-1 1.500Z"/>` },
  frosk: { label: 'Frosk', svg: '<path d="M6 9.500a2.7 2.7 0 1 1 4.7-1.200h2.600A2.7 2.7 0 1 1 18 9.500c1.5 1.2 2.5 2.7 2.5 4.5 0 3.5-3.8 5.5-8.5 5.500S3.5 17.5 3.5 14c0-1.8 1-3.3 2.5-4.500Z"/><circle cx="8" cy="7.8" r=".9" fill="currentColor" stroke="none"/><circle cx="16" cy="7.8" r=".9" fill="currentColor" stroke="none"/><path d="M8 14.500c2.4 1.7 5.6 1.7 8 0"/>' }
};
