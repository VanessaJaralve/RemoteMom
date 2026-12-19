import { Platform } from 'react-native';

/**
 * Official RemoteMoms Launchpad Brand Guide v1.0 (2026) palette.
 * - Warm Cream (#F6EBDD): main canvas and breathing room (~60%)
 * - Forest Green (#173D32): wordmark, headings, primary CTAs (~25%)
 * - Soft Sage (#A9C0A8): secondary panels, pills, supportive detail (~10%)
 * - Terracotta (#D56F51): small decorative accents ONLY (~5%, never body text on cream)
 * - Charcoal (#17221D): body copy and practical information (13.91:1 on Cream)
 * - Deep Rust (#6E342A): readable warm emphasis, eyebrows, warm badges (8.16:1 on Cream)
 */
export const BRAND_COLORS = {
  cream: '#F6EBDD',
  paper: '#FBF5EC',
  paperPure: '#FFFDF9',
  forest: '#173D32',
  forestDark: '#0F2B23',
  sage: '#A9C0A8',
  sageTint: '#E3ECE2',
  sageBorder: '#9BB59A',
  terracotta: '#D56F51',
  charcoal: '#17221D',
  charcoalSoft: '#37453F',
  rust: '#6E342A',
  rustTint: '#F4E4DB',
  rustBorder: '#D9B8AA',
  border: '#D9CFC0',
  backdrop: 'rgba(23, 61, 50, 0.42)'
} as const;

export const LIFE_AREA_COLORS = {
  work: '#173D32',
  kid: '#6E342A',
  health: '#3E6352',
  household: '#555E59'
} as const;

export const SURFACE_COLORS = {
  background: '#F6EBDD',
  card: '#FBF5EC',
  input: '#FFFDF9',
  text: '#17221D',
  heading: '#173D32',
  muted: '#37453F',
  border: '#D9CFC0',
  onDark: '#F6EBDD'
} as const;

export const BRAND_FONTS = {
  script: Platform.select({ web: "'Allura', cursive", default: undefined }),
  heading: Platform.select({ web: "'Josefin Sans', Arial, sans-serif", default: undefined }),
  body: Platform.select({ web: "'Source Sans 3', Arial, sans-serif", default: undefined })
} as const;
