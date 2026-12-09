// Props de motion para que cada sección aparezca al hacer scroll.
export const reveal = {
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  // amount 0 + margen: con un porcentaje, una sección más alta que la pantalla (proyectos en el
  // teléfono) nunca llegaba a ese porcentaje visible y se quedaba transparente.
  viewport: { once: true, amount: 0, margin: '0px 0px -15% 0px' },
  transition: { duration: 0.6, ease: [0.25, 0.8, 0.25, 1] },
};
