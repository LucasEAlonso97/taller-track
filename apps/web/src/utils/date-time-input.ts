/**
 * Formato que usa <input type="datetime-local">, en la hora local.
 */
export function toDateTimeInputValue(
  isoDate: string | null,
): string {
  if (!isoDate) {
    return '';
  }

  const date = new Date(isoDate);
  const pad = (value: number) =>
    String(value).padStart(2, '0');

  const day = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-');

  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
