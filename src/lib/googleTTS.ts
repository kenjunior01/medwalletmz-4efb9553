/**
 * Device speech playback helper
 *
 * Uses the device's available voice so speech playback needs no external API key.
 */

import { getSpeechLocale } from '@/lib/speechLocale';

import { logger } from '@/lib/logger';
/**
 * Speaks the given text aloud in the specified locale.
 *
 * @param text  — The text to synthesize
 * @param locale — App locale code (e.g. 'pt', 'en', 'fr', 'sw', 'hi', 'pt-BR', etc.)
 */
export async function speakText(text: string, locale: string = 'pt') {
  const { tts } = getSpeechLocale(locale);
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    logger.warn('A leitura em voz alta não está disponível neste dispositivo.');
    return;
  }
  window.speechSynthesis.cancel();
  const message = new SpeechSynthesisUtterance(text);
  message.lang = tts;
  const localVoice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase() === tts.toLowerCase());
  if (localVoice) message.voice = localVoice;
  window.speechSynthesis.speak(message);
}
