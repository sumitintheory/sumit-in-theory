const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 1000;
const H = 600;

let running = false;
let paused = false;
let score = 0;
let lives = 3;
let camera = 0;
let frame = 0;
let won = false;

const worldWidth = 4200;
const gravity = 0.65;

const player = {
    x: 80, y: 300, w: 42, h: 65,
    vx: 0, vy: 0,
    speed: 5,
    jump: -15,
    grounded: false,
    facing: 1,
    invincible: 0
};

const platforms = [
    {x:0,y:500,w:650,h:100},
    {x:760,y:445,w:220,h:30},
    {x:1080,y:385,w:220,h:30},
    {x:1400,y:455,w:260,h:30},
    {x:1760,y:390,w:220,h:30},
    {x:2100,y:470,w:300,h:30},
    {x:2500,y:405,w:220,h:30},
    {x:2830,y:340,w:230,h:30},
    {x:3160,y:420,w:260,h:30},
    {x:3520,y:350,w:230,h:30},
    {x:3850,y:500,w:350,h:100}
];

const coins = [];
for (let i=0; i<38; i++) {
    coins.push({
        x: 220 + i*105,
        y: 350 + Math.sin(i*1.3)*75,
        taken: false
    });
}

const boxes = [
    {x:520,y:450,w:48,h:50},
    {x:1180,y:335,w:48,h:50},
    {x:2250,y:420,w:48,h:50},
    {x:3270,y:370,w:48,h:50}
];

const enemies = [
    {x:900,y:405,min:790,max:950,dir:1},
    {x:1900,y:350,min:1780,max:1930,dir:-1},
    {x:2700,y:365,min:2530,max:2670,dir:1},
    {x:3630,y:310,min:3540,max:3700,dir:-1}
];

const keys = {};

function resetGame() {
    player.x = 80;
    player.y = 300;
    player.vx = 0;
    player.vy = 0;
    player.invincible = 0;
    camera = 0;
    score = 0;
    lives = 3;
    won = false;

    coins.forEach(c => c.taken = false);

    enemies.forEach((e,i) => {
        e.x = [900,1900,2700,3630][i];
        e.dir = i%2 ? -1 : 1;
    });

    updateHUD();
}

function updateHUD() {
    document.getElementById("score").textContent = score;
    document.getElementById("lives").textContent = lives;
}

function startGame() {
    resetGame();
    running = true;
    paused = false;
    document.getElementById("startScreen").classList.add("hidden");
    document.getElementById("gameOverScreen").classList.add("hidden");
}

document.getElementById("startBtn").onclick = startGame;
document.getElementById("restartBtn").onclick = startGame;

document.getElementById("pauseBtn").onclick = () => {
    if (!running) return;
    paused = !paused;
    document.getElementById("pauseBtn").textContent =
        paused ? "▶ RESUME" : "Ⅱ PAUSE";
};

window.addEventListener("keydown", e => {
    keys[e.key.toLowerCase()] = true;
    if (["ArrowLeft","ArrowRight","ArrowUp"," "].includes(e.key)) {
        e.preventDefault();
    }
});

window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

function bindButton(id,key) {
    const button = document.getElementById(id);

    button.addEventListener("pointerdown", e => {
        e.preventDefault();
        keys[key] = true;
    });

    ["pointerup","pointerleave","pointercancel"].forEach(event => {
        button.addEventListener(event, () => keys[key] = false);
    });
}

bindButton("leftBtn","arrowleft");
bindButton("rightBtn","arrowright");
bindButton("jumpBtn"," ");

function loseLife() {
    if (player.invincible > 0) return;

    lives--;
    updateHUD();

    if (lives <= 0) {
        running = false;
        document.getElementById("gameOverScreen").classList.remove("hidden");
    } else {
        player.x = Math.max(80, player.x-100);
        player.y = 250;
        player.vy = 0;
        player.invincible = 100;
    }
}

function update() {
    if (!running || paused) return;

    frame++;

    player.vx = 0;

    if (keys.arrowleft || keys.a) {
        player.vx = -player.speed;
        player.facing = -1;
    }

    if (keys.arrowright || keys.d) {
        player.vx = player.speed;
        player.facing = 1;
    }

    if ((keys[" "] || keys.arrowup || keys.w) && player.grounded) {
        player.vy = player.jump;
        player.grounded = false;
    }

    player.x += player.vx;
    player.x = Math.max(0, Math.min(worldWidth-player.w, player.x));

    const oldBottom = player.y + player.h;

    player.vy += gravity;
    player.y += player.vy;
    player.grounded = false;

    for (const p of platforms) {
        if (
            player.x + player.w > p.x &&
            player.x < p.x + p.w &&
            oldBottom <= p.y + 8 &&
            player.y + player.h >= p.y &&
            player.vy >= 0
        ) {
            player.y = p.y - player.h;
            player.vy = 0;
            player.grounded = true;
        }
    }

    for (const c of coins) {
        if (!c.taken &&
            Math.abs(player.x+player.w/2-c.x)<30 &&
            Math.abs(player.y+player.h/2-c.y)<35) {
            c.taken = true;
            score += 10;
            updateHUD();
        }
    }

    for (const b of boxes) {
        if (
            player.x+player.w > b.x &&
            player.x < b.x+b.w &&
            player.y+player.h > b.y &&
            player.y < b.y+b.h &&
            player.vy >= 0
        ) {
            if (oldBottom <= b.y+12) {
                player.y = b.y-player.h;
                player.vy = 0;
                player.grounded = true;
            }
        }
    }

    for (const e of enemies) {
        e.x += e.dir*1.3;
        if (e.x < e.min || e.x > e.max) e.dir *= -1;

        if (
            player.x+player.w > e.x &&
            player.x < e.x+38 &&
            player.y+player.h > e.y &&
            player.y < e.y+38
        ) {
            if (player.vy > 1 && player.y+player.h < e.y+25) {
                player.vy = -9;
                e.x = -1000;
                score += 50;
                updateHUD();
            } else {
                loseLife();
            }
        }
    }

    if (player.y > H+150) loseLife();

    if (player.invincible > 0) player.invincible--;

    camera = Math.max(0,Math.min(worldWidth-W,player.x-350));

    if (player.x > 3970) {
        won = true;
        running = false;
    }
}

function drawCloud(x,y,s=1) {
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath();
    ctx.arc(x,y,25*s,0,Math.PI*2);
    ctx.arc(x+30*s,y-12*s,32*s,0,Math.PI*2);
    ctx.arc(x+65*s,y,25*s,0,Math.PI*2);
    ctx.fill();
}

function drawBackground() {
    const sky = ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,"#43baff");
    sky.addColorStop(1,"#d5f6ff");
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,W,H);

    for (let i=0;i<8;i++) {
        let x = (i*260-camera*.2)%(W+300);
        drawCloud(x,90+(i%3)*65,.8);
    }

    // distant mountains
    ctx.fillStyle = "#86b6a3";
    for (let i=0;i<9;i++) {
        let x=i*230-camera*.35;
        ctx.beginPath();
        ctx.moveTo(x,440);
        ctx.lineTo(x+120,180+(i%3)*35);
        ctx.lineTo(x+260,440);
        ctx.fill();
    }

    // castle in distance
    ctx.save();
    ctx.translate(-camera*.55+3150,0);
    ctx.fillStyle="#e8d4a5";
    ctx.fillRect(0,300,170,140);
    ctx.fillRect(20,260,35,180);
    ctx.fillRect(115,260,35,180);
    ctx.fillStyle="#9d493e";
    ctx.beginPath();
    ctx.moveTo(15,260);ctx.lineTo(37,215);ctx.lineTo(60,260);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(110,260);ctx.lineTo(132,215);ctx.lineTo(155,260);
    ctx.fill();
    ctx.fillStyle="#70402e";
    ctx.fillRect(68,365,35,75);
    ctx.restore();
}

function drawPlatform(p) {
    ctx.fillStyle="#86502d";
    ctx.fillRect(p.x,p.y,p.w,p.h);

    ctx.fillStyle="#37ae4b";
    ctx.fillRect(p.x,p.y,p.w,15);

    ctx.fillStyle="#24833a";
    for(let x=p.x+8;x<p.x+p.w;x+=28) {
        ctx.fillRect(x,p.y+15,9,7);
    }

    ctx.fillStyle="#a66b3d";
    for(let x=p.x+15;x<p.x+p.w-8;x+=48) {
        ctx.fillRect(x,p.y+30,23,5);
    }
}

function drawCoin(c) {
    if(c.taken) return;

    const pulse=1+Math.sin(frame*.12+c.x)*.1;
    ctx.save();
    ctx.translate(c.x,c.y);
    ctx.scale(pulse,1);

    ctx.fillStyle="#ffcf22";
    ctx.beginPath();
    ctx.arc(0,0,14,0,Math.PI*2);
    ctx.fill();

    ctx.strokeStyle="#d58a00";
    ctx.lineWidth=4;
    ctx.stroke();

    ctx.fillStyle="#fff29b";
    ctx.fillRect(-3,-8,5,16);
    ctx.restore();
}

function drawBox(b) {
    ctx.fillStyle="#9b5c2e";
    ctx.fillRect(b.x,b.y,b.w,b.h);
    ctx.strokeStyle="#f1b56a";
    ctx.lineWidth=5;
    ctx.strokeRect(b.x+3,b.y+3,b.w-6,b.h-6);
    ctx.beginPath();
    ctx.moveTo(b.x+5,b.y+5);
    ctx.lineTo(b.x+b.w-5,b.y+b.h-5);
    ctx.moveTo(b.x+b.w-5,b.y+5);
    ctx.lineTo(b.x+5,b.y+b.h-5);
    ctx.stroke();
}

function drawEnemy(e) {
    if(e.x<0) return;

    ctx.fillStyle="#7837a3";
    ctx.beginPath();
    ctx.arc(e.x+19,e.y+19,19,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle="white";
    ctx.fillRect(e.x+7,e.y+9,8,9);
    ctx.fillRect(e.x+22,e.y+9,8,9);

    ctx.fillStyle="#222";
    ctx.fillRect(e.x+10,e.y+12,4,5);
    ctx.fillRect(e.x+25,e.y+12,4,5);
}

function drawHero() {
    if(player.invincible>0 && frame%8<4) return;

    ctx.save();
    ctx.translate(player.x-camera+player.w/2,player.y);
    ctx.scale(player.facing,1);

    const moving=Math.abs(player.vx)>0;
    const bounce=moving?Math.sin(frame*.25)*3:0;

    // shoes
    ctx.fillStyle="#563322";
    ctx.beginPath();
    ctx.ellipse(-10,62+bounce,12,6,0,0,Math.PI*2);
    ctx.ellipse(11,62-bounce,12,6,0,0,Math.PI*2);
    ctx.fill();

    // legs
    ctx.fillStyle="#2859b9";
    ctx.fillRect(-13,43+bounce,11,16);
    ctx.fillRect(3,43-bounce,11,16);

    // body
    ctx.fillStyle="#e53c36";
    ctx.fillRect(-17,24,34,25);

    // arms
    ctx.fillStyle="#ffd09b";
    ctx.fillRect(-23,29,8,17);
    ctx.fillRect(15,29,8,17);

    // face
    ctx.fillStyle="#ffd09b";
    ctx.beginPath();
    ctx.ellipse(0,17,18,20,0,0,Math.PI*2);
    ctx.fill();

    // ears
    ctx.beginPath();
    ctx.arc(-17,18,5,0,Math.PI*2);
    ctx.arc(17,18,5,0,Math.PI*2);
    ctx.fill();

    // eyes
    ctx.fillStyle="#fff";
    ctx.beginPath();
    ctx.arc(-7,15,5,0,Math.PI*2);
    ctx.arc(7,15,5,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle="#25213c";
    ctx.beginPath();
    ctx.arc(-6,16,2.5,0,Math.PI*2);
    ctx.arc(8,16,2.5,0,Math.PI*2);
    ctx.fill();

    // smile
    ctx.strokeStyle="#8c3c32";
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.arc(1,22,6,.15,Math.PI-.15);
    ctx.stroke();

    // red cap
    ctx.fillStyle="#df292e";
    ctx.beginPath();
    ctx.ellipse(0,1,20,9,0,Math.PI,Math.PI*2);
    ctx.fill();
    ctx.fillRect(-19,0,39,5);
    ctx.fillRect(4,-7,15,6);

    ctx.restore();
}

function drawFinish() {
    const x=4050-camera;
    ctx.fillStyle="#fff";
    ctx.fillRect(x,340,8,160);

    ctx.fillStyle="#ff4d65";
    ctx.beginPath();
    ctx.moveTo(x+8,342);
    ctx.lineTo(x+85,360);
    ctx.lineTo(x+8,390);
    ctx.fill();

    ctx.fillStyle="#fff";
    ctx.font="bold 17px Arial";
    ctx.fillText("FINISH",x-5,325);
}

function draw() {
    drawBackground();

    ctx.save();
    ctx.translate(-camera,0);

    for(const p of platforms) drawPlatform(p);
    for(const b of boxes) drawBox(b);
    for(const c of coins) drawCoin(c);
    for(const e of enemies) drawEnemy(e);

    drawFinish();
    drawHero();

    ctx.restore();

    if(paused && running) {
        ctx.fillStyle="#071d3bc9";
        ctx.fillRect(0,0,W,H);
        ctx.fillStyle="white";
        ctx.textAlign="center";
        ctx.font="bold 48px Arial";
        ctx.fillText("PAUSED",W/2,H/2);
        ctx.textAlign="left";
    }

    if(won) {
        ctx.fillStyle="#071d3bdc";
        ctx.fillRect(0,0,W,H);
        ctx.fillStyle="#ffe45c";
        ctx.textAlign="center";
        ctx.font="bold 48px Arial";
        ctx.fillText("LEVEL COMPLETE!",W/2,250);
        ctx.fillStyle="white";
        ctx.font="24px Arial";
        ctx.fillText("Amazing adventure, hero!",W/2,300);
        ctx.textAlign="left";
    }
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

resetGame();
loop();
