import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-static';

const WORKER_FILE_PATH = path.join(
  process.cwd(),
  'node_modules',
  'maplibre-gl',
  'dist',
  'maplibre-gl-worker.mjs'
);

export async function GET() {
  const script = await readFile(WORKER_FILE_PATH, 'utf8');

  return new Response(script, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
