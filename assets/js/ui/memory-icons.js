/**
 * 记忆翻牌的 12 个图案：统一 48×48 内联 SVG，带专属颜色与柔和底色。
 */
const svg = (body) => `<svg class="mem-icon-svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${body}</svg>`;

export const MEMORY_ICONS = [
  {
    id: 'star',
    name: '星星',
    color: '#D99A00',
    bg: '#FFF2BF',
    svg: svg('<path d="M24 5.5l5.3 11.4 12.5 1.7-9.1 8.7 2.2 12.4L24 33.8 13.1 39.7l2.2-12.4-9.1-8.7 12.5-1.7L24 5.5Z" fill="currentColor"/>'),
  },
  {
    id: 'moon',
    name: '月亮',
    color: '#5B5BD6',
    bg: '#E8E6FF',
    svg: svg(
      '<path d="M34.2 35.4A15.8 15.8 0 0 1 18.4 10.7 16.2 16.2 0 1 0 39 31.9a15.8 15.8 0 0 1-4.8 3.5Z" fill="currentColor"/><circle cx="35.5" cy="12.5" r="2.4" fill="currentColor"/><circle cx="41" cy="20" r="1.4" fill="currentColor"/>',
    ),
  },
  {
    id: 'bolt',
    name: '闪电',
    color: '#E8451F',
    bg: '#FFE3D6',
    svg: svg('<path d="M27.8 4 9.5 27.4h11.6L18.4 44 38.5 20H26.2L27.8 4Z" fill="currentColor"/>'),
  },
  {
    id: 'heart',
    name: '爱心',
    color: '#E64C7B',
    bg: '#FFE0E9',
    svg: svg(
      '<path d="M24 41.5S7 31.6 7 19.6A9.4 9.4 0 0 1 24 13.8a9.4 9.4 0 0 1 17 5.8c0 12-17 21.9-17 21.9Z" fill="currentColor"/><path d="M13.5 19.2c.3-2.8 2.2-4.8 4.8-5.3" fill="none" stroke="#FFF9EC" stroke-width="2.6" stroke-linecap="round" opacity=".65"/>',
    ),
  },
  {
    id: 'leaf',
    name: '树叶',
    color: '#0F9D72',
    bg: '#DCF7EB',
    svg: svg(
      '<path d="M40 7.5C21.5 7.5 9.5 16.5 9.5 30.2c0 4.8 3.5 8.3 8.3 8.3C31.4 38.5 40 26.5 40 7.5Z" fill="currentColor"/><path d="M12.5 38.5C18.8 28 26.2 20.5 35.5 13.5" fill="none" stroke="#FFF9EC" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>',
    ),
  },
  {
    id: 'cloud',
    name: '云朵',
    color: '#2C7FD8',
    bg: '#DDF0FF',
    svg: svg(
      '<path d="M15.5 36.5h19.2a8.7 8.7 0 0 0 1.2-17.3A11.6 11.6 0 0 0 13.9 17 9.9 9.9 0 0 0 15.5 36.5Z" fill="currentColor"/><path d="M15 26.5c2.3-2.5 5.2-3.7 8.3-3.5" fill="none" stroke="#FFF9EC" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>',
    ),
  },
  {
    id: 'flame',
    name: '火焰',
    color: '#F0641E',
    bg: '#FFEBD9',
    svg: svg(
      '<path d="M26.5 4.5c1.6 8-2.2 11.9-6.2 16.3-3.4 3.7-5.8 7.2-5.8 12A10.2 10.2 0 0 0 24.6 43a10.1 10.1 0 0 0 10.2-10.5c0-4.2-2.1-7.3-4.4-10.1-.5 2.8-1.8 4.7-3.6 5.5.7-7.7-.3-15.2-1.1-23.4Z" fill="currentColor"/><path d="M24 43c-3 0-5-2.4-5-5.3 0-2.4 1.5-4.1 3-6 1-1.2 2-2.5 2.5-4.2 1.8 2.2 4.5 5.4 4.5 9.2 0 3.4-2 6.3-5 6.3Z" fill="#FFF9EC" opacity=".6"/>',
    ),
  },
  {
    id: 'gem',
    name: '宝石',
    color: '#7A55E8',
    bg: '#ECE5FF',
    svg: svg(
      '<path d="M16 7.5h16l8.5 10.7L24 41 7.5 18.2 16 7.5Z" fill="currentColor"/><path d="M7.5 18.2h33M16 7.5l8 10.7 8-10.7M24 18.2V41" fill="none" stroke="#FFF9EC" stroke-width="2" opacity=".65"/>',
    ),
  },
  {
    id: 'rocket',
    name: '火箭',
    color: '#2848FF',
    bg: '#E2E7FF',
    svg: svg(
      '<path d="M24 4c7.2 5.1 10.8 12.4 10.8 20.8 0 3.7-.9 7.2-2.6 10.3H15.8A22.5 22.5 0 0 1 13.2 24.8C13.2 16.4 16.8 9.1 24 4Z" fill="currentColor"/><circle cx="24" cy="19.2" r="4.4" fill="#FFF9EC"/><path d="M15.8 32.4 9.5 37.8l1.1 7 7.2-4.2M32.2 32.4l6.3 5.4-1.1 7-7.2-4.2" fill="currentColor"/><path d="M24 35.2c1.7 2.9 1.7 5.8 0 8.8-1.7-3-1.7-5.9 0-8.8Z" fill="#FFB23D"/>',
    ),
  },
  {
    id: 'flower',
    name: '花朵',
    color: '#D9488F',
    bg: '#FFE2F0',
    svg: svg(
      '<g fill="currentColor"><ellipse cx="24" cy="12" rx="6.2" ry="8.6"/><ellipse cx="24" cy="12" rx="6.2" ry="8.6" transform="rotate(72 24 24)"/><ellipse cx="24" cy="12" rx="6.2" ry="8.6" transform="rotate(144 24 24)"/><ellipse cx="24" cy="12" rx="6.2" ry="8.6" transform="rotate(216 24 24)"/><ellipse cx="24" cy="12" rx="6.2" ry="8.6" transform="rotate(288 24 24)"/></g><circle cx="24" cy="24" r="5.8" fill="#FFD84D"/><circle cx="24" cy="24" r="2.4" fill="#FFF9EC"/>',
    ),
  },
  {
    id: 'fish',
    name: '小鱼',
    color: '#0E8FA8',
    bg: '#D8F3F8',
    svg: svg(
      '<path d="M6.5 24c6-8.7 13.2-13.2 22.3-12.2 4.6.5 8 3.2 10.2 7.7-2.2 4.6-5.6 7.3-10.2 7.8-9.1 1-16.3-3.4-22.3-11.3Z" fill="currentColor"/><path d="M36 20.2 45 12.5v23l-9-7.7Z" fill="currentColor"/><circle cx="17.2" cy="21.8" r="2.2" fill="#FFF9EC"/><path d="M20 28c3.2 2.4 6.6 3 10 2" fill="none" stroke="#FFF9EC" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>',
    ),
  },
  {
    id: 'crown',
    name: '皇冠',
    color: '#C48600',
    bg: '#FFF0C2',
    svg: svg(
      '<path d="M7.5 36.5 5 13.5l11.4 8.2L24 7.5l7.6 14.2L43 13.5l-2.5 23h-33Z" fill="currentColor"/><path d="M9.5 41.5h29" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="25" r="2.8" fill="#FFF9EC"/><circle cx="14" cy="29" r="2" fill="#FFF9EC" opacity=".7"/><circle cx="34" cy="29" r="2" fill="#FFF9EC" opacity=".7"/>',
    ),
  },
];
