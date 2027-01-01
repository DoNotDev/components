/**
 * @fileoverview RTL Language Detection Utilities
 * @description RTL language detection utility. Primarily used for setting the dir attribute on document.documentElement.
 *
 * IMPORTANT: For component RTL support, use native CSS with [dir='rtl'] selectors instead of JavaScript detection.
 * - Radix UI components automatically handle RTL when using 'start'/'end' alignment props
 * - Use CSS logical properties and [dir='rtl'] selectors for styling
 * - Only use isRTLLanguage() when you need to set the dir attribute (e.g., in languageSelector)
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

const RTL_LANGUAGES = [
  'ar',
  'he',
  'fa',
  'ur',
  'ps',
  'sd',
  'yi',
  'ku',
  'dv',
] as const;

/**
 * Detects if a language is RTL
 * @param language - Optional language code. If not provided, detects from current DOM
 * @returns boolean indicating if the language is RTL
 *
 * NOTE: This function should primarily be used for setting the dir attribute on document.documentElement.
 * For component logic, prefer checking document.documentElement.dir directly or using CSS [dir='rtl'] selectors.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export const isRTLLanguage = (language?: string): boolean => {
  if (language) {
    return RTL_LANGUAGES.includes(language as (typeof RTL_LANGUAGES)[number]);
  }

  if (typeof window === 'undefined') return false;

  const dir = document.documentElement.dir;
  if (dir === 'rtl') return true;
  if (dir === 'ltr') return false;

  const currentLang =
    document.documentElement.lang || navigator.language.split('-')[0];
  return RTL_LANGUAGES.includes(currentLang as (typeof RTL_LANGUAGES)[number]);
};
