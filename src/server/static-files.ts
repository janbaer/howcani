import { resolve } from 'node:path';
import { getReasonPhrase, StatusCodes } from 'http-status-codes';

const staticFiles = new Set(['/favicon.svg', '/logo.svg', '/robots.txt', '/app.webmanifest']);
const staticExtensions = ['.css'];

export async function serveStaticFile(pathname: string): Promise<Response | null> {
  const isFont = pathname.startsWith('/fonts/');
  const isStaticFile =
    staticFiles.has(pathname) ||
    staticExtensions.some((ext) => pathname.endsWith(ext)) ||
    pathname.startsWith('/icons/') ||
    isFont;
  if (!isStaticFile) return null;

  const publicDir = resolve('./public');
  const requestedPath = resolve(publicDir, pathname.slice(1));

  // Prevent directory traversal attacks
  if (!requestedPath.startsWith(publicDir)) {
    return new Response(getReasonPhrase(StatusCodes.FORBIDDEN), { status: StatusCodes.FORBIDDEN });
  }

  const file = Bun.file(requestedPath);
  if (!(await file.exists())) return null;
  return new Response(file, isFont ? { headers: { 'cache-control': 'public, max-age=2592000' } } : undefined);
}
