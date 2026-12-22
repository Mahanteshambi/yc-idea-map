// Sectors come from YC's own industry label on each company, such as "B2B -> Security".
// About half of YC is labelled B2B, so the developer-facing part of it gets its own sector.
// The colours were checked against each other, the blue field and the yellow of a match, also for colour-blind viewers.
const DEV = ['Engineering, Product and Design', 'Infrastructure', 'Security'];
export const SECTORS = [
  ['Business software', '#ffffff'], ['Dev tools', '#3ff0cf'], ['Consumer', '#f55ef6'], ['Healthcare', '#fc718b'], ['Fintech', '#66d50c'],
  ['Industrials', '#f5b98a'], ['Real estate', '#08b3b4'], ['Education', '#dcabf9'], ['Government, other', '#ae9d1e']
].map(([name, color]) => ({ name, color }));
const PLACE = { Consumer: 2, Healthcare: 3, Fintech: 4, Industrials: 5, 'Real Estate and Construction': 6, Education: 7 };

export function sectorOf(label = '') {
  const [top, sub] = label.split(' -> ');
  return top === 'B2B' ? (DEV.includes(sub) ? 1 : 0) : PLACE[top] ?? SECTORS.length - 1;
}
export const sectorLabel = label => (label || 'Unspecified').replace(' -> ', ': ');
