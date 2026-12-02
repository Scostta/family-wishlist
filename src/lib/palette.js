// Los seis papeles de regalo del diseño. A cada familiar le toca uno según el orden en que entró.
export const PALETTES = [
  { light: '#FF8E80', base: '#E8584B', lid: '#C9433A', inner: '#A93A31', ribbon: '#FFF1DD', ink: '#5E1A14' },
  { light: '#8FB8FF', base: '#5A86F0', lid: '#4670D6', inner: '#3A5FBE', ribbon: '#FFE3A8', ink: '#142F6E' },
  { light: '#8EE8C8', base: '#3FBF95', lid: '#2FA27D', inner: '#258565', ribbon: '#FFF1DD', ink: '#0E4A36' },
  { light: '#FFD36E', base: '#F2A92B', lid: '#D98F18', inner: '#B8770F', ribbon: '#7A2E5A', ink: '#5C3A00' },
  { light: '#FFB3D4', base: '#F2779F', lid: '#DB5F88', inner: '#C9567D', ribbon: '#FFF1DD', ink: '#5A1235' },
  { light: '#CDB8FF', base: '#9A7BF2', lid: '#8466DD', inner: '#6F52C7', ribbon: '#FFE3A8', ink: '#2E1A6E' },
];

export function paletteFor(index) {
  return PALETTES[((index % PALETTES.length) + PALETTES.length) % PALETTES.length];
}
