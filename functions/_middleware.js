// Cloudflare Pages (repo conectado por Git): misma lógica que worker/index.js.
import { withPlatformImage } from '../worker/og.js';

export const onRequest = async ({ request, next }) => withPlatformImage(request, await next());
