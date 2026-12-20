// Les masques du kit omettent des jaunes olive et incluent du feuillage dehors.
// Compléter uniquement dans les zones textiles des sprites d'origine.
export function tintTextile(id: string, pixels: Uint8ClampedArray, mask: Uint8ClampedArray, width: number, hex: string): void {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  for (let i = 0; i < pixels.length; i += 4) {
    const x = i / 4 % width, y = Math.floor(i / 4 / width);
    if (!pixels[i + 3] || (id === 'window-curtains' && (y < 8 || (x > 26 && x < 69))) ||
      (id === 'bed' && (y < 37 || y > 70)) || (id === 'chair' && (y < 24 || y > 41))) continue;
    const r = pixels[i]!, g = pixels[i + 1]!, b = pixels[i + 2]!;
    const olive = g >= r * 0.84 && g > b * 1.4;
    if ((!mask[i] && !olive) || g < r * 0.8 || g < b) continue;
    const light = (0.3 * r + 0.59 * g + 0.11 * b) / 143;
    for (let c = 0; c < 3; c++) pixels[i + c] = rgb[c]! * light;
  }
}
