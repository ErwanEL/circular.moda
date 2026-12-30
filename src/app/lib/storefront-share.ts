const storefrontShareFallback = '/woman-in-red.png';

export function storefrontShareImage(avatarUrl: string | null | undefined) {
  return avatarUrl?.trim() || storefrontShareFallback;
}
