import { describe, expect, it } from 'bun:test';
import { serveStaticFile } from './static-files';

const page = await Bun.file('src/index.html').text();
const fontUrls = [...page.matchAll(/url\('(\/fonts\/[^']+)'\)/g)].map(([, url]) => url as string);

describe('serveStaticFile', () => {
  it('finds both font families in the page', () => {
    expect(fontUrls.some((url) => url.includes('ibm-plex-sans'))).toBe(true);
    expect(fontUrls.some((url) => url.includes('jetbrains-mono'))).toBe(true);
  });

  it.each(fontUrls)('serves %s as a cacheable WOFF2 file', async (url) => {
    const res = await serveStaticFile(url);

    expect(res?.status).toBe(200);
    expect(res?.headers.get('content-type')).toBe('font/woff2');
    expect(res?.headers.get('cache-control')).toContain('max-age=');
    const bytes = new Uint8Array((await res?.arrayBuffer()) ?? new ArrayBuffer(0));
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('wOF2');
  });

  it('leaves missing fonts and other paths to the router', async () => {
    expect(await serveStaticFile('/fonts/missing.woff2')).toBeNull();
    expect(await serveStaticFile('/login')).toBeNull();
  });
});
