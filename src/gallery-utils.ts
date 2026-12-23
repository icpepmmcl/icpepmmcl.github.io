export const GALLERY_ROW_LAYOUTS = [
  [3, 3, 2, 4],
  [2, 4, 3, 3],
  [4, 2, 3, 3],
  [3, 2, 4, 3],
  [4, 3, 2, 3],
  [2, 3, 4, 3],
] as const;

export function getCollageSize(width: number, height: number): number {
  return Math.ceil(Math.hypot(width, height)) + 2;
}

export function shuffle<T>(items: T[], random = Math.random): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}
