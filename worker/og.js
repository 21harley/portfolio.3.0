// Imagen de vista previa según quién pide la página. Las redes leen og:image del HTML con su
// propio rastreador, así que se cambia solo para el que la quiere en otro formato:
// - WhatsApp: miniatura cuadrada y ligera (la recorta en cuadrado y prefiere < 300 KB).
// - Telegram: foto vertical grande.
// El resto (Facebook, LinkedIn, X, Google...) se queda con la tarjeta 1200x630 de index.html.
const PREVIEWS = [
  { ua: /WhatsApp/i, url: '/img/og-whatsapp.jpg', width: 400, height: 400 },
  { ua: /TelegramBot/i, url: '/img/og-photo.jpg', width: 960, height: 1200 },
];

export const pickPreview = (userAgent = '') => PREVIEWS.find((p) => p.ua.test(userAgent)) || null;

// Devuelve la respuesta tal cual, o el HTML con las meta og:image cambiadas (HTMLRewriter de Cloudflare).
export function withPlatformImage(request, response) {
  const preview = pickPreview(request.headers.get('user-agent') || '');
  if (!preview || !response.headers.get('content-type')?.includes('text/html')) return response;
  const url = new URL(preview.url, request.url).href;
  const set = (value) => ({ element: (el) => el.setAttribute('content', String(value)) });
  return new HTMLRewriter()
    .on('meta[property="og:image"]', set(url))
    .on('meta[property="og:image:secure_url"]', set(url))
    .on('meta[property="og:image:width"]', set(preview.width))
    .on('meta[property="og:image:height"]', set(preview.height))
    .transform(response);
}
