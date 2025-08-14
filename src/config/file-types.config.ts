const ALLOWED_FILE_TYPES: Record<string, string> = {
  'application/pdf': '.pdf',
  // 'text/plain': '.txt',
} as const;

const ALLOWED_EXTENSIONS: readonly string[] = Object.values(ALLOWED_FILE_TYPES);

const MAX_FILE_SIZE: number = 10 * 1024 * 1024; // 10 mb

const isAllowedFileType = (mimeType: string): boolean => {
  return Object.keys(ALLOWED_FILE_TYPES).includes(mimeType);
};

const getExtensionFromMimeType = (mimeType: string): string | null => {
  return ALLOWED_FILE_TYPES[mimeType] || null;
};

export {
  ALLOWED_FILE_TYPES,
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE,
  isAllowedFileType,
  getExtensionFromMimeType,
};
