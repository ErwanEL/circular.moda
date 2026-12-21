import { revalidatePath, revalidateTag } from 'next/cache';
import { productInvalidation } from './product-cache';

export function revalidateProductContent(
  options: Parameters<typeof productInvalidation>[0] = {}
) {
  const result = productInvalidation(options);
  for (const tag of result.tags) revalidateTag(tag, { expire: 0 });
  for (const path of result.paths) revalidatePath(path, 'page');
  return result;
}
