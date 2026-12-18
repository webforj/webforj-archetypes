import { resolve } from 'node:path';

export const OUT = resolve(import.meta.dirname, '../.generated-parity');
export const PROJECTS = resolve(OUT, 'projects');
export const CAPTURES = resolve(OUT, 'captures');
export const RESULTS = resolve(OUT, 'results');
export const REPORT = resolve(OUT, 'report');
