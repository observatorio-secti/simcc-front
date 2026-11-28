import { createFileRoute } from '@tanstack/react-router';
import { VideosPage } from '@/features/videos/videos-page';

export const Route = createFileRoute('/_public/videos')({
  staticData: { crumb: 'Vídeos' },
  head: () => ({
    meta: [{ title: 'Vídeos | Simcc' }],
  }),
  component: VideosPage,
});
