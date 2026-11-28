import { useCanGoBack, useRouter } from '@tanstack/react-router';
import { ChevronLeft, Info } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { VIDEOS, youtubeEmbedUrl } from './videos-data';

/** Tela de vídeos tutoriais (Template F — Documento). */
export function VideosPage() {
  const router = useRouter();
  const canGoBack = useCanGoBack();

  const handleBack = () => {
    if (canGoBack) {
      router.history.back();
      return;
    }
    void router.navigate({ to: '/' });
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <header className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon-xs"
          onClick={handleBack}
          aria-label="Voltar"
        >
          <ChevronLeft aria-hidden />
        </Button>
        <h1 className="text-xl font-semibold tracking-tight">
          Vídeos tutoriais
        </h1>
      </header>

      <Card>
        <CardContent className="flex items-start gap-3 p-4 md:p-5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-soft text-eng-blue dark:bg-eng-blue/20">
            <Info className="size-4" aria-hidden />
          </div>
          <p className="text-sm text-muted-foreground">
            Vídeos explicativos sobre os principais recursos, índices e
            funcionalidades da plataforma Simcc. Assista para aprender a usar os
            indicadores, entender os conceitos e tirar dúvidas sobre a
            plataforma.
          </p>
        </CardContent>
      </Card>

      <ul className="flex flex-col gap-4">
        {VIDEOS.map((video) => (
          <li key={video.id}>
            <Card className="gap-0 overflow-hidden py-0 md:flex-row">
              <div className="w-full shrink-0 md:w-1/2">
                <iframe
                  src={youtubeEmbedUrl(video.youtubeId)}
                  title={video.title}
                  className="aspect-video w-full bg-black"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="flex flex-col justify-center gap-2 p-5 md:p-6">
                <h2 className="text-lg font-semibold tracking-tight">
                  {video.title}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {video.description}
                </p>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
