/* Shared by the life cycle charts. */
export const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

export const SKY = 'var(--color-sky)';
export const CORAL = 'var(--color-coral)';
export const SUN = 'var(--color-sun)';
export const MINT = 'var(--color-mint)';
