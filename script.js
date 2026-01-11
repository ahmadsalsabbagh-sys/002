// Simple Pong game
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const startBtn = document.getElementById('startBtn');
  const resetBtn = document.getElementById('resetBtn');
  const leftScoreEl = document.getElementById('leftScore');
  const rightScoreEl = document.getElementById('rightScore');

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;

  // Paddle
  const PADDLE_WIDTH = 12;
  const PADDLE_HEIGHT = 100;
  const PADDLE_SPEED = 6;

  // Ball
  const BALL_RADIUS = 8;
  const BALL_SPEED_INIT = 5;
  const BALL_SPEED_INCREASE = 0.4;
  const MAX_BALL_SPEED = 14;

  // Game state
  let leftPaddle = { x: 20, y: (HEIGHT - PADDLE_HEIGHT) / 2, dy: 0 };
  let rightPaddle = { x: WIDTH - 20 - PADDLE_WIDTH, y: (HEIGHT - PADDLE_HEIGHT) / 2 };
  let ball = { x: WIDTH / 2, y: HEIGHT / 2, vx: 0, vy: 0, speed: BALL_SPEED_INIT };
  let scores = { left: 0, right: 0 };
  let running = false;
  let awaitingServe = false;
  let keys = { ArrowUp: false, ArrowDown: false };

  function resetBall(toLeft = false) {
    ball.x = WIDTH / 2;
    ball.y = HEIGHT / 2;
    ball.speed = BALL_SPEED_INIT;
    // serve towards the last scorer or random
    let angle = (Math.random() * Math.PI / 3) - Math.PI / 6; // -30 to +30 degrees
    const dir = toLeft ? -1 : 1;
    ball.vx = dir * ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
    awaitingServe = false;
  }

  function startGame() {
    scores.left = 0;
    scores.right = 0;
    leftScoreEl.textContent = scores.left;
    rightScoreEl.textContent = scores.right;
    running = true;
    awaitingServe = true;
    // Randomize first serve direction
    resetBall(Math.random() < 0.5);
  }

  function resetGame() {
    running = false;
    awaitingServe = false;
    scores.left = 0;
    scores.right = 0;
    leftScoreEl.textContent = scores.left;
    rightScoreEl.textContent = scores.right;
    leftPaddle.y = (HEIGHT - PADDLE_HEIGHT) / 2;
    rightPaddle.y = (HEIGHT - PADDLE_HEIGHT) / 2;
    ball.x = WIDTH / 2;
    ball.y = HEIGHT / 2;
    ball.vx = 0;
    ball.vy = 0;
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  // Input handling
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseY = e.clientY - rect.top;
    // Center paddle on mouse Y
    leftPaddle.y = clamp(mouseY - PADDLE_HEIGHT / 2, 0, HEIGHT - PADDLE_HEIGHT);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      keys[e.key] = true;
      e.preventDefault();
    }
    if (e.key === ' ' && awaitingServe) {
      // press space to serve
      resetBall(Math.random() < 0.5);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      keys[e.key] = false;
    }
  });

  startBtn.addEventListener('click', () => {
    if (!running) startGame();
  });
  resetBtn.addEventListener('click', () => {
    resetGame();
  });

  function update() {
    if (!running) {
      draw(); // still draw the static scene
      requestAnimationFrame(update);
      return;
    }

    // Keyboard left paddle control
    if (keys.ArrowUp) leftPaddle.y -= PADDLE_SPEED;
    if (keys.ArrowDown) leftPaddle.y += PADDLE_SPEED;
    leftPaddle.y = clamp(leftPaddle.y, 0, HEIGHT - PADDLE_HEIGHT);

    // Simple AI for right paddle: follow ball with limited speed
    const aiCenter = rightPaddle.y + PADDLE_HEIGHT / 2;
    const followSpeed = 4; // AI speed
    if (ball.y < aiCenter - 8) {
      rightPaddle.y -= followSpeed;
    } else if (ball.y > aiCenter + 8) {
      rightPaddle.y += followSpeed;
    }
    rightPaddle.y = clamp(rightPaddle.y, 0, HEIGHT - PADDLE_HEIGHT);

    if (!awaitingServe) {
      // Move ball
      ball.x += ball.vx;
      ball.y += ball.vy;

      // Wall collision (top/bottom)
      if (ball.y - BALL_RADIUS <= 0) {
        ball.y = BALL_RADIUS;
        ball.vy = -ball.vy;
      }
      if (ball.y + BALL_RADIUS >= HEIGHT) {
        ball.y = HEIGHT - BALL_RADIUS;
        ball.vy = -ball.vy;
      }

      // Left paddle collision
      if (ball.x - BALL_RADIUS <= leftPaddle.x + PADDLE_WIDTH) {
        if (ball.y >= leftPaddle.y && ball.y <= leftPaddle.y + PADDLE_HEIGHT) {
          // Hit left paddle
          ball.x = leftPaddle.x + PADDLE_WIDTH + BALL_RADIUS;
          reflectOffPaddle(leftPaddle);
        } else {
          // Right scores
          scores.right += 1;
          rightScoreEl.textContent = scores.right;
          awaitingServe = true;
          // serve to the left (since right scored, ball goes left next)
          setTimeout(() => resetBall(true), 800);
        }
      }

      // Right paddle collision
      if (ball.x + BALL_RADIUS >= rightPaddle.x) {
        if (ball.y >= rightPaddle.y && ball.y <= rightPaddle.y + PADDLE_HEIGHT) {
          // Hit right paddle
          ball.x = rightPaddle.x - BALL_RADIUS;
          reflectOffPaddle(rightPaddle);
        } else {
          // Left scores
          scores.left += 1;
          leftScoreEl.textContent = scores.left;
          awaitingServe = true;
          // serve to the right (since left scored)
          setTimeout(() => resetBall(false), 800);
        }
      }
    }

    draw();
    requestAnimationFrame(update);
  }

  // Paddle collision reflection
  function reflectOffPaddle(paddle) {
    // Increase speed slightly
    ball.speed = Math.min(MAX_BALL_SPEED, ball.speed + BALL_SPEED_INCREASE);

    // Calculate offset between ball and paddle center to add some vertical deflection
    const paddleCenter = paddle.y + PADDLE_HEIGHT / 2;
    const relativeIntersectY = (ball.y - paddleCenter);
    const normalizedRelativeY = relativeIntersectY / (PADDLE_HEIGHT / 2); // -1 .. 1

    // Max bounce angle ~ 60 degrees
    const maxBounce = (Math.PI / 3);
    const bounceAngle = normalizedRelativeY * maxBounce;

    const direction = (paddle === leftPaddle) ? 1 : -1;
    ball.vx = direction * ball.speed * Math.cos(bounceAngle);
    ball.vy = ball.speed * Math.sin(bounceAngle);
  }

  function drawNet() {
    const netWidth = 2;
    const segment = 12;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let y = 0; y < HEIGHT; y += segment * 2) {
      ctx.fillRect((WIDTH - netWidth) / 2, y, netWidth, segment);
    }
  }

  function draw() {
    // Clear
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Background subtle
    const grd = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    grd.addColorStop(0, "#071024");
    grd.addColorStop(1, "#00121b");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Net
    drawNet();

    // Paddles
    ctx.fillStyle = "#cbe9ff";
    roundRect(ctx, leftPaddle.x, leftPaddle.y, PADDLE_WIDTH, PADDLE_HEIGHT, 6, true, false);
    roundRect(ctx, rightPaddle.x, rightPaddle.y, PADDLE_WIDTH, PADDLE_HEIGHT, 6, true, false);

    // Ball
    ctx.beginPath();
    const gradient = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, BALL_RADIUS);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(1, "#9fbfdc");
    ctx.fillStyle = gradient;
    ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Optional: draw scores on canvas too (but main scoreboard in DOM)
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(8, 8, 180, 44);
    ctx.fillRect(WIDTH - 188, 8, 180, 44);
    ctx.fillStyle = "#bfe0ff";
    ctx.font = "20px system-ui, Arial";
    ctx.fillText(`You: ${scores.left}`, 16, 36);
    ctx.fillText(`CPU: ${scores.right}`, WIDTH - 176, 36);

    if (!running) {
      // overlay text
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = "#e6eef8";
      ctx.font = "28px system-ui, Arial";
      ctx.textAlign = "center";
      ctx.fillText("Press Start to play", WIDTH / 2, HEIGHT / 2);
    }

    if (awaitingServe && running) {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = "#e6eef8";
      ctx.font = "22px system-ui, Arial";
      ctx.textAlign = "center";
      ctx.fillText("Point! Serving shortly...", WIDTH / 2, HEIGHT / 2);
    }
  }

  // Utility: draw rounded rect
  function roundRect(ctx, x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  // initialize and start loop
  resetGame();
  requestAnimationFrame(update);

  // Start paused but allow pressing Start button
})();