/** Turns a stored upload path such as /uploads/x.jpg into a full address. */
export function getMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/api$/, '');
  return `${baseUrl}${url.startsWith('/') ? url : `/${url}`}`;
}
