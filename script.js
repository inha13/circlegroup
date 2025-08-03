// --- DOM 요소 가져오기 ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const mainMenu = document.getElementById('main-menu');
const gameContainer = document.getElementById('game-container');
const gameOverScreen = document.getElementById('game-over-screen');
const playBtn = document.getElementById('playBtn');
const restartBtn = document.getElementById('restartBtn');
const scoreEl = document.getElementById('score');
const highscoreEl = document.getElementById('highscore');
const finalScoreEl = document.getElementById('final-score');

// --- 모달 관련 요소 ---
const creatorBtn = document.getElementById('creatorBtn');
const skinBtn = document.getElementById('skinBtn');
const creatorModal = document.getElementById('creatorModal');
const skinModal = document.getElementById('skinModal');
const creatorText = document.getElementById('creator-text');
const closeBtns = document.querySelectorAll('.close-btn');

// --- 게임 설정 및 변수 ---
let player;
let gravity = 0.6;
let gameSpeed;
let obstacles = [];
let particles = [];
let score;
let highScore;
let gameOver;
let frameCount;
let gameStarted = false;

// 플랫폼 구간 생성을 위한 변수
let platformChain = {
    active: false,
    count: 0,
    lastY: 300,
    lastWidth: 0
};

// --- 플레이어 클래스 ---
class Player {
    constructor(x, y, radius) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.velocityY = 0;
        this.jumps = 2;
        this.rotation = 0;
        this.isCeilingStuck = false; // ⭐ 추가: 천장에 붙어있는지 상태 확인
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#00ffff';
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 15;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(-this.radius, 0);
        ctx.lineTo(this.radius, 0);
        ctx.moveTo(0, -this.radius);
        ctx.lineTo(0, this.radius);
        ctx.strokeStyle = '#0a0a1a';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
    }

    update() {
        // ⭐ 수정: 천장에 붙어있을 때 움직임 제어
        if (this.isCeilingStuck) {
            this.velocityY = 0;
            this.rotation += gameSpeed * 0.05;
        } else {
            this.velocityY += gravity;
            this.y += this.velocityY;
            this.rotation += gameSpeed * 0.05;
        }

        // 바닥 충돌
        if (this.y + this.radius > canvas.height) {
            this.y = canvas.height - this.radius;
            this.velocityY = 0;
            this.jumps = 2;
        }
        
        // ⭐ 수정: 천장 충돌 시 붙도록 변경
        if (this.y - this.radius < 0 && !this.isCeilingStuck) {
            this.y = this.radius;
            this.isCeilingStuck = true;
            this.velocityY = 0;
            this.jumps = 0; // 천장에 붙으면 점프 횟수 0
            createCeilingImpactEffect(this.x, this.y - this.radius);
        }

        this.draw();
    }

    jump() {
        // ⭐ 수정: 천장에 붙어있을 때 점프 누르면 떨어지기
        if (this.isCeilingStuck) {
            this.isCeilingStuck = false;
            this.jumps = 1; // 떨어질 때 1단 점프는 가능하도록
            return;
        }
        if (this.jumps > 0) {
            this.velocityY = -12;
            this.jumps--;
            createJumpEffect(this.x, this.y + this.radius);
        }
    }
}

// --- 장애물 클래스 ---
class Obstacle {
    constructor(x, y, width, height, type) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
        this.passed = false;
    }
    draw() {
        ctx.fillStyle = '#ff00ff';
        ctx.shadowColor = '#ff00ff';
        ctx.shadowBlur = 10;
        if (this.type === 'triangle') {
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.x + this.width / 2, this.y - this.height);
            ctx.lineTo(this.x + this.width, this.y);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.fillRect(this.x, this.y, this.width, this.height);
        }
        ctx.shadowBlur = 0;
    }
    update() {
        this.x -= gameSpeed;
        this.draw();
    }
}

// --- 이펙트 파티클 ---
function createJumpEffect(x, y) {
    for (let i = 0; i < 10; i++) particles.push(new Particle(x, y, '#00ffff', 1));
}
function createCeilingImpactEffect(x, y) {
    for (let i = 0; i < 20; i++) particles.push(new Particle(x, y, '#ff00ff', -1));
}
class Particle {
    constructor(x, y, color, direction) {
        this.x = x; this.y = y;
        this.size = Math.random() * 5 + 2;
        this.speedX = Math.random() * 4 - 2;
        this.speedY = (Math.random() * 2 + 1) * direction;
        this.color = color; this.life = 1;
    }
    update() {
        this.x += this.speedX; this.y += this.speedY;
        this.life -= 0.04;
    }
    draw() {
        ctx.globalAlpha = this.life > 0 ? this.life : 0;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

// --- 게임 초기화 ---
function init() {
    player = new Player(150, canvas.height - 50, 20);
    obstacles = []; particles = [];
    score = 0; gameSpeed = 5;
    frameCount = 0; gameOver = false; gameStarted = true;
    platformChain.active = false; platformChain.count = 0;
    highScore = localStorage.getItem('rollingJumpHighScore') || 0;
    scoreEl.textContent = score;
    highscoreEl.textContent = highScore;
    mainMenu.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    gameContainer.classList.remove('hidden');
    animate();
}

// --- 장애물 생성 ---
function handleObstacles() {
    let lastObstacle = obstacles[obstacles.length-1];
    let spawnDistance = platformChain.active ? 120 : 250;
    let spawnNext = obstacles.length === 0 || (canvas.width - (lastObstacle.x + lastObstacle.width)) > spawnDistance;

    if (spawnNext) {
        if (platformChain.active) {
            let width = Math.random() * 100 + 80;
            let y = platformChain.lastY + (Math.random() - 0.5) * 80;
            y = Math.max(200, Math.min(canvas.height - 80, y));
            obstacles.push(new Obstacle(canvas.width, y, width, 20, 'square'));
            platformChain.lastY = y;
            platformChain.count--;
            if (platformChain.count <= 0) platformChain.active = false;
        } else {
            if (Math.random() < 0.35) {
                platformChain.active = true;
                platformChain.count = Math.floor(Math.random() * 3) + 2;
                platformChain.lastY = Math.random() * 100 + 250;
            } else {
                const size = 30;
                obstacles.push(new Obstacle(canvas.width, canvas.height, size, size, 'triangle'));
            }
        }
    }
    obstacles.forEach(obstacle => {
        obstacle.update();
        checkCollision(player, obstacle);
        if (!obstacle.passed && player.x > obstacle.x + obstacle.width) {
            score++;
            scoreEl.textContent = score;
            obstacle.passed = true;
            if (score > 0 && score % 10 === 0) gameSpeed += 0.2;
        }
    });
    obstacles = obstacles.filter(obstacle => obstacle.x + obstacle.width > 0);
}

// --- 충돌 감지 함수 ---
function checkCollision(player, obs) {
    if (obs.type === 'square') {
        const obsTop = obs.y; const obsBottom = obs.y + obs.height;
        const obsLeft = obs.x; const obsRight = obs.x + obs.width;

        // 네모 위에 올라갔을 때
        if (player.x > obsLeft && player.x < obsRight &&
            player.y + player.radius > obsTop && player.y < obsTop &&
            player.velocityY >= 0) { // 등호 추가하여 착지 순간 포함
            player.y = obsTop - player.radius;
            player.velocityY = 0;
            player.jumps = 2;
            player.isCeilingStuck = false; // 플랫폼에 착지 시 천장 붙기 해제
            return; // 충돌 처리 완료
        } 
        // ⭐ 버그 수정: 옆면 충돌 시, 플레이어의 중심이 블럭의 상단보다 아래에 있을 때만 감지
        else if (player.x + player.radius > obsLeft && player.x - player.radius < obsRight &&
                 player.y + player.radius > obsTop && player.y - player.radius < obsBottom &&
                 player.y > obsTop) {
             endGame();
        }
    } else { // 'triangle'
        if (player.y + player.radius > obs.y - obs.height) {
           const dx = player.x - (obs.x + obs.width / 2);
           const dy = player.y - (obs.y - obs.height / 2);
           const distance = Math.sqrt(dx*dx + dy*dy);
           if (distance < player.radius + obs.width / 2.5) endGame();
        }
    }
}

// --- 게임 종료 처리 ---
function endGame() {
    if (gameOver) return;
    gameOver = true; gameStarted = false;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('rollingJumpHighScore', highScore);
    }
    finalScoreEl.textContent = score;
    highscoreEl.textContent = highScore;
    gameContainer.classList.add('hidden');
    gameOverScreen.classList.remove('hidden');
}

// --- 파티클 관리 ---
function handleParticles() {
    particles.forEach((p, i) => { p.update(); p.draw(); if (p.life <= 0) particles.splice(i, 1); });
}

// --- 게임 루프 ---
function animate() {
    if (gameOver) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    frameCount++;
    handleObstacles();
    handleParticles();
    player.update();
    requestAnimationFrame(animate);
}

// --- 공통 점프 함수 ---
function handleJump() {
    if (gameStarted && !gameOver && player) player.jump();
}

// --- 이벤트 리스너 ---
playBtn.addEventListener('click', init);
restartBtn.addEventListener('click', init);
document.addEventListener('keydown', (e) => { if (e.code === 'Space') handleJump(); });
canvas.addEventListener('click', handleJump);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); handleJump(); });

// 모달 이벤트
creatorBtn.addEventListener('click', () => {
    creatorModal.classList.remove('hidden');
    creatorText.textContent = "Inha";
    setTimeout(() => { if (!creatorModal.classList.contains('hidden')) creatorText.textContent = "Seongjae"; }, 1500);
});
skinBtn.addEventListener('click', () => { skinModal.classList.remove('hidden'); });
closeBtns.forEach(btn => { btn.addEventListener('click', () => { creatorModal.classList.add('hidden'); skinModal.classList.add('hidden'); }); });

// 초기 하이스코어 표시
highscoreEl.textContent = localStorage.getItem('rollingJumpHighScore') || 0;