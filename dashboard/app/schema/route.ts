import { refreshSchema } from './store';

export async function POST(request: Request) {
  const host = request.headers.get('host');
  if (
    !host ||
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
    request.headers.get('origin') !== 'http://' + host ||
    request.headers.get('x-moda-schema') !== 'refresh'
  )
    return new Response(null, { status: 403 });
  try {
    return Response.json(await refreshSchema(), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
