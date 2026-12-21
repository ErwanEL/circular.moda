import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { attachments, format, media, root } from '../library';
import {
  isLocalAdminRequest,
  getRequestHost,
} from '../../../src/app/lib/local-admin-access';

export async function GET(request: Request) {
  const file = new URL(request.url).searchParams.get('file');
  if (
    !isLocalAdminRequest(getRequestHost(request.headers)) ||
    !file ||
    !(await attachments()).includes(file)
  )
    return new Response(null, { status: 404 });
  const bytes = await readFile(path.join(root, file));
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': media[format(file)],
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'X-Frame-Options': 'SAMEORIGIN',
    },
  });
}
