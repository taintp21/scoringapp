export function capitalizeSentence(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/^(\p{L})/u, (ch) => ch.toLocaleUpperCase('vi-VN'))
    .replace(
      /([.!?]\s+)(\p{L})/gu,
      (_, sep: string, ch: string) => `${sep}${ch.toLocaleUpperCase('vi-VN')}`,
    );
}

export function capitalizePersonName(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  return trimmed
    .split(' ')
    .map((word) => word.replace(/^(\p{L})/u, (ch) => ch.toLocaleUpperCase('vi-VN')))
    .join(' ');
}
