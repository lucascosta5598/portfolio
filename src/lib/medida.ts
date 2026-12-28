import sharp from 'sharp';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
export const medir = async (p: string): Promise<[number, number]> => { const f = join(process.cwd(), 'public', p); if (!existsSync(f)) return [1600, 1000]; const m = await sharp(f).metadata(); return [m.width ?? 1600, m.height ?? 1000]; };
