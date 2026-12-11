import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { SocialLinks } from './icons.jsx';
import { reveal } from './reveal.js';

const TELEGRAM = 'M22.122 10.040c0.006-0 0.014-0 0.022-0 0.209 0 0.403 0.065 0.562 0.177l-0.003-0.002c0.116 0.101 0.194 0.243 0.213 0.403l0 0.003c0.020 0.122 0.031 0.262 0.031 0.405 0 0.065-0.002 0.129-0.007 0.193l0-0.009c-0.225 2.369-1.201 8.114-1.697 10.766-0.21 1.123-0.623 1.499-1.023 1.535-0.869 0.081-1.529-0.574-2.371-1.126-1.318-0.865-2.063-1.403-3.342-2.246-1.479-0.973-0.52-1.51 0.322-2.384 0.221-0.23 4.052-3.715 4.127-4.031 0.004-0.019 0.006-0.040 0.006-0.062 0-0.078-0.029-0.149-0.076-0.203l0 0c-0.052-0.034-0.117-0.053-0.185-0.053-0.045 0-0.088 0.009-0.128 0.024l0.002-0.001q-0.198 0.045-6.316 4.174c-0.445 0.351-1.007 0.573-1.619 0.599l-0.006 0c-0.867-0.105-1.654-0.298-2.401-0.573l0.074 0.024c-0.938-0.306-1.683-0.467-1.619-0.985q0.051-0.404 1.114-0.827 6.548-2.853 8.733-3.761c1.607-0.853 3.47-1.555 5.429-2.010l0.157-0.031zM15.93 1.025c-8.302 0.020-15.025 6.755-15.025 15.060 0 8.317 6.742 15.060 15.060 15.060s15.060-6.742 15.060-15.060c0-8.305-6.723-15.040-15.023-15.060h-0.002q-0.035-0-0.070 0z';
const WHATSAPP = 'M26.576 5.363c-2.69-2.69-6.406-4.354-10.511-4.354-8.209 0-14.865 6.655-14.865 14.865 0 2.732 0.737 5.291 2.022 7.491l-0.038-0.070-2.109 7.702 7.879-2.067c2.051 1.139 4.498 1.809 7.102 1.809h0.006c8.209-0.003 14.862-6.659 14.862-14.868 0-4.103-1.662-7.817-4.349-10.507l0 0zM16.062 28.228h-0.005c-0 0-0.001 0-0.001 0-2.319 0-4.489-0.64-6.342-1.753l0.056 0.031-0.451-0.267-4.675 1.227 1.247-4.559-0.294-0.467c-1.185-1.862-1.889-4.131-1.889-6.565 0-6.822 5.531-12.353 12.353-12.353s12.353 5.531 12.353 12.353c0 6.822-5.53 12.353-12.353 12.353h-0zM22.838 18.977c-0.371-0.186-2.197-1.083-2.537-1.208-0.341-0.124-0.589-0.185-0.837 0.187-0.246 0.371-0.958 1.207-1.175 1.455-0.216 0.249-0.434 0.279-0.805 0.094-1.15-0.466-2.138-1.087-2.997-1.852l0.010 0.009c-0.799-0.74-1.484-1.587-2.037-2.521l-0.028-0.052c-0.216-0.371-0.023-0.572 0.162-0.757 0.167-0.166 0.372-0.434 0.557-0.65 0.146-0.179 0.271-0.384 0.366-0.604l0.006-0.017c0.043-0.087 0.068-0.188 0.068-0.296 0-0.131-0.037-0.253-0.101-0.357l0.002 0.003c-0.094-0.186-0.836-2.014-1.145-2.758-0.302-0.724-0.609-0.625-0.836-0.637-0.216-0.010-0.464-0.012-0.712-0.012-0.395 0.010-0.746 0.188-0.988 0.463l-0.001 0.002c-0.802 0.761-1.3 1.834-1.3 3.023 0 0.026 0 0.053 0.001 0.079l-0-0.004c0.131 1.467 0.681 2.784 1.527 3.857l-0.012-0.015c1.604 2.379 3.742 4.282 6.251 5.564l0.094 0.043c0.548 0.248 1.25 0.513 1.968 0.74l0.149 0.041c0.442 0.14 0.951 0.221 1.479 0.221 0.303 0 0.601-0.027 0.889-0.078l-0.031 0.004c1.069-0.223 1.956-0.868 2.497-1.749l0.009-0.017c0.165-0.366 0.261-0.793 0.261-1.242 0-0.185-0.016-0.366-0.047-0.542l0.003 0.019c-0.092-0.155-0.34-0.247-0.712-0.434z';

// Tarjetas de chat. Las fotos de perfil de Telegram y WhatsApp no son públicas, así que se usa
// la del portafolio (160 px: el avatar mide 52 px, cubre pantallas 3x); para otra, pon la ruta en photo.
const CHANNELS = [
  { id: 'telegram', name: 'Telegram', handle: '@JH027', href: 'https://telegram.me/JH027', d: TELEGRAM, photo: '/img/harley-160.webp' },
  { id: 'whatsapp', name: 'WhatsApp', handle: '+57 312 663 1149', href: 'https://wa.me/573126631149', d: WHATSAPP, photo: '/img/harley-160.webp' },
];

function ChatCard({ c }) {
  const { t } = useTranslation();
  return (
    <a className={`chat-card chat-card--${c.id}`} href={c.href} target="_blank" rel="noopener noreferrer"
      aria-label={`${t('contact.openChat')} ${c.name}: ${c.handle}`}>
      <div className="chat-card__head">
        <span className="chat-card__avatar">
          <img src={c.photo} alt="" width="52" height="52" loading="lazy" decoding="async" />
          <span className="chat-card__badge" aria-hidden="true">
            <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d={c.d} /></svg>
          </span>
        </span>
        <span className="chat-card__who">
          <strong>John Harley</strong>
          <span>{c.handle}</span>
        </span>
        <span className="chat-card__status">{c.name}</span>
      </div>
      <p className="chat-card__bubble">{t('contact.chatHello')}</p>
      <span className="chat-card__cta">{t('contact.openChat')} <span aria-hidden="true">→</span></span>
    </a>
  );
}

export default function Contact({ children }) {
  const { t } = useTranslation();
  return (
    <footer>
      <motion.section id="Contact" className="container container-contact" {...reveal}>
        <h2>{t('nav.contact')}</h2>
        <div className="container-contact__form">
          <div className="container-contacto__tel">
            {CHANNELS.map((c) => <ChatCard key={c.id} c={c} />)}
          </div>

          {/* Formulario de siempre (formsubmit), con aspecto de terminal esperando datos. */}
          <form className="contact-terminal terminal-palette" action="https://formsubmit.co/3159f12b25043b3e67c8fa6820cb2db4" method="POST">
            <div className="mandala-terminal__bar">
              <span className="mandala-terminal__dots" aria-hidden="true"><i /><i /><i /></span>
              <span className="mandala-terminal__title">~/contact — message.sh</span>
            </div>
            <div className="contact-terminal__screen">
              <p className="contact-terminal__cmd" aria-hidden="true">$ ./message --new</p>
              <p className="contact-terminal__comment"># {t('contact.intro')}</p>

              <label className="contact-terminal__field" htmlFor="nombre">
                <span className="contact-terminal__prompt">{t('contact.name')}&gt;</span>
                <input id="nombre" name="nombre" type="text" required autoComplete="name" spellCheck={false} placeholder=" " />
              </label>
              <label className="contact-terminal__field" htmlFor="email">
                <span className="contact-terminal__prompt">{t('contact.email')}&gt;</span>
                <input id="email" name="email" type="email" required autoComplete="email" spellCheck={false} placeholder=" " />
              </label>
              <label className="contact-terminal__field contact-terminal__field--area" htmlFor="opinion">
                <span className="contact-terminal__prompt">{t('contact.opinion')}&gt;</span>
                <textarea id="opinion" name="opinion" rows={4} placeholder=" " />
              </label>

              <button className="contact-terminal__send" type="submit">
                <span aria-hidden="true">$ </span>{t('contact.send')} <span aria-hidden="true">⏎</span>
              </button>
              <input type="hidden" name="_captcha" value="false" />
              {/* Vuelve al dominio donde esté desplegado (Cloudflare) en vez del .ga antiguo */}
              <input type="hidden" name="_next" value={window.location.origin} />
            </div>
          </form>
        </div>
      </motion.section>
      {children}
      <div className="footer-section">
        <div className="container-social-media-footer"><SocialLinks /></div>
        <span>john.llanes.1996@gmail.com</span>
        <span>&copy;-{new Date().getFullYear()}-john.llanes</span>
      </div>
    </footer>
  );
}
