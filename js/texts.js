// TEXTOS de la partida: qué hacer en cada momento. Todo lo que se le dice al jugador mientras pesca sale de aquí.
import { CATCH, HITS, bonus } from './rules.js';
// lo que hace cada cosa que se manda a otro, para el panel de elegir
export const WHAT = {
  hielo: 'No podrá pescar hasta que rompa el hielo.', cangrejo: 'Le corta la caña y tendrá que arreglarla.', barco: 'Una flota le tapa el mar hasta que hunda unos cuantos.',
  temporal: 'Le pican menos y tiran más, hasta que saque algo.', gaviota: `Le roba hasta ${CATCH.gaviota.steal} puntos, si no la espanta.`, anzuelo: `Duelo a toques: quien gane le quita ${CATCH.anzuelo.prize} puntos al otro.`, globo: `Si le explota, pierde ${CATCH.globo.prize} puntos.`,
  botella: `Un reto para todos: el primero que lo cumpla gana ${CATCH.botella.prize} puntos.`, cofre: `Todos a tocar: quien dé el último toque gana ${CATCH.cofre.prize} puntos.`,
};
export const choose = k => ({ t: `${CATCH[k].name}: ¿a quién se lo mandas?`, s: `${WHAT[k]} Toca un nombre para seguir pescando.` });
// lo que dice la mano que enseña el gesto, según lo que toca hacer (queHacer, en app.js)
export const MANO = { duelo: '¡Toca rápido!', cofre: '¡Toca rápido!', hielo: '¡Rompe el hielo!', cana: '¡Arregla la caña!', gaviota: '¡Espántala!', barco: '¡Húndelo!', lanza: 'Lanza aquí', pica: '¡Toca y no sueltes!', recoge: 'Mantén pulsado', suelta: '¡Suelta!' };
export const PASS = { t: '¡Pásalo antes de que explote!', s: `Toca un nombre. Si te explota, pierdes ${CATCH.globo.prize} puntos.` };
// sabotajes que no te paran: se avisan aparte, y debajo sigue diciendo cómo pescar
export const NOTE = { barco: 'Toca los barcos para hundirlos', temporal: 'Temporal: saca algo para que amaine', gaviota: '¡Viene a robarte!', hielo: 'Mar helado', cangrejo: 'Cangrejo en la caña' };
// aviso fijo bajo el reloj según el momento de la ronda
export const STAGE = { calma: 'Calma: solo peces', fiebre: 'PUNTOS DOBLES' };
export const note = (k, hits) => NOTE[k] + (HITS[k] ? ` (${Math.min(hits, HITS[k])}/${HITS[k]})` : '');
// racha de peces seguidos: qué te da ya o qué falta para que dé algo
export const streak = n => n < 2 ? '' : bonus(n + 1) ? `Racha ${n}: +${bonus(n + 1)}` : `Racha ${n}`;
// frase grande, explicación pequeña y estilo. s: { phase, chest, sab, cut, duel, globo, held, st, pull, hold, coming, fish, shown }
export function guide(s) {
  if (s.phase !== 'play') return ['Prepárate', s.sea ? `${s.sea}. Gana quien sume más puntos` : 'Gana quien sume más puntos'];
  if (s.chest) return s.chest === 'end' ? ['', ''] : ['¡Toca el cofre!', `Quien dé el último toque gana ${CATCH.cofre.prize} puntos`, 'bite'];
  if (s.duel) return ['¡Toca sin parar!', 'Toca en cualquier sitio, lo más rápido que puedas', 'bite'];
  if (s.sab === 'hielo') return ['¡Rompe el hielo a toques!', 'Toca el mar hasta que se rompa todo'];
  if (s.sab === 'cangrejo') return s.cut ? ['¡Toca para arreglar la caña!', 'Cuanto más rápido toques, antes vuelves a pescar'] : ['¡Va a cortarte la caña!', 'Prepárate para arreglarla a toques'];
  if (s.sab === 'gaviota' && !s.cut && !['bite', 'fight'].includes(s.st)) return ['¡Espanta a la gaviota!', `Tócala ${HITS.gaviota} veces antes de que te robe`];
  if (s.sab === 'barco' && !s.cut && !s.held && !s.globo && !s.coming && ['idle', 'wait'].includes(s.st)) return ['¡Hunde los barcos!', `Toca ${HITS.barco} para que la flota se vaya`];
  if (s.held || s.globo && !['bite', 'fight'].includes(s.st)) return ['', ''];   // lo dice el panel
  switch (s.st) {
    case 'fly': return ['Lanzando…', 'Espera a que el corcho caiga al agua'];
    case 'wait': return s.coming ? ['¡Viene uno! No toques aún', 'Toca justo cuando el corcho se hunda'] : ['Espera a que piquen', 'O toca otro sitio para lanzar allí'];
    case 'bite': return ['¡Pica! ¡Toca!', 'Toca y no sueltes', 'bite'];
    case 'fight': return s.pull ? s.hold ? ['¡Suelta!', 'Está tirando: si no sueltas, se rompe el sedal', 'pull'] : ['Espera sin tocar', 'Vuelve a pulsar cuando deje de tirar'] : s.hold ? ['¡Sigue así, no sueltes!', 'Suelta solo si el pez tira'] : ['¡Mantén pulsado!', 'Así recoges el sedal', 'bite'];
    case 'up': return s.shown === 'botella' ? ['¡Una botella!', 'Mira el reto, arriba a la izquierda'] : s.shown === 'cofre' ? ['¡Un cofre!', 'Prepárate para tocar muy rápido'] : CATCH[s.shown]?.sab ? ['¡Enviado!', 'Ahora vuelve a lanzar'] : ['¡Pescado!', 'Ahora vuelve a lanzar'];
    default: return s.fish ? ['Toca el agua para lanzar', 'Apunta cerca de una silueta'] : ['Agua en calma…', 'Enseguida viene alguno. Puedes lanzar ya'];
  }
}

// AYUDA «i»: capturas reales del juego en img/ayuda; x, y: dónde se toca, en %
export const HELP = [
  ['lanza', 'Toca para lanzar', 80, 57], ['pica', '¿Se hunde? ¡Toca!', 60, 52], ['recoge', 'Mantén para recoger', 28, 58], ['suelta', '¿Tira? ¡Suelta!'],
  ['puntos', 'Cada pez, puntos'], ['fastidia', 'Fastidia a otro', 28, 77], ['cofre', 'Cofre: ¡todos a tocar!', 50, 66],
].map(([k, t, x, y]) => ({ img: `img/ayuda/${k}.webp`, t, x, y }));
