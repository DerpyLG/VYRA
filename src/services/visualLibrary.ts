export const visualAssets = [
  { id: 'visual-aurora', name: 'Aurora violeta', category: 'Fondos', art: '<defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#17112e"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><rect width="320" height="180" fill="url(#g)"/><circle cx="260" cy="30" r="100" fill="#c4b5fd" opacity=".25"/>' },
  { id: 'visual-sunset', name: 'Atardecer coral', category: 'Fondos', art: '<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fbbf24"/><stop offset="1" stop-color="#be185d"/></linearGradient></defs><rect width="320" height="180" fill="url(#g)"/>' },
  { id: 'visual-ocean', name: 'Océano profundo', category: 'Fondos', art: '<rect width="320" height="180" fill="#082f49"/><path d="M0 100Q80 20 160 100T320 100V180H0Z" fill="#0891b2"/><path d="M0 140Q80 60 160 140T320 140V180H0Z" fill="#22d3ee"/>' },
  { id: 'visual-mountains', name: 'Montañas minimalistas', category: 'Ilustraciones', art: '<circle cx="235" cy="42" r="27" fill="#fbbf24"/><path d="M0 180L105 35 210 180Z" fill="#64748b"/><path d="M90 180L210 65 320 180Z" fill="#334155"/><path d="M78 72L105 35 132 72 105 60Z" fill="#f8fafc"/>' },
  { id: 'visual-plant', name: 'Planta de estudio', category: 'Ilustraciones', art: '<path d="M160 120V25M160 80Q75 75 90 30Q155 25 160 80M160 65Q235 65 235 15Q165 10 160 65" fill="#65a30d" stroke="#365314" stroke-width="4"/><path d="M120 115H200L188 175H132Z" fill="#c08457"/>' },
  { id: 'visual-planet', name: 'Planeta orbital', category: 'Ilustraciones', art: '<circle cx="160" cy="90" r="65" fill="#8b5cf6"/><ellipse cx="160" cy="90" rx="115" ry="24" transform="rotate(-22 160 90)" fill="none" stroke="#c4b5fd" stroke-width="9"/><circle cx="135" cy="65" r="12" fill="#ddd6fe" opacity=".5"/>' },
  { id: 'visual-divider', name: 'Separador editorial', category: 'Decoración', art: '<path d="M20 90H135M185 90H300" stroke="#c4b5fd" stroke-width="3"/><path d="M160 72L178 90 160 108 142 90Z" fill="#a78bfa"/>' },
  { id: 'visual-corners', name: 'Esquinas de cámara', category: 'Decoración', art: '<path d="M12 52V12H62M258 12H308V52M308 128V168H258M62 168H12V128" fill="none" stroke="#a3e635" stroke-width="5"/>' },
  { id: 'visual-live', name: 'Marco directo', category: 'Streaming', art: '<rect x="5" y="5" width="310" height="170" rx="12" fill="none" stroke="#a78bfa" stroke-width="6"/><rect x="12" y="12" width="62" height="23" rx="5" fill="#dc2626"/><circle cx="24" cy="23" r="4" fill="white"/><text x="33" y="27" font-size="11" fill="white" font-family="sans-serif">LIVE</text>' },
  { id: 'visual-lower', name: 'Rótulo de streaming', category: 'Streaming', art: '<path d="M12 115H270L308 150 270 170H12Z" fill="#17112e" stroke="#8b5cf6" stroke-width="3"/><path d="M12 115H22V170H12Z" fill="#a3e635"/>' },
] as const;
export type VisualAsset = typeof visualAssets[number];
export function visualAssetUrl(asset: VisualAsset): string {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">${asset.art}</svg>`);
}
