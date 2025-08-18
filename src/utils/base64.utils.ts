//---------------------------------------------------------------------------------------------------------------------

/**
 * Utilidades para manejar Base64 URL-safe (variante 4648)
 * Esta variante es más segura para URLs y bases de datos
 */

//---------------------------------------------------------------------------------------------------------------------

/**
 * Convierte un buffer a base64 URL-safe
 * @param buffer - Buffer a convertir
 * @returns String en base64 URL-safe
 */
export function bufferToBase64UrlSafe(buffer: Buffer): string {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-') // Reemplazar + con -
    .replace(/\//g, '_') // Reemplazar / con _
    .replace(/=/g, ''); // Eliminar padding =
}

/**
 * Convierte base64 URL-safe de vuelta a buffer
 * @param base64UrlSafe - String en base64 URL-safe
 * @returns Buffer decodificado
 */
export function base64UrlSafeToBuffer(base64UrlSafe: string): Buffer {
  // Restaurar caracteres originales y agregar padding si es necesario
  let base64 = base64UrlSafe
    .replace(/-/g, '+') // Reemplazar - con +
    .replace(/_/g, '/'); // Reemplazar _ con /

  // Agregar padding si es necesario
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }

  return Buffer.from(base64, 'base64');
}

/**
 * Verifica si un string es base64 URL-safe válido
 * @param str - String a verificar
 * @returns true si es válido
 */
export function isValidBase64UrlSafe(str: string): boolean {
  // Solo debe contener caracteres válidos de base64 URL-safe
  const validChars = /^[A-Za-z0-9\-_]*$/;
  return validChars.test(str);
}

//---------------------------------------------------------------------------------------------------------------------
