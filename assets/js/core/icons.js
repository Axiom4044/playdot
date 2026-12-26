/**
 * 统一的内联 SVG 图标库。所有图标继承 currentColor，无外部资源依赖。
 */
const base = (body, { filled = false } = {}) =>
  `<svg class="icon-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${
    filled
      ? 'fill="currentColor" stroke="none"'
      : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
  }>${body}</svg>`;

export const ICONS = {
  play: base('<path d="M7.5 5.2v13.6a.8.8 0 0 0 1.22.68l11.1-6.8a.8.8 0 0 0 0-1.36L8.72 4.52A.8.8 0 0 0 7.5 5.2Z"/>', { filled: true }),
  pause: base('<rect x="6.2" y="5" width="4.2" height="14" rx="1.3"/><rect x="13.6" y="5" width="4.2" height="14" rx="1.3"/>', { filled: true }),
  restart: base('<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4.5v4.2h4.2"/>'),
  volume: base('<path d="M4 9.5v5h3.4l4.4 3.6a.6.6 0 0 0 1-.47V6.37a.6.6 0 0 0-1-.47L7.4 9.5H4Z"/><path d="M16 9a4.4 4.4 0 0 1 0 6"/><path d="M18.7 6.4a8 8 0 0 1 0 11.2"/>'),
  volumeOff: base('<path d="M4 9.5v5h3.4l4.4 3.6a.6.6 0 0 0 1-.47V6.37a.6.6 0 0 0-1-.47L7.4 9.5H4Z"/><path d="m16.2 9.6 5 4.8M21.2 9.6l-5 4.8"/>'),
  search: base('<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.6 15.6 4.2 4.2"/>'),
  dice: base('<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="8.6" cy="8.6" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.4" cy="15.4" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.4" cy="8.6" r="1.2" fill="currentColor" stroke="none"/><circle cx="8.6" cy="15.4" r="1.2" fill="currentColor" stroke="none"/>'),
  arrowRight: base('<path d="M4.5 12h14.2"/><path d="m13 6.2 5.7 5.8-5.7 5.8"/>'),
  arrowLeft: base('<path d="M19.5 12H5.3"/><path d="m11 6.2-5.7 5.8 5.7 5.8"/>'),
  arrowUpRight: base('<path d="M7 17 17 7"/><path d="M8.2 7H17v8.8"/>'),
  arrowUp: base('<path d="M12 19V5"/><path d="m6.2 10.8 5.8-5.8 5.8 5.8"/>'),
  arrowDown: base('<path d="M12 5v14"/><path d="m17.8 13.2-5.8 5.8-5.8-5.8"/>'),
  arrowLeftSmall: base('<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>'),
  arrowRightSmall: base('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'),
  trophy: base('<path d="M8 4.5h8v5.2a4 4 0 0 1-8 0V4.5Z"/><path d="M8 6H4.8v1.7A3.3 3.3 0 0 0 8 11M16 6h3.2v1.7A3.3 3.3 0 0 1 16 11"/><path d="M12 13.7V17M8.6 20h6.8M9.6 17h4.8v3H9.6z"/>'),
  clock: base('<circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3.1 2"/>'),
  star: base('<path d="m12 2.9 2.72 5.8 6.33.82-4.65 4.36 1.2 6.27L12 17.13l-5.6 3.02 1.2-6.27L2.95 9.52l6.33-.82L12 2.9Z"/>', { filled: true }),
  sparkle: base('<path d="M12 2.5c.6 5.2 2.8 7.4 8 8-5.2.6-7.4 2.8-8 8-.6-5.2-2.8-7.4-8-8 5.2-.6 7.4-2.8 8-8Z"/><path d="M19 15.5c.25 2 1.1 2.85 3.1 3.1-2 .25-2.85 1.1-3.1 3.1-.25-2-1.1-2.85-3.1-3.1 2-.25 2.85-1.1 3.1-3.1Z" transform="translate(-1.2 -1.2) scale(.86)"/>', { filled: true }),
  flag: base('<path d="M6 21V4"/><path d="M6 4.6c3.3-1.7 6.4 1.7 9.6 0 1.3-.7 2.4-.8 3.4-.4v8.3c-1-.4-2.1-.3-3.4.4-3.2 1.7-6.3-1.7-9.6 0"/>'),
  heart: base('<path d="M12 20.2S3.8 15.4 3.8 9.4A4.5 4.5 0 0 1 12 6.7a4.5 4.5 0 0 1 8.2 2.7c0 6-8.2 10.8-8.2 10.8Z"/>'),
  close: base('<path d="m6 6 12 12M18 6 6 18"/>'),
  check: base('<path d="m4.8 12.6 4.5 4.4L19.4 6.8"/>'),
  chevronDown: base('<path d="m6 9.2 6 6 6-6"/>'),
  keyboard: base('<rect x="2.6" y="5.6" width="18.8" height="12.8" rx="3"/><path d="M6.5 9.5h.01M10 9.5h.01M13.5 9.5h.01M17 9.5h.01M6.5 13h.01M17.5 13h.01M9.5 14.8h5"/>'),
  touch: base('<path d="M9.2 11.4V6.2a1.6 1.6 0 0 1 3.2 0v4.1"/><path d="M12.4 10.3a1.5 1.5 0 0 1 3 0v.7"/><path d="M15.4 11a1.5 1.5 0 0 1 3 0v1.2"/><path d="M18.4 12.2a1.5 1.5 0 0 1 3 0v2.6c0 3.6-2.3 6.2-6 6.2h-1.2c-2.2 0-3.6-.9-4.8-2.6l-3.8-5.2a1.55 1.55 0 0 1 2.4-1.95l1.2 1.3"/>'),
  rotate: base('<path d="M20 12a8 8 0 1 1-2.35-5.65"/><path d="M20 4.5v4.8h-4.8"/>'),
  drop: base('<path d="M12 3.5v11.8"/><path d="m7.2 10.8 4.8 4.8 4.8-4.8"/><path d="M4.5 20h15"/>'),
  hold: base('<rect x="3.5" y="7.5" width="17" height="12.5" rx="2.5"/><path d="M3.5 11.5h17M8 7.5V4.8h8v2.7"/>'),
  bomb: base('<circle cx="11" cy="14" r="6.4"/><path d="m15.8 9.2 1.9-1.9M18 4.8v2.6M21.2 8h-2.6"/><path d="M8.2 11.6a3.6 3.6 0 0 1 1.8-1.7" opacity=".8"/>'),
  mouse: base('<rect x="7" y="2.8" width="10" height="18.4" rx="5"/><path d="M12 6.4v4.2"/>'),
  info: base('<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.2"/><circle cx="12" cy="7.8" r="1" fill="currentColor" stroke="none"/>'),
  grid: base('<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>'),
  fire: base('<path d="M12.2 2.8c.6 3.1-.6 4.6-2.3 6.3-1.7 1.8-3 3.3-3 5.9A5.1 5.1 0 0 0 12 20.2a5.1 5.1 0 0 0 5.1-5.2c0-2.1-.9-3.8-2-5.2-.3 1.4-.9 2.3-1.8 2.8.4-3.3-.3-6.4-1.1-9.8Z"/>'),
  refresh: base('<path d="M4.8 12a7.2 7.2 0 0 1 12.5-4.9L20 9.6"/><path d="M20 4.8v4.8h-4.8"/><path d="M19.2 12a7.2 7.2 0 0 1-12.5 4.9L4 14.4"/><path d="M4 19.2v-4.8h4.8"/>'),
};

export function icon(name, extraClass = '') {
  const svg = ICONS[name];
  if (!svg) return '';
  return extraClass ? svg.replace('class="icon-svg"', `class="icon-svg ${extraClass}"`) : svg;
}
