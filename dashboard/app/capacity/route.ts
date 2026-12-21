import { checked } from './model';
import { save } from './files';
export async function POST(req: Request) {
  const host = req.headers.get('host');
  if (
    !host ||
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
    req.headers.get('origin') !== 'http://' + host ||
    req.headers.get('x-moda-capacity') !== 'save'
  )
    return new Response(null, { status: 403 });
  let row;
  try {
    const body = await req.text();
    if (body.length > 2048) throw Error();
    row = checked(JSON.parse(body));
  } catch {
    return new Response(null, { status: 400 });
  }
  await save(row);
  return Response.json(row, { headers: { 'Cache-Control': 'no-store' } });
}
