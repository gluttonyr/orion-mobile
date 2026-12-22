import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { MapFrameHandle, MapFrameProps } from './MapFrame';

export type { MapFrameHandle, MapFrameProps } from './MapFrame';

/** Version web de l'application : la même page de carte, dans un cadre (iframe) du navigateur. */
export const MapFrame = forwardRef<MapFrameHandle, MapFrameProps>(function MapFrame({ html, onMessage, onError }, ref) {
  const frame = useRef<HTMLIFrameElement>(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useImperativeHandle(ref, () => ({
    // La page du cadre (srcdoc) a la même origine que l'application : on peut y lancer la commande directement.
    run: (js: string) => { try { (frame.current?.contentWindow as unknown as { eval: (code: string) => void } | null)?.eval(js); } catch { /* cadre pas encore prêt */ } },
  }), []);

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== 'string') return;
      onMessageRef.current(event.data);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);

  return (
    <iframe
      ref={frame}
      title="Carte : déplacez-la ou touchez un lieu pour placer l’épingle"
      srcDoc={html}
      onError={onError}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
    />
  );
});
