const L_CODES = [
  "0001101",
  "0011001",
  "0010011",
  "0111101",
  "0100011",
  "0110001",
  "0101111",
  "0111011",
  "0110111",
  "0001011",
];

const G_CODES = [
  "0100111",
  "0110011",
  "0011011",
  "0100001",
  "0011101",
  "0111001",
  "0000101",
  "0010001",
  "0001001",
  "0010111",
];

const R_CODES = [
  "1110010",
  "1100110",
  "1101100",
  "1000010",
  "1011100",
  "1001110",
  "1010000",
  "1000100",
  "1001000",
  "1110100",
];

const PARITY_PATTERNS = [
  "LLLLLL",
  "LLGLGG",
  "LLGGLG",
  "LLGGGL",
  "LGLLGG",
  "LGGLLG",
  "LGGGLL",
  "LGLGLG",
  "LGLGGL",
  "LGGLGL",
];

export function normalizeIsbn13(raw?: string): string {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  const base12 = digits.length >= 12 ? digits.slice(0, 12) : "978600845001";
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const d = Number(base12[i]);
    sum += i % 2 === 0 ? d : d * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return `${base12}${check}`;
}

export function buildEan13BarcodeSvg(rawIsbn?: string): string {
  const ean = normalizeIsbn13(rawIsbn);
  const firstDigit = Number(ean[0]);
  const parity = PARITY_PATTERNS[firstDigit] || "LLLLLL";

  const bars: boolean[] = [];
  // Left guard: 101
  bars.push(true, false, true);

  for (let i = 0; i < 6; i++) {
    const digit = Number(ean[i + 1]);
    const code = parity[i] === "G" ? G_CODES[digit] : L_CODES[digit];
    for (const bit of code) bars.push(bit === "1");
  }

  // Center guard: 01010
  bars.push(false, true, false, true, false);

  for (let i = 7; i < 13; i++) {
    const digit = Number(ean[i]);
    const code = R_CODES[digit];
    for (const bit of code) bars.push(bit === "1");
  }

  // Right guard: 101
  bars.push(true, false, true);

  // Build crisp SVG rects cleanly merged per consecutive run
  const quiet = 10;
  const modW = 1.4;
  const totalW = Math.round(quiet * 2 + bars.length * modW);
  const totalH = 62;
  const rects: string[] = [];

  for (let i = 0; i < bars.length; i++) {
    if (!bars[i]) continue;
    const isGuard = i < 3 || (i >= 45 && i < 50) || i >= 92;
    const barH = isGuard ? 48 : 42;
    const x = (quiet + i * modW).toFixed(2);
    rects.push(`<rect x="${x}" y="4" width="${modW}" height="${barH}" fill="#111111" />`);
  }

  const formattedLabel = `${ean.slice(0, 3)}-${ean.slice(3, 6)}-${ean.slice(6, 10)}-${ean.slice(10, 12)}-${ean.slice(12)}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="100%" height="100%" role="img" aria-label="ISBN ${ean}">
    <rect width="${totalW}" height="${totalH}" fill="#ffffff" rx="2"/>
    ${rects.join("")}
    <text x="${totalW / 2}" y="58" text-anchor="middle" font-family="monospace" font-size="8.2" font-weight="700" fill="#111111" letter-spacing="0.6">ISBN ${formattedLabel}</text>
  </svg>`;
}
