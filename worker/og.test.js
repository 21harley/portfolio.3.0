import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickPreview } from './og.js';

test('cada rastreador recibe su formato', () => {
  assert.equal(pickPreview('WhatsApp/2.23.20.0 A').url, '/img/og-whatsapp.jpg');
  assert.equal(pickPreview('TelegramBot (like TwitterBot)').url, '/img/og-photo.jpg');
  // Facebook, LinkedIn, X y navegadores: sin cambio (tarjeta 1200x630 de index.html).
  assert.equal(pickPreview('facebookexternalhit/1.1'), null);
  assert.equal(pickPreview('LinkedInBot/1.0 (compatible; Mozilla/5.0)'), null);
  assert.equal(pickPreview('Twitterbot/1.0'), null);
  assert.equal(pickPreview('Mozilla/5.0 (Windows NT 10.0) Chrome/140'), null);
  assert.equal(pickPreview(), null);
});
