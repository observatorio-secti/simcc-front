export interface VideoItem {
  id: string;
  title: string;
  description: string;
  /** ID do vídeo no YouTube (o `v=` de `youtube.com/watch?v=…`). */
  youtubeId: string;
}

/** URL de embed do YouTube para um vídeo. */
export function youtubeEmbedUrl(youtubeId: string): string {
  return `https://www.youtube.com/embed/${youtubeId}`;
}

/** Tutoriais da plataforma, hospedados no YouTube. */
export const VIDEOS: readonly VideoItem[] = [
  {
    id: 'power-bi',
    title: 'Aprenda a criar seus próprios painéis com Power BI',
    description:
      'Neste vídeo, você vai aprender a criar painéis personalizados no Power BI utilizando dados do Simcc. Apresentamos 7 exemplos práticos para te ajudar a construir relatórios sob medida.',
    youtubeId: '8HI3rnNhTNo',
  },
];
