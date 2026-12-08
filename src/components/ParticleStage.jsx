import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { ParticleAnimator, loadImage } from '../lib/ParticleAnimator';

const ParticleStage = forwardRef(function ParticleStage(
  { photoUrl, onStatus, onDone, autoStart = false },
  ref
) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const cbRef = useRef({});
  cbRef.current = { onStatus, onDone, autoStart };

  useEffect(() => {
    const a = new ParticleAnimator(canvasRef.current, {
      onStatus: (s) => cbRef.current.onStatus && cbRef.current.onStatus(s),
      onDone: () => cbRef.current.onDone && cbRef.current.onDone(),
    });
    animRef.current = a;
    return () => a.destroy();
  }, []);

  useEffect(() => {
    if (!photoUrl) return undefined;
    let cancelled = false;
    loadImage(photoUrl)
      .then((img) => {
        if (!cancelled && animRef.current) {
          animRef.current.setSource(img);
          if (cbRef.current.autoStart) {
            animRef.current.start();
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [photoUrl]);

  useImperativeHandle(
    ref,
    () => ({
      start: () => animRef.current && animRef.current.start(),
      reset: () => animRef.current && animRef.current.reset(),
      async setTarget(url) {
        const img = await loadImage(url);
        if (animRef.current) animRef.current.setTarget(img);
      },
    }),
    []
  );

  return <canvas ref={canvasRef} className="pc-stage-canvas" />;
});

export default ParticleStage;
