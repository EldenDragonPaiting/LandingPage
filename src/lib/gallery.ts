export function nextGalleryIndex(current: number, direction: -1 | 1, count: number): number {
  if (count <= 1) return 0;
  return (current + direction + count) % count;
}
