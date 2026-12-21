import { refreshBrevo, connectDedicated } from './store';

export async function POST(request: Request) {
  const host = request.headers.get('host');
  if (
    !host ||
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
    request.headers.get('origin') !== 'http://' + host ||
    request.headers.get('x-moda-brevo') !== 'refresh'
  )
    return new Response(null, { status: 403 });
  try {
    if (request.body) {
      if (
        request.headers.get('content-type') !== 'application/json' ||
        Number(request.headers.get('content-length')) > 1024
      )
        return new Response(null, { status: 400 });
      const { key } = await request.json();
      if (typeof key !== 'string') return new Response(null, { status: 400 });
      const error = await connectDedicated(key);
      if (error) return Response.json({ error }, { status: 422 });
    }
    return Response.json(await refreshBrevo(), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
