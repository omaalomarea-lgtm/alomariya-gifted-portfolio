export const CLOUD_CONFIG = {
  gasWebAppUrl:
    import.meta.env.VITE_GAS_WEB_APP_URL ||
    'https://script.google.com/macros/s/AKfycbwKB_-mK_f9lGZUWY6VuSVG-d8jZT6zlrOg9_ZMvOJAVtwn_eII9a3RnmtSa4TcOvtS0Q/exec',
  driveFolderId: '1nd3svAaQUXOCSK5WJivXMpqF78gplGk0',
  spreadsheetId: '1vIGnWpwE6wsuZimT1usRzGnNoeljvScIrqfO4rgeS5A',
};

export function resolveAssetUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('/assets/')) {
    return `${import.meta.env.BASE_URL}${url.slice(1)}`;
  }
  return url;
}
