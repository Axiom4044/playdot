/**
 * 打地鼠角色的内联 SVG（封面插画与游戏内共用）。
 */
const mole = (body, dark, belly, earInner) => `
<svg class="critter-svg" viewBox="0 0 120 130" aria-hidden="true" focusable="false">
  <circle cx="29" cy="65" r="12" fill="${body}" stroke="#141824" stroke-width="5"/>
  <circle cx="91" cy="65" r="12" fill="${body}" stroke="#141824" stroke-width="5"/>
  <circle cx="29" cy="65" r="5" fill="${earInner}"/>
  <circle cx="91" cy="65" r="5" fill="${earInner}"/>
  <path d="M18 130C12 94 22 58 60 56C98 58 108 94 102 130Z" fill="${body}" stroke="#141824" stroke-width="5" stroke-linejoin="round"/>
  <path d="M48 58c1-8 5-12 9-13M72 58c-1-8-5-12-9-13" fill="none" stroke="#141824" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="60" cy="103" rx="30" ry="25" fill="${belly}" stroke="#141824" stroke-width="4"/>
  <circle cx="44" cy="82" r="6" fill="#141824"/>
  <circle cx="76" cy="82" r="6" fill="#141824"/>
  <circle cx="46" cy="79.8" r="2" fill="#FFF9EC"/>
  <circle cx="78" cy="79.8" r="2" fill="#FFF9EC"/>
  <ellipse cx="60" cy="94" rx="8.5" ry="6.5" fill="#FF5B35" stroke="#141824" stroke-width="3.5"/>
  <path d="M52 104v10h7v-9M68 104v10h-7v-9" fill="#FFF9EC" stroke="#141824" stroke-width="3.2" stroke-linejoin="round"/>
  <ellipse cx="29" cy="119" rx="13" ry="9" fill="${dark}" stroke="#141824" stroke-width="4"/>
  <ellipse cx="91" cy="119" rx="13" ry="9" fill="${dark}" stroke="#141824" stroke-width="4"/>
</svg>`;

const goldExtras = `
<g fill="#FFF9EC" stroke="#141824" stroke-width="3">
  <path d="M16 34l3.4 7.2 7.8.9-5.8 5.3 1.5 7.8L16 51.6l-6.9 3.6 1.5-7.8-5.8-5.3 7.8-.9Z"/>
  <path d="M104 40l2.4 5 5.4.6-4 3.7 1 5.4-4.8-2.5-4.8 2.5 1-5.4-4-3.7 5.4-.6Z"/>
</g>`;

export const CRITTER_SVGS = {
  mole: mole('#8C5A3C', '#6F442B', '#F0C89A', '#FF93A8'),
  gold: mole('#FFD84D', '#F0B429', '#FFF1B8', '#FF9D3D').replace('</svg>', `${goldExtras}</svg>`),
  bomb: `
<svg class="critter-svg" viewBox="0 0 120 130" aria-hidden="true" focusable="false">
  <path d="M74 48C82 28 96 26 104 14" fill="none" stroke="#FFD84D" stroke-width="7" stroke-linecap="round"/>
  <path d="M74 48C82 28 96 26 104 14" fill="none" stroke="#141824" stroke-width="2" stroke-linecap="round" opacity=".35"/>
  <circle cx="106" cy="12" r="10" fill="#FF5B35" stroke="#141824" stroke-width="4"/>
  <circle cx="60" cy="86" r="40" fill="#232842" stroke="#141824" stroke-width="6"/>
  <ellipse cx="45" cy="68" rx="13" ry="8" fill="#4B5584" transform="rotate(-32 45 68)"/>
  <path d="M34 78l16 5M86 78l-16 5" fill="none" stroke="#FFF9EC" stroke-width="5.5" stroke-linecap="round"/>
  <circle cx="47" cy="91" r="5" fill="#FFF9EC"/>
  <circle cx="73" cy="91" r="5" fill="#FFF9EC"/>
  <path d="M47 107q13 8 26 0" fill="none" stroke="#FF5B35" stroke-width="5" stroke-linecap="round"/>
</svg>`,
};
