import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';

export const DinoGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    try {
      return Number(localStorage.getItem('nelite_dino_hi') || '0');
    } catch {
      return 0;
    }
  });
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  const stateRef = useRef({
    dinoY: 140,
    dinoVy: 0,
    ducking: false,
    obstacles: [] as Array<{ x: number; w: number; h: number }>,
    frame: 0,
    speed: 5.2,
    running: false,
    over: false,
    score: 0,
  });

  const resetGame = () => {
    stateRef.current = {
      dinoY: 140,
      dinoVy: 0,
      ducking: false,
      obstacles: [{ x: 640, w: 20, h: 36 }],
      frame: 0,
      speed: 5.2,
      running: true,
      over: false,
      score: 0,
    };
    setScore(0);
    setGameOver(false);
    setStarted(true);
  };

  const triggerJump = () => {
    const s = stateRef.current;
    if (!s.running || s.over) {
      resetGame();
      return;
    }
    if (s.dinoY >= 139) {
      s.dinoVy = -11.5;
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
        e.preventDefault();
        triggerJump();
      } else if (e.code === 'ArrowDown') {
        stateRef.current.ducking = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown') {
        stateRef.current.ducking = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const tick = () => {
      const s = stateRef.current;
      const isDark = document.documentElement.classList.contains('dark');
      ctx.fillStyle = isDark ? '#020617' : '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Ground line
      ctx.strokeStyle = isDark ? '#334155' : '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 178);
      ctx.lineTo(canvas.width, 178);
      ctx.stroke();

      if (s.running && !s.over) {
        s.frame += 1;
        s.dinoVy += 0.62;
        s.dinoY = Math.min(140, s.dinoY + s.dinoVy);
        if (s.dinoY >= 140) s.dinoVy = 0;

        s.speed = Math.min(11, 5.2 + s.frame * 0.002);
        if (s.frame % 6 === 0) {
          s.score += 1;
          setScore(s.score);
        }

        const last = s.obstacles[s.obstacles.length - 1];
        if (!last || last.x < canvas.width - (210 + Math.random() * 160)) {
          s.obstacles.push({
            x: canvas.width + 20,
            w: 16 + Math.floor(Math.random() * 14),
            h: 26 + Math.floor(Math.random() * 22),
          });
        }

        s.obstacles = s.obstacles
          .map((ob) => ({ ...ob, x: ob.x - s.speed }))
          .filter((ob) => ob.x + ob.w > -20);

        const dinoH = s.ducking ? 24 : 38;
        const dinoTop = s.dinoY + (38 - dinoH);
        const dinoBox = { x: 54, y: dinoTop, w: 28, h: dinoH };

        for (const ob of s.obstacles) {
          const obTop = 178 - ob.h;
          if (
            dinoBox.x < ob.x + ob.w - 4 &&
            dinoBox.x + dinoBox.w - 4 > ob.x &&
            dinoBox.y < 178 &&
            dinoBox.y + dinoBox.h - 4 > obTop
          ) {
            s.over = true;
            s.running = false;
            setGameOver(true);
            setHighScore((prev) => {
              const next = Math.max(prev, s.score);
              try {
                localStorage.setItem('nelite_dino_hi', String(next));
              } catch {
                // ignore
              }
              return next;
            });
          }
        }
      }

      // Draw Dino (pixel silhouette with snout, tail, and alternating legs)
      const dinoH = s.ducking ? 24 : 38;
      const dinoTop = s.dinoY + (38 - dinoH);
      const legStride = s.running && Math.floor(s.frame / 6) % 2 === 0 ? 4 : 0;
      ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
      if (s.ducking) {
        ctx.fillRect(50, dinoTop + 4, 38, 16);
        ctx.fillRect(54, dinoTop + 20, 6, 4);
        ctx.fillRect(70, dinoTop + 20, 6, 4);
        ctx.fillStyle = isDark ? '#020617' : '#ffffff';
        ctx.fillRect(80, dinoTop + 7, 3, 3);
      } else {
        // Tail + torso + head
        ctx.fillRect(48, dinoTop + 16, 8, 10);
        ctx.fillRect(54, dinoTop + 10, 18, 20);
        ctx.fillRect(62, dinoTop, 20, 14);
        // Legs
        ctx.fillRect(56, dinoTop + 30, 5, 8 - legStride);
        ctx.fillRect(65, dinoTop + 30, 5, 8 - (4 - legStride));
        // Eye
        ctx.fillStyle = isDark ? '#020617' : '#ffffff';
        ctx.fillRect(74, dinoTop + 4, 3, 3);
      }

      // Draw Cactus Obstacles
      ctx.fillStyle = '#2563eb';
      for (const ob of s.obstacles) {
        const obTop = 178 - ob.h;
        const stemW = Math.max(8, Math.floor(ob.w * 0.45));
        const stemX = ob.x + Math.floor((ob.w - stemW) / 2);
        ctx.fillRect(stemX, obTop, stemW, ob.h);
        ctx.fillRect(ob.x, obTop + Math.floor(ob.h * 0.3), stemX - ob.x + 2, 5);
        ctx.fillRect(ob.x, obTop + Math.floor(ob.h * 0.15), 4, Math.floor(ob.h * 0.25));
        ctx.fillRect(stemX + stemW - 2, obTop + Math.floor(ob.h * 0.4), ob.x + ob.w - (stemX + stemW) + 2, 5);
        ctx.fillRect(ob.x + ob.w - 4, obTop + Math.floor(ob.h * 0.22), 4, Math.floor(ob.h * 0.25));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="min-h-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Nelite Dino Runner</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Works 100% offline. Press Space, Arrow Up, or tap the canvas to jump.
            </p>
          </div>
          <div className="flex items-center gap-5 font-mono tabular-nums text-sm">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Trophy className="h-4 w-4 text-amber-500" /> HI {String(highScore).padStart(5, '0')}
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {String(score).padStart(5, '0')}
            </span>
          </div>
        </div>

        <div className="mt-6 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950">
          <canvas
            ref={canvasRef}
            width={680}
            height={210}
            data-testid="dino-canvas"
            onClick={triggerJump}
            className="w-full h-auto block cursor-pointer"
          />
          {(!started || gameOver) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <button
                type="button"
                onClick={resetGame}
                className="pointer-events-auto flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                {gameOver ? 'Play Again' : 'Start Run'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
