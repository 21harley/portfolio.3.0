// Cloudflare Workers (`npm run deploy`): solo corre para "/" (run_worker_first en wrangler.jsonc);
// el resto de archivos se sirven directo como assets, sin pasar por aquí.
import { withPlatformImage } from './og.js';

export default {
  async fetch(request, env) {
    return withPlatformImage(request, await env.ASSETS.fetch(request));
  },
};
