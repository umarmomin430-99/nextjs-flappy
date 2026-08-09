import { useEffect, useRef } from 'react';

export default function Home() {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);

  // Game state refs to avoid re-renders
  const birdRef = useRef({
    x: 80,
    y: 200,
    radius: 14,
    vel: 0
  });
  const pipesRef = useRef([]);
  const frameRef = useRef(0);
  const scoreRef = useRef(0);
  const bestRef = useRef(
    typeof window !== 'undefined' ? Number(localStorage.getItem('flappy_best') || 0) : 0
  );
  const runningRef = useRef(false);
  const gameOverRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    function resize() {
      // make canvas full window and handle devicePixelRatio for crisp drawing
      const ratio = window.devicePixelRatio || 1;
      const w = Math.max(320, window.innerWidth);
      const h = Math.max(480, window.innerHeight);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      canvas.width = Math.floor(w * ratio);
      canvas.height = Math.floor(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0); // reset scale
    }
    resize();
    window.addEventListener('resize', resize);

    const gravity = 0.6;
    const jumpStrength = -10.5;
    const pipeWidth = 60;
    const pipeGap = 150;
    const pipeSpeed = 2.6;

    function spawnPipe() {
      const h = canvas.clientHeight;
      const minY = 60;
      const maxY = h - 60 - pipeGap;
      const gapY = Math.floor(Math.random() * (maxY - minY + 1)) + minY;
      pipesRef.current.push({ x: canvas.clientWidth + 20, gapY, passed: false });
    }

    function resetGame() {
      const h = canvas.clientHeight;
      birdRef.current = { x: 80, y: Math.floor(h / 2), radius: 14, vel: 0 };
      pipesRef.current = [];
      frameRef.current = 0;
      scoreRef.current = 0;
      runningRef.current = true;
      gameOverRef.current = false;
    }

    function endGame() {
      gameOverRef.current = true;
      runningRef.current = false;
      if (scoreRef.current > bestRef.current) {
        bestRef.current = scoreRef.current;
        localStorage.setItem('flappy_best', String(bestRef.current));
      }
    }

    function jump() {
      if (gameOverRef.current) {
        resetGame();
        return;
      }
      runningRef.current = true;
      birdRef.current.vel = jumpStrength;
    }

    function handleInput(e) {
      // Start or jump on click/tap or space key
      if (e.type === 'keydown') {
        if (e.code === 'Space') {
          e.preventDefault();
          jump();
        }
      } else {
        jump();
      }
    }

    // input listeners
    window.addEventListener('keydown', handleInput);
    window.addEventListener('mousedown', handleInput);
    window.addEventListener('touchstart', handleInput, { passive: true });

    function draw() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Background
      ctx.fillStyle = '#70c5ce';
      ctx.fillRect(0, 0, w, h);

      // Ground
      ctx.fillStyle = '#ded895';
      ctx.fillRect(0, h - 80, w, 80);

      // Pipes
      ctx.fillStyle = '#5cb85c';
      pipesRef.current.forEach((p) => {
        // top pipe
        ctx.fillRect(p.x, 0, pipeWidth, p.gapY);
        // bottom pipe
        ctx.fillRect(p.x, p.gapY + pipeGap, pipeWidth, h - (p.gapY + pipeGap) - 80);
      });

      // Bird (simple circle)
      const bird = birdRef.current;
      ctx.save();
      // simple rotation based on velocity
      const maxTilt = 0.6;
      const tilt = Math.max(-maxTilt, Math.min(maxTilt, bird.vel / 10));
      ctx.translate(bird.x, bird.y);
      ctx.rotate(tilt);
      ctx.fillStyle = '#ffdd57';
      ctx.beginPath();
      ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
      ctx.fill();
      // eye
      ctx.fillStyle = '#333';
      ctx.beginPath();
      ctx.arc(bird.radius / 3, -bird.radius / 4, Math.max(1.8, bird.radius / 4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Score
      ctx.fillStyle = 'white';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(scoreRef.current), w / 2, 80);

      // Best
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('Best: ' + bestRef.current, w - 16, 28);

      // Start/over text
      if (!runningRef.current && !gameOverRef.current) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.font = '28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Click or press Space to start', w / 2, h / 2 - 20);
      }
      if (gameOverRef.current) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Game Over', w / 2, h / 2 - 30);

        ctx.font = '20px sans-serif';
        ctx.fillText('Click or press Space to restart', w / 2, h / 2 + 10);
      }
    }

    function update() {
      if (!canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      frameRef.current++;

      if (runningRef.current && !gameOverRef.current) {
        // physics
        birdRef.current.vel += gravity;
        birdRef.current.y += birdRef.current.vel;

        // spawn pipes periodically
        if (frameRef.current % 90 === 0) {
          spawnPipe();
        }

        // move pipes and scoring
        pipesRef.current.forEach((p) => {
          p.x -= pipeSpeed;
          if (!p.passed && p.x + pipeWidth < birdRef.current.x) {
            p.passed = true;
            scoreRef.current += 1;
          }
        });

        // remove offscreen pipes
        pipesRef.current = pipesRef.current.filter((p) => p.x + pipeWidth > -10);

        // collisions
        // 1) ground or ceiling
        if (birdRef.current.y - birdRef.current.radius <= 0 || birdRef.current.y + birdRef.current.radius >= h - 80) {
          endGame();
        }

        // 2) pipes
        for (const p of pipesRef.current) {
          if (
            birdRef.current.x + birdRef.current.radius > p.x &&
            birdRef.current.x - birdRef.current.radius < p.x + pipeWidth
          ) {
            if (birdRef.current.y - birdRef.current.radius < p.gapY || birdRef.current.y + birdRef.current.radius > p.gapY + pipeGap) {
              endGame();
              break;
            }
          }
        }
      }

      draw();
      animationRef.current = requestAnimationFrame(update);
    }

    // initial draw
    draw();
    // start loop
    animationRef.current = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', handleInput);
      window.removeEventListener('mousedown', handleInput);
      window.removeEventListener('touchstart', handleInput);
    };
  }, []);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} />
      <div className="attribution">Flappy clone — click / tap / Space to play</div>
    </div>
  );
}
