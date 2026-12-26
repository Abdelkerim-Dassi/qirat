// Strings for groups (the class's line and the trainer's page), the reminder and
// the credit for the prices. Kept apart from lib/i18n.ts, like the Time machine's.
// The Arabic is light Arabic (simple Modern Standard Arabic). CHECK-AR: every
// Arabic line here is new on 26 Dec 2026 and needs a native read.

import { useI18n } from './i18n'
import type { Lang } from './i18n'

export const G = {
  // the class
  inGroup: {
    en: 'You are playing with the group “{g}”. Its leader sees only how many people started, finished or came back. Never your name or your result.',
    fr: 'Vous jouez avec le groupe « {g} ». La personne qui l’anime voit seulement combien de personnes ont commencé, fini ou sont revenues. Jamais votre nom ni votre résultat.',
    ar: 'أنت تلعب مع مجموعة «{g}». من يقود المجموعة يرى فقط كم شخصًا بدأ أو أنهى أو عاد. لا يرى اسمك ولا نتيجتك أبدًا.',
  },
  badLink: {
    en: 'This group address is not right, so you are not counted with your group. Check its last word and open it again.',
    fr: 'Cette adresse de groupe n’est pas la bonne : vous n’êtes pas compté avec votre groupe. Vérifiez le dernier mot, puis rouvrez-la.',
    ar: 'عنوان المجموعة غير صحيح، لذلك لا تُحتسب مع مجموعتك. تحقّق من الكلمة الأخيرة ثم افتحه من جديد.',
  },

  // the trainer's page
  title: { en: 'Your [[group]]', fr: 'Votre [[groupe]]', ar: '[[مجموعتك]]' },
  people: { en: 'People who', fr: 'Personnes qui', ar: 'عدد الأشخاص' },
  'step.open': { en: 'opened the link', fr: 'ont ouvert le lien', ar: 'فتحوا الرابط' },
  'step.start': { en: 'started a trip', fr: 'ont commencé un voyage', ar: 'بدأوا رحلة' },
  'step.done': { en: 'finished a trip', fr: 'ont fini un voyage', ar: 'أنهوا رحلة' },
  'step.trade': { en: 'tried the practice wallet', fr: 'ont essayé le portefeuille fictif', ar: 'جرّبوا محفظة التدريب' },
  'step.day2': { en: 'came back another day', fr: 'sont revenues un autre jour', ar: 'عادوا في يوم آخر' },
  'step.week2': { en: 'came back after a week', fr: 'sont revenues après une semaine', ar: 'عادوا بعد أسبوع' },
  refresh: { en: 'Refresh', fr: 'Actualiser', ar: 'تحديث' },
  loading: { en: 'One moment', fr: 'Un instant', ar: 'لحظة' },
  linkTitle: { en: 'The link for your group', fr: 'Le lien pour votre groupe', ar: 'رابط مجموعتك' },
  copy: { en: 'Copy the link', fr: 'Copier le lien', ar: 'انسخ الرابط' },
  copied: { en: 'Copied', fr: 'Copié', ar: 'تم النسخ' },
  how: {
    en: 'Each phone is counted once, with no name. You cannot see who, or anyone’s result. This phone is not counted. Coming back means playing, trading or passing a lesson again.',
    fr: 'Chaque téléphone est compté une fois, sans nom. Vous ne voyez ni qui, ni le résultat de quelqu’un. Ce téléphone-ci n’est pas compté. Revenir veut dire rejouer, refaire une opération ou réussir une leçon.',
    ar: 'كل هاتف يُحتسب مرة واحدة، بلا اسم. لا ترى من هو ولا نتيجة أي شخص. هذا الهاتف لا يُحتسب. العودة تعني اللعب من جديد أو القيام بعملية أو النجاح في درس.',
  },
  noLink: {
    en: 'This page opens with the private link you received.',
    fr: 'Cette page s’ouvre avec le lien privé que vous avez reçu.',
    ar: 'تُفتح هذه الصفحة بالرابط الخاص الذي وصلك.',
  },
  wrongLink: {
    en: 'This private link is not right. Open it again from the message you received.',
    fr: 'Ce lien privé n’est pas le bon. Ouvrez-le de nouveau depuis le message reçu.',
    ar: 'هذا الرابط الخاص غير صحيح. افتحه مرة أخرى من الرسالة التي وصلتك.',
  },
  failed: {
    en: 'The numbers could not be read. Try again in a moment.',
    fr: 'Impossible de lire les chiffres. Réessayez dans un instant.',
    ar: 'لم نتمكّن من قراءة الأرقام. حاول بعد لحظة.',
  },

  // the reminder
  remind: { en: 'Remind me in a week', fr: 'Me le rappeler dans une semaine', ar: 'ذكّرني بعد أسبوع' },
  remindSub: {
    en: 'It goes in your own calendar. No e-mail, no account.',
    fr: 'Il va dans votre propre calendrier. Pas d’e-mail, pas de compte.',
    ar: 'يُضاف إلى تقويمك أنت. بلا بريد إلكتروني وبلا حساب.',
  },

  // where the prices come from: Binance's API Market Data Terms (4 Dec 2026) ask for
  // its name, the licence and what we changed; {licence} becomes the link
  prices: {
    en: 'Prices: Binance’s public market data, under licence {licence}. Karats, charts and results are worked out by Qirat; in the Time machine every price starts from 100. Qirat is not linked to Binance.',
    fr: 'Prix : données de marché publiques de Binance, sous licence {licence}. Les carats, graphiques et résultats sont calculés par Qirat ; dans la machine à remonter le temps, tous les prix partent de 100. Qirat n’est pas lié à Binance.',
    ar: 'الأسعار: بيانات السوق العامة من Binance، برخصة {licence}. القيراط والرسوم والنتائج يحسبها قيراط؛ وفي آلة الزمن تبدأ كل الأسعار من 100. لا علاقة لقيراط بـ Binance.',
  },
} satisfies Record<string, Record<Lang, string>>

export type GroupKey = keyof typeof G

export function useGroupT() {
  const { lang } = useI18n()
  const tg = (key: GroupKey, vars?: Record<string, string>) => {
    let s: string = G[key][lang]
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v)
    return s
  }
  return { tg, lang }
}
