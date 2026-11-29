const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const gemCount = document.querySelector('#gem-count');
const message = document.querySelector('#game-message');
const messageTitle = document.querySelector('#message-title');
const messageText = document.querySelector('#message-text');
const keys = new Set();
const touchInput = { left: false, right: false, jump: false };

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const WORLD_WIDTH = 2640;
const GRAVITY = 1750;
const MOVE_SPEED = 300;
const JUMP_SPEED = 650;

const platforms = [
    { x: 0, y: 465, w: 570, h: 100 },
    { x: 650, y: 465, w: 410, h: 100 },
    { x: 1135, y: 465, w: 390, h: 100 },
    { x: 1600, y: 465, w: 390, h: 100 },
    { x: 2070, y: 465, w: 570, h: 100 },
    { x: 250, y: 360, w: 150, h: 18 },
    { x: 710, y: 355, w: 170, h: 18 },
    { x: 980, y: 300, w: 135, h: 18 },
    { x: 1270, y: 365, w: 160, h: 18 },
    { x: 1690, y: 340, w: 180, h: 18 },
    { x: 1930, y: 285, w: 145, h: 18 },
    { x: 2250, y: 355, w: 160, h: 18 },
];

const hazards = [
    { x: 430, y: 437, w: 52, h: 28 },
    { x: 820, y: 437, w: 52, h: 28 },
    { x: 1370, y: 437, w: 52, h: 28 },
    { x: 1770, y: 437, w: 52, h: 28 },
    { x: 2290, y: 437, w: 52, h: 28 },
];

const crystalSpots = [
    { x: 320, y: 320 },
    { x: 785, y: 315 },
    { x: 1048, y: 260 },
    { x: 1350, y: 325 },
    { x: 1780, y: 300 },
    { x: 2000, y: 245 },
];

const player = {
    x: 72,
    y: 400,
    w: 30,
    h: 42,
    vx: 0,
    vy: 0,
    grounded: false,
    facing: 1,
};

let collected = new Set();
let cameraX = 0;
let gameState = 'playing';
let lastTime = 0;
let elapsed = 0;

function resetGame() {
    player.x = 72;
    player.y = 400;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.facing = 1;
    cameraX = 0;
    collected = new Set();
    gameState = 'playing';
    gemCount.textContent = '0';
    message.hidden = true;
}

function showMessage(title, text) {
    gameState = 'finished';
    messageTitle.textContent = title;
    messageText.textContent = text;
    message.hidden = false;
}

function isDown(...codes) {
    return codes.some((code) => keys.has(code));
}

function update(delta) {
    if (gameState !== 'playing') return;

    const movingLeft = isDown('ArrowLeft', 'KeyA') || touchInput.left;
    const movingRight = isDown('ArrowRight', 'KeyD') || touchInput.right;
    const jumping = isDown('Space', 'ArrowUp', 'KeyW') || touchInput.jump;

    player.vx = (Number(movingRight) - Number(movingLeft)) * MOVE_SPEED;
    if (player.vx !== 0) player.facing = Math.sign(player.vx);

    if (jumping && player.grounded) {
        player.vy = -JUMP_SPEED;
        player.grounded = false;
    }

    const previousBottom = player.y + player.h;
    player.x += player.vx * delta;
    player.x = Math.max(0, Math.min(WORLD_WIDTH - player.w, player.x));
    player.vy += GRAVITY * delta;
    player.y += player.vy * delta;
    player.grounded = false;

    if (player.vy >= 0) {
        for (const platform of platforms) {
            const overlapsX = player.x + player.w > platform.x && player.x < platform.x + platform.w;
            const crossedTop = previousBottom <= platform.y && player.y + player.h >= platform.y;
            if (overlapsX && crossedTop) {
                player.y = platform.y - player.h;
                player.vy = 0;
                player.grounded = true;
            }
        }
    }

    for (let i = 0; i < crystalSpots.length; i += 1) {
        const crystal = crystalSpots[i];
        if (!collected.has(i) && rectanglesOverlap(
            player.x, player.y, player.w, player.h,
            crystal.x - 12, crystal.y - 15, 24, 30,
        )) {
            collected.add(i);
            gemCount.textContent = String(collected.size);
        }
    }

    if (hazards.some((hazard) => rectanglesOverlap(
        player.x + 4, player.y + 5, player.w - 8, player.h - 5,
        hazard.x, hazard.y, hazard.w, hazard.h,
    )) || player.y > HEIGHT + 140) {
        player.x = 72;
        player.y = 400;
        player.vx = 0;
        player.vy = 0;
        player.grounded = false;
    }

    if (player.x > WORLD_WIDTH - 125) {
        const allCollected = collected.size === crystalSpots.length;
        showMessage(
            allCollected ? 'パーフェクト！' : 'ゴール！',
            allCollected ? '光のかけらを全部集めたね。お見事！' : `光のかけらを ${collected.size} 個集めたよ。`,
        );
    }

    cameraX = Math.max(0, Math.min(WORLD_WIDTH - WIDTH, player.x - WIDTH * 0.36));
}

function rectanglesOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
}

function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#9bd8e6');
    sky.addColorStop(1, '#e1edce');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = 'rgba(255, 241, 173, 0.9)';
    ctx.beginPath();
    ctx.arc(780 - cameraX * 0.08, 92, 38, 0, Math.PI * 2);
    ctx.fill();

    drawHillLayer('#8cc7b1', 372, 0.16, 170, 235);
    drawHillLayer('#5fa78e', 423, 0.31, 130, 180);

    for (let i = 0; i < 10; i += 1) {
        const x = ((i * 197 - cameraX * 0.46) % (WIDTH + 220) + WIDTH + 220) % (WIDTH + 220) - 90;
        drawCloud(x, 86 + (i % 3) * 55, 0.65 + (i % 2) * 0.2);
    }
}

function drawHillLayer(color, baseline, parallax, size, spacing) {
    ctx.fillStyle = color;
    const offset = (cameraX * parallax) % spacing;
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    for (let i = -1; i < Math.ceil(WIDTH / spacing) + 2; i += 1) {
        const x = i * spacing - offset;
        ctx.quadraticCurveTo(x + size * 0.5, baseline - size * 0.58, x + size, baseline);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.closePath();
    ctx.fill();
}

function drawCloud(x, y, scale) {
    ctx.fillStyle = 'rgba(248, 255, 245, 0.68)';
    ctx.beginPath();
    ctx.arc(x, y + 8 * scale, 16 * scale, Math.PI, 0);
    ctx.arc(x + 21 * scale, y, 22 * scale, Math.PI, 0);
    ctx.arc(x + 43 * scale, y + 9 * scale, 15 * scale, Math.PI, 0);
    ctx.lineTo(x + 58 * scale, y + 13 * scale);
    ctx.lineTo(x - 15 * scale, y + 13 * scale);
    ctx.closePath();
    ctx.fill();
}

function drawWorld() {
    for (const platform of platforms) {
        const x = platform.x - cameraX;
        if (x + platform.w < -20 || x > WIDTH + 20) continue;

        ctx.fillStyle = platform.h > 40 ? '#a66e4d' : '#658f65';
        roundedRect(x, platform.y, platform.w, platform.h, platform.h > 40 ? 5 : 8);
        ctx.fill();

        ctx.fillStyle = '#69bd82';
        roundedRect(x, platform.y, platform.w, platform.h > 40 ? 13 : 7, 5);
        ctx.fill();

        if (platform.h > 40) {
            ctx.fillStyle = 'rgba(255, 218, 164, 0.23)';
            for (let detail = 15; detail < platform.w; detail += 48) {
                ctx.fillRect(x + detail, platform.y + 28, 15, 3);
            }
        }
    }

    for (const hazard of hazards) {
        const x = hazard.x - cameraX;
        if (x + hazard.w < -20 || x > WIDTH + 20) continue;
        ctx.fillStyle = '#e76e68';
        for (let spike = 0; spike < 3; spike += 1) {
            ctx.beginPath();
            ctx.moveTo(x + spike * 17, hazard.y + hazard.h);
            ctx.lineTo(x + spike * 17 + 9, hazard.y);
            ctx.lineTo(x + spike * 17 + 18, hazard.y + hazard.h);
            ctx.closePath();
            ctx.fill();
        }
        ctx.fillStyle = '#b94f58';
        ctx.fillRect(x, hazard.y + hazard.h - 3, hazard.w, 4);
    }

    crystalSpots.forEach((crystal, i) => {
        if (collected.has(i)) return;
        const x = crystal.x - cameraX;
        if (x < -30 || x > WIDTH + 30) return;
        const bob = Math.sin(elapsed * 3 + i) * 4;
        ctx.save();
        ctx.translate(x, crystal.y + bob);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = 'rgba(255, 231, 138, 0.24)';
        ctx.fillRect(-15, -15, 30, 30);
        ctx.fillStyle = '#ffe48b';
        ctx.fillRect(-8, -8, 16, 16);
        ctx.fillStyle = '#fff8ce';
        ctx.fillRect(-4, -7, 5, 6);
        ctx.restore();
    });

    drawGoal();
    drawPlayer();
}

function drawGoal() {
    const x = WORLD_WIDTH - 103 - cameraX;
    ctx.fillStyle = '#705d55';
    ctx.fillRect(x, 345, 8, 120);
    ctx.fillStyle = '#f28a70';
    ctx.beginPath();
    ctx.moveTo(x + 8, 348);
    ctx.lineTo(x + 62, 364);
    ctx.lineTo(x + 8, 381);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff2bd';
    ctx.beginPath();
    ctx.arc(x + 4, 343, 7, 0, Math.PI * 2);
    ctx.fill();
}

function drawPlayer() {
    const x = player.x - cameraX;
    const y = player.y;
    const bob = player.grounded && player.vx !== 0 ? Math.sin(elapsed * 18) * 2 : 0;

    ctx.fillStyle = 'rgba(33, 59, 61, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x + player.w / 2, y + player.h + 4, 17, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ec7d66';
    roundedRect(x + 2, y + 8 + bob, player.w - 4, player.h - 8, 10);
    ctx.fill();
    ctx.fillStyle = '#f8ae82';
    roundedRect(x + 4, y + bob, player.w - 8, 19, 9);
    ctx.fill();

    ctx.fillStyle = '#33485c';
    const eyeX = player.facing === 1 ? x + 20 : x + 9;
    ctx.fillRect(eyeX, y + 8 + bob, 3, 5);

    ctx.fillStyle = '#6bd6b1';
    ctx.fillRect(x + 6, y + 34 + bob, 7, 8);
    ctx.fillRect(x + 17, y + 34 + bob, 7, 8);
}

function render() {
    drawBackground();
    drawWorld();
}

function frame(timestamp) {
    const delta = Math.min((timestamp - lastTime) / 1000 || 0, 1 / 30);
    lastTime = timestamp;
    elapsed += delta;
    update(delta);
    render();
    requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(event.code)) {
        event.preventDefault();
    }
    keys.add(event.code);
});

window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
});

window.addEventListener('blur', () => {
    keys.clear();
    touchInput.left = false;
    touchInput.right = false;
    touchInput.jump = false;
});

document.querySelectorAll('[data-control]').forEach((button) => {
    const control = button.dataset.control;
    const release = () => {
        touchInput[control] = false;
        button.classList.remove('is-pressed');
    };

    button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        touchInput[control] = true;
        button.classList.add('is-pressed');
        button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
});

document.querySelector('#restart-button').addEventListener('click', resetGame);
document.querySelector('#play-again').addEventListener('click', resetGame);

resetGame();
requestAnimationFrame(frame);
