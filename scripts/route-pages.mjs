import { copyFile } from 'node:fs/promises';
import { experiences } from '../src/routes.ts';

const dist = new URL('../dist/', import.meta.url);
const entry = new URL('index.html', dist);

await Promise.all(experiences.map(({ path }) => copyFile(entry, new URL(path.slice(1) + '.html', dist))));
