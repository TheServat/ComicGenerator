export const ANSI = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  magenta: "\x1b[35m",
  blue: "\x1b[34m",
  gray: "\x1b[90m",
  clear: "\x1b[2J\x1b[H",
};

export function color(text: string, ...codes: string[]): string {
  return `${codes.join("")}${text}${ANSI.reset}`;
}

export function badge(ok: boolean, yesText = "READY", noText = "MISSING"): string {
  return ok
    ? color(`[${yesText}]`, ANSI.bold, ANSI.green)
    : color(`[${noText}]`, ANSI.bold, ANSI.yellow);
}

export function drawBox(title: string, lines: string[]): string {
  const width = 68;
  const top = `╭─ ${title} ${"─".repeat(Math.max(2, width - title.length - 4))}╮`;
  const bottom = `╰${"─".repeat(width)}╯`;
  const body = lines.map((line) => `│ ${line}`).join("\n");
  return `${color(top, ANSI.cyan)}\n${body}\n${color(bottom, ANSI.cyan)}`;
}
