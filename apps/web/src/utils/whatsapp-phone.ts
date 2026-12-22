const AREA_CODE_LENGTHS = [2, 3, 4];

/**
 * Deja un número argentino en sus 10 dígitos (código de área + número),
 * sin 0, 9 ni 15. Devuelve null si no se puede reconocer.
 */
function toArgentineNationalNumber(
  digits: string,
): string | null {
  let national = digits.replace(/^0/, '');

  if (/^9\d{10}$/.test(national)) {
    national = national.slice(1);
  }

  if (national.length === 12) {
    const areaLength = AREA_CODE_LENGTHS.find(
      (length) =>
        (length === 2) === national.startsWith('11') &&
        national.startsWith('15', length),
    );

    if (areaLength) {
      national =
        national.slice(0, areaLength) +
        national.slice(areaLength + 2);
    }
  }

  // Los códigos de área son 11 o empiezan con 2 o 3.
  return /^(11\d{8}|[23]\d{9})$/.test(national)
    ? national
    : null;
}

/**
 * Convierte un teléfono al formato que espera wa.me.
 * Los celulares argentinos necesitan el prefijo 549.
 * Devuelve null si falta información, por ejemplo el código de área.
 */
export function toWhatsAppPhone(
  phone: string,
): string | null {
  const trimmed = phone.trim();
  const digits = trimmed
    .replace(/\D/g, '')
    .replace(/^00/, '');
  const isInternational = /^(\+|00)/.test(trimmed);

  if (digits.startsWith('54')) {
    const national = toArgentineNationalNumber(
      digits.slice(2).replace(/^9/, ''),
    );

    return national ? `549${national}` : null;
  }

  if (isInternational) {
    return digits || null;
  }

  const national = toArgentineNationalNumber(digits);

  if (national) {
    return `549${national}`;
  }

  // Número de otro país escrito sin el "+".
  return /^[1-9]\d{10,14}$/.test(digits)
    ? digits
    : null;
}
