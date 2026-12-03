import { logger } from '@/lib/logger';
import { geminiAnalyzeImage } from '@/lib/gemini';

export async function detectText(file: File): Promise<string> {
  try {
    return await geminiAnalyzeImage(
      file,
      'Transcreve fielmente todo o texto legível na imagem. Não interpretes nem completes palavras ilegíveis; marca-as como [ilegível].',
      { temperature: 0.1, maxOutputTokens: 1200 },
    );
  } catch (error) {
    logger.error("NVIDIA OCR failed:", { error: error });
    return 'Não foi possível ler o texto desta imagem agora. Tenta novamente ou introduz os dados manualmente.';
  }
}
