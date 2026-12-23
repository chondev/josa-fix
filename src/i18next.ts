interface Resolved {
  res?: unknown;
  usedLng?: string;
}

/**
 * 문구가 실제로 나온 언어. `options.lng`는 요청한 언어라서,
 * 번역이 없어 다른 언어로 대체된 문구에서는 실제 언어와 다를 수 있다.
 */
function usedLanguage(key: string | string[], options: any, translator: any): string | undefined {
  const resolved: Resolved | undefined = options?.i18nResolved ?? translator?.resolve?.(key, options);
  // 번역이 없거나 비어 있어 기본값이나 키가 나온 경우에는 요청한 언어를 따른다.
  if (resolved?.res != null && resolved.res !== '' && resolved.usedLng) return resolved.usedLng;
  return options?.lng ?? translator?.language;
}

/** i18next가 돌려줄 문구가 한국어인지 본다. */
export function isKorean(key: string | string[], options: any, translator: any): boolean {
  return /^ko(?:[-_]|$)/i.test(usedLanguage(key, options, translator) ?? '');
}
