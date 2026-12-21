import assert from 'node:assert/strict';
import test from 'node:test';

const {
  MAX_PRODUCT_IMAGE_COUNT,
  getUploadApiErrorMessage,
  getUploadExceptionMessage,
  prepareProductImagesForUpload,
  readUploadApiResponse,
} = await import('./client-upload.ts');

test('reads JSON upload API errors', async () => {
  const response = new Response(JSON.stringify({ error: 'Error esperado' }), {
    status: 400,
    headers: { 'content-type': 'application/json' },
  });

  const data = await readUploadApiResponse(response);

  assert.equal(getUploadApiErrorMessage(data, 'Fallback'), 'Error esperado');
});

test('turns plain text payload errors into a user friendly message', async () => {
  const response = new Response('Request Entity Too Large', { status: 413 });

  await assert.rejects(
    () => readUploadApiResponse(response),
    /Las fotos son demasiado pesadas/
  );
});

test('falls back when an upload API error has no JSON body', async () => {
  const response = new Response('', { status: 500 });

  const data = await readUploadApiResponse(response);

  assert.equal(getUploadApiErrorMessage(data, 'Fallback'), 'Fallback');
});

test('rejects too many product images before upload', async () => {
  const files = Array.from(
    { length: MAX_PRODUCT_IMAGE_COUNT + 1 },
    (_, index) => new File(['x'], `image-${index}.jpg`, { type: 'image/jpeg' })
  );

  await assert.rejects(
    () => prepareProductImagesForUpload(files),
    /Podés subir hasta 5 fotos/
  );
});

test('turns generic network errors into actionable upload guidance', () => {
  assert.equal(
    getUploadExceptionMessage(new Error('Failed to fetch')),
    'No pudimos publicar la prenda. Probá con 3 fotos primero, o escribinos por WhatsApp y te ayudamos.'
  );
});

test('browser encoder prefers WebP, keeps small originals and handles PNG fallback', async (t) => {
  let calls = 0,
    closed = 0,
    webp = true;
  const previous = {
    document: globalThis.document,
    createImageBitmap: globalThis.createImageBitmap,
  };
  t.after(() => {
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  });
  globalThis.createImageBitmap = async (file) => ({
    width: file.size < 500000 ? 800 : 2400,
    height: 900,
    close() {
      closed++;
    },
  });
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ drawImage() {} }),
      toBlob(cb, type) {
        calls++;
        const format = !webp && type === 'image/webp' ? 'image/png' : type;
        cb(
          new Blob([new Uint8Array(calls === 1 ? 540000 : 430000)], {
            type: format,
          })
        );
      },
    }),
  };
  const big = new File([new Uint8Array(800000)], 'foto.jpg', {
    type: 'image/jpeg',
  });
  const small = new File(['sample'], 'small.jpg', { type: 'image/jpeg' });
  const [out, saved] = await prepareProductImagesForUpload([big, small]);
  assert.equal(calls, 2);
  assert.equal(out.name, 'foto.webp');
  assert.equal(out.type, 'image/webp');
  assert.equal(out.size, 430000);
  assert.equal(saved, small);
  webp = false;
  const [fallback, png] = await prepareProductImagesForUpload([
    big,
    new File([new Uint8Array(810000)], 'alpha.png', { type: 'image/png' }),
  ]);
  assert.equal(fallback.type, 'image/jpeg');
  assert.equal(png.type, 'image/png');
  assert.equal(closed, 4);
});
