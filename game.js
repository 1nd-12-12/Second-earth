const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// UI Elements
const hpBar = document.getElementById('hp-bar');
const manaBar = document.getElementById('mana-bar');
const scoreEl = document.getElementById('score');
const dialogueBox = document.getElementById('dialogue-box');
const dialogueText = document.getElementById('dialogue-text');
const gameOverScreen = document.getElementById('game-over');
const finalScoreEl = document.getElementById('final-score');

// Game State
let gameRunning = true;
let inDialogue = false;
let time = 0;
let score = { crystals: 0, kills: 0 };

const keys = {};
let spells = [];
let particles = [];
let monsters = [];
let crystals = [];

// Stars for Second Earth Sky
const stars = Array.from({ length: 80 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * (window.innerHeight * 0.65),
    r: Math.random() * 2 + 0.5,
    speed: Math.random() * 0.02 + 0.01
}));

// Player (Human Mage)
const player = {
    x: 150, y: canvas.height - 150,
    w: 32, h: 48,
    speed: 5,
    facing: 1, // 1 = right, -1 = left
    hp: 100, maxHp: 100,
    mana: 100, maxMana: 100,
    invuln: 0
};

// Villager (Human Life / Quest Giver)
const villager = {
    x: 350, y: canvas.height - 150,
    w: 30, h: 46,
    dialogueIndex: 0,
    lines: [
        "Namaste traveler! Ye Second Earth hai — yahan magic aur insaaniyat saath rehte hain.",
        "Lekin Shadow Monsters ne humare Floating Islands par hamla kar diya hai!",
        "Spacebar dabakar Magic Spell chalao, aur blue Crystals ikattha karke apni shakti badhao.",
        "Tip: Aapka Mana apne aap recharge hota hai. Second Earth ki raksha karo!"
    ]
};

// Input Handling
window.addEventListener('keydown', e => {
    keys[e.code] = true;

    if (e.code === 'KeyE' || (inDialogue && e.code === 'Enter')) {
        handleDialogue();
    }
    if (e.code === 'Space' && !inDialogue && gameRunning) {
        castSpell();
    }
});
window.addEventListener('keyup', e => keys[e.code] = false);

function handleDialogue() {
    if (inDialogue) {
        dialogueBox.classList.add('hidden');
        inDialogue = false;
        return;
    }
    const dist = Math.hypot(player.x - villager.x, player.y - villager.y);
    if (dist < 100) {
        inDialogue = true;
        dialogueText.textContent = villager.lines[villager.dialogueIndex];
        villager.dialogueIndex = (villager.dialogueIndex + 1) % villager.lines.length;
        dialogueBox.classList.remove('hidden');
    }
}

function castSpell() {
    if (player.mana < 15) return;
    player.mana -= 15;
    spells.push({
        x: player.x + (player.facing === 1 ? player.w : 0),
        y: player.y + player.h / 2,
        vx: player.facing * 10,
        r: 9
    });
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#00ffff', 6);
}

function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x, y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            life: 25 + Math.random() * 15,
            color
        });
    }
}

function spawnMonster() {
    if (!gameRunning || inDialogue || monsters.length >= 6) return;
    const fromRight = Math.random() > 0.3;
    monsters.push({
        x: fromRight ? canvas.width + 40 : -40,
        y: canvas.height - 130 - Math.random() * 120,
        r: 22,
        hp: 2,
        speed: 1.5 + Math.random() * 1.5,
        bob: Math.random() * Math.PI * 2
    });
}

function spawnCrystal() {
    if (!gameRunning || crystals.length >= 3) return;
    crystals.push({
        x: 150 + Math.random() * (canvas.width - 300),
        y: canvas.height - 140 - Math.random() * 120,
        r: 12,
        bob: Math.random() * Math.PI * 2
    });
}

setInterval(spawnMonster, 2500);
setInterval(spawnCrystal, 4000);

function update() {
    if (!gameRunning) return;
    time += 0.02;

    if (!inDialogue) {
        // Player Movement
        if (keys['ArrowRight'] || keys['KeyD']) { player.x += player.speed; player.facing = 1; }
        if (keys['ArrowLeft'] || keys['KeyA']) { player.x -= player.speed; player.facing = -1; }
        if (keys['ArrowUp'] || keys['KeyW']) player.y -= player.speed;
        if (keys['ArrowDown'] || keys['KeyS']) player.y += player.speed;

        // Keep player inside world bounds
        const groundTop = canvas.height - 280;
        const groundBottom = canvas.height - 90;
        player.x = Math.max(10, Math.min(canvas.width - player.w - 10, player.x));
        player.y = Math.max(groundTop, Math.min(groundBottom, player.y));

        // Mana Regen & Invulnerability timer
        player.mana = Math.min(player.maxMana, player.mana + 0.18);
        if (player.invuln > 0) player.invuln--;

        // Spells
        for (let i = spells.length - 1; i >= 0; i--) {
            let s = spells[i];
            s.x += s.vx;
            if (Math.random() > 0.5) spawnParticles(s.x, s.y, '#00ffff', 1);

            if (s.x < 0 || s.x > canvas.width) {
                spells.splice(i, 1);
                continue;
            }
            // Hit Monster
            for (let j = monsters.length - 1; j >= 0; j--) {
                let m = monsters[j];
                if (Math.hypot(s.x - m.x, s.y - m.y) < s.r + m.r) {
                    m.hp--;
                    spawnParticles(m.x, m.y, '#ff4757', 12);
                    spells.splice(i, 1);
                    if (m.hp <= 0) {
                        monsters.splice(j, 1);
                        score.kills++;
                    }
                    break;
                }
            }
        }

        // Monsters
        for (let i = monsters.length - 1; i >= 0; i--) {
            let m = monsters[i];
            const dx = (player.x + player.w / 2) - m.x;
            const dy = (player.y + player.h / 2) - m.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1) {
                m.x += (dx / dist) * m.speed;
                m.y += (dy / dist) * m.speed;
            }
            m.bob += 0.08;

            // Player Damage
            if (dist < m.r + 18 && player.invuln === 0) {
                player.hp -= 15;
                player.invuln = 45;
                spawnParticles(player.x + 15, player.y + 20, '#ff4757', 10);
                if (player.hp <= 0) {
                    player.hp = 0;
                    gameRunning = false;
                    finalScoreEl.textContent = `Crystals: ${score.crystals} | Monsters Defeated: ${score.kills}`;
                    gameOverScreen.classList.remove('hidden');
                }
            }
        }

        // Collect Crystals
        for (let i = crystals.length - 1; i >= 0; i--) {
            let c = crystals[i];
            c.bob += 0.06;
            if (Math.hypot((player.x + 16) - c.x, (player.y + 24) - c.y) < 35) {
                crystals.splice(i, 1);
                score.crystals++;
                player.hp = Math.min(player.maxHp, player.hp + 10);
                player.mana = player.maxMana;
                spawnParticles(c.x, c.y, '#feca57', 12);
            }
        }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx; p.y += p.vy; p.life--;
        if (p.life <= 0) particles.splice(i, 1);
    }

    // Update UI
    hpBar.style.width = `${(player.hp / player.maxHp) * 100}%`;
    manaBar.style.width = `${(player.mana / player.maxMana) * 100}%`;
    scoreEl.textContent = `⭐ Crystals: ${score.crystals} | Monsters Defeated: ${score.kills}`;
}

function draw() {
    // 1. Second Earth Animated Sky
    let sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, '#0f0c29');
    sky.addColorStop(0.5, '#302b63');
    sky.addColorStop(1, '#24243e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Twinkling Stars
    stars.forEach(s => {
        ctx.globalAlpha = 0.4 + Math.sin(time * 2 + s.x) * 0.4;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Twin Moons (Second Earth Signature)
    ctx.fillStyle = '#00d2d3';
    ctx.shadowBlur = 35; ctx.shadowColor = '#00d2d3';
    ctx.beginPath(); ctx.arc(canvas.width - 150, 110, 48, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#feca57';
    ctx.shadowBlur = 20; ctx.shadowColor = '#feca57';
    ctx.beginPath(); ctx.arc(canvas.width - 230, 160, 22, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // Floating Island in background
    const islandY = 200 + Math.sin(time) * 12;
    ctx.fillStyle = '#4a3b5c';
    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.55, islandY);
    ctx.lineTo(canvas.width * 0.72, islandY);
    ctx.lineTo(canvas.width * 0.635, islandY + 65);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(canvas.width * 0.55, islandY - 10, canvas.width * 0.17, 14);

    // Ground (Second Earth Grass)
    ctx.fillStyle = '#1e8449';
    ctx.fillRect(0, canvas.height - 290, canvas.width, 290);
    ctx.fillStyle = '#27ae60';
    ctx.fillRect(0, canvas.height - 290, canvas.width, 25);

    // Cozy Village Hut (Human Life)
    ctx.fillStyle = '#795548';
    ctx.fillRect(220, canvas.height - 310, 100, 80);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(205, canvas.height - 310);
    ctx.lineTo(270, canvas.height - 370);
    ctx.lineTo(335, canvas.height - 310);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f1c40f'; // glowing window
    ctx.fillRect(255, canvas.height - 280, 26, 26);

    // Magic Crystals
    crystals.forEach(c => {
        const cy = c.y + Math.sin(c.bob) * 6;
        ctx.fillStyle = '#00f2fe';
        ctx.shadowBlur = 15; ctx.shadowColor = '#00f2fe';
        ctx.beginPath();
        ctx.moveTo(c.x, cy - c.r);
        ctx.lineTo(c.x + c.r * 0.7, cy);
        ctx.lineTo(c.x, cy + c.r);
        ctx.lineTo(c.x - c.r * 0.7, cy);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
    });

    // Villager
    ctx.fillStyle = '#e84393';
    ctx.fillRect(villager.x, villager.y, villager.w, villager.h);
    ctx.fillStyle = '#ffeaa7';
    ctx.beginPath(); ctx.arc(villager.x + 15, villager.y - 8, 12, 0, Math.PI * 2); ctx.fill();
    if (Math.hypot(player.x - villager.x, player.y - villager.y) < 100) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('[E] Talk', villager.x - 10, villager.y - 28);
    }

    // Player (Human Mage)
    if (player.invuln % 6 < 3) {
        // Cloak
        ctx.fillStyle = '#6c5ce7';
        ctx.fillRect(player.x, player.y, player.w, player.h);
        // Head
        ctx.fillStyle = '#ffeaa7';
        ctx.beginPath(); ctx.arc(player.x + player.w / 2, player.y - 8, 12, 0, Math.PI * 2); ctx.fill();
        // Mage Hat
        ctx.fillStyle = '#341f97';
        ctx.beginPath();
        ctx.moveTo(player.x - 4, player.y - 14);
        ctx.lineTo(player.x + player.w / 2, player.y - 38);
        ctx.lineTo(player.x + player.w + 4, player.y - 14);
        ctx.closePath();
        ctx.fill();
    }

    // Magic Spells
    spells.forEach(s => {
        ctx.fillStyle = '#00ffff';
        ctx.shadowBlur = 18; ctx.shadowColor = '#00ffff';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
    });

    // Shadow Monsters
    monsters.forEach(m => {
        const my = m.y + Math.sin(m.bob) * 5;
        ctx.fillStyle = '#2d3436';
        ctx.beginPath(); ctx.arc(m.x, my, m.r, 0, Math.PI * 2); ctx.fill();
        // Glowing red eyes
        ctx.fillStyle = '#ff4757';
        ctx.fillRect(m.x - 9, my - 5, 5, 5);
        ctx.fillRect(m.x + 4, my - 5, 5, 5);
    });

    // Particles
    particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 40;
        ctx.fillRect(p.x, p.y, 4, 4);
    });
    ctx.globalAlpha = 1;
}

function restartGame() {
    player.hp = player.maxHp;
    player.mana = player.maxMana;
    player.x = 150;
    player.y = canvas.height - 150;
    monsters = [];
    spells = [];
    crystals = [];
    score = { crystals: 0, kills: 0 };
    gameRunning = true;
    gameOverScreen.classList.add('hidden');
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}
loop();
