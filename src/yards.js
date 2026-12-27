import { t } from './i18n.js';
// Floor materials beyond barrio are estimates, not measured coefficients.
function yard(name, friction, bounce, roll) {
  return { name, floor: { friction, bounce, roll }, wall: { friction: 0.4, bounce: 0.45 } };
}

export const YARDS = {
  barrio: yard(t('Barrio'), 0.4, 0.45, 0.02),
  escuela: yard(t('Escuela'), 0.12, 0.56, 0.012),
  pulperia: yard(t('Pulpería'), 0.51, 0.19, 0.033),
  estacion: yard(t('Estación del tren'), 0.9, 0.1, 0.06),
  playa: yard(t('Playa'), 0.3, 0.3, 0.045),
  iglesia: yard(t('Iglesia'), 0.18, 0.38, 0.016),
};
