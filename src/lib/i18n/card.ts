import { fill, type Lang, type Params } from './core'

/** The only lines the standalone status card needs. Kept apart so the card stays tiny. */
export const cardEn = {
  'card.safeHome': '{name} is safe at home',
  'card.safeAway': '{name} is safe, away from home',
  'card.evac': '{name} is at an evacuation center',
  'card.help': '{name} needs help',
  'card.where': 'Where',
  'card.pin': 'GPS pin',
  'card.openMap': 'Open map',
  'card.sent': 'Sent',
  'card.battery': 'Battery',
  'card.note': 'Note',
  'card.old': 'Check the date: this is over 24 hours old.',
  'card.clock': 'Check the date: a phone clock may be wrong.',
  'card.noRescue': 'KaBahay does not alert rescuers.',
  'card.broken': 'This link is broken',
  'card.brokenHelp': 'Part of it may have been cut off. Ask the sender to copy and send it again.',
  'call.911': 'Call 911',
  'age.ahead': 'time unclear',
  'age.now': 'just now',
  'age.min': '{n} min ago',
  'age.hour': '{n} h ago',
  'age.day': '{n} d ago',
}
export type CardKey = keyof typeof cardEn

export const cardTaglish: Record<CardKey, string> = {
  'card.safeHome': 'Safe si {name} sa bahay',
  'card.safeAway': 'Safe si {name}, wala sa bahay',
  'card.evac': 'Nasa evacuation center si {name}',
  'card.help': 'Kailangan ng tulong ni {name}',
  'card.where': 'Saan',
  'card.pin': 'GPS pin',
  'card.openMap': 'Buksan ang mapa',
  'card.sent': 'Pinadala',
  'card.battery': 'Battery',
  'card.note': 'Note',
  'card.old': 'I-check ang petsa: lampas 24 oras na ito.',
  'card.clock': 'I-check ang petsa: baka mali ang orasan ng phone.',
  'card.noRescue': 'Hindi nagpapadala ng rescuers ang KaBahay.',
  'card.broken': 'Sira ang link na ito',
  'card.brokenHelp': 'Baka naputol ang link. Ipa-copy at ipa-send ulit ito sa nagpadala.',
  'call.911': 'Tawagan ang 911',
  'age.ahead': 'hindi tiyak ang oras',
  'age.now': 'ngayon lang',
  'age.min': '{n} min ang nakalipas',
  'age.hour': '{n} oras ang nakalipas',
  'age.day': '{n} araw ang nakalipas',
}

export const cardBisaya: Record<CardKey, string> = {
  'card.safeHome': 'Luwas si {name}, naa sa balay',
  'card.safeAway': 'Luwas si {name}, wala sa balay',
  'card.evac': 'Naa si {name} sa evacuation center',
  'card.help': 'Nagkinahanglan og tabang si {name}',
  'card.where': 'Asa',
  'card.pin': 'GPS pin',
  'card.openMap': 'Ablihi ang mapa',
  'card.sent': 'Gipadala',
  'card.battery': 'Baterya',
  'card.note': 'Note',
  'card.old': 'Tan-awa ang petsa: kapin na sa 24 ka oras kini.',
  'card.clock': 'Tan-awa ang petsa: basin sayop ang orasan sa phone.',
  'card.noRescue': 'Dili makapahibalo sa mga rescuer ang KaBahay.',
  'card.broken': 'Guba kining link',
  'card.brokenHelp': 'Basin naputol kini. Hangyoa ang nagpadala nga kopyahon ug ipadala kini pag-usab.',
  'call.911': 'Tawag sa 911',
  'age.ahead': 'dili klaro ang oras',
  'age.now': 'karon lang',
  'age.min': '{n} min na',
  'age.hour': '{n} ka oras na',
  'age.day': '{n} ka adlaw na',
}

export function tc(lang: Lang, key: CardKey, params?: Params): string {
  const text =
    lang === 'bisaya' ? cardBisaya[key] : lang === 'taglish' ? cardTaglish[key] : cardEn[key]
  return fill(text, params)
}
