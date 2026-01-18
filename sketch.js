/* ======================
   全局变量
====================== */

let carX, carY;                    // 玩家车位置
let roadOffset = 0;                // 道路滚动
let speed = 0;                     // 当前速度
let speedometer = 0;               // 速度表显示

let lanes = [260, 350, 440];       // 三条车道 X 坐标

let enemyCars = [];                // 敌车数组
let spawnTimer = 0;                // 敌车生成计时

let hp = 3;                        // 生命值
let invincible = false;            // 是否无敌
let invincibleTimer = 0;           // 无敌计时
let score = 0;                     // 得分
let distance = 0;                  // 行驶距离

let gameState = "start";           // start / play / over
let playState = "ready";           // ready / playing / enterCyber
let gameMode = "normal";           // normal / cyber

let cyberTransition = 0;           // 彩蛋动画进度

let particles = [];                // 菜单粒子
let roadParticles = [];            // 路面粒子效果
let environment = [];              // 环境物体
let timeOfDay = 0;                 // 时间变化
let weather = "sunny";             // 天气
let weatherTimer = 0;              // 天气变化计时

let roadTextures = [];             // 道路纹理
let carModels = {                  // 车辆模型数据
  player: {},
  enemy: []
};

/* ======================
   纹理和资源
====================== */

function preload() {
  // 创建模拟纹理（实际项目中可以加载图片）
  createRoadTextures();
}

function createRoadTextures() {
  // 创建道路纹理
  for(let i = 0; i < 3; i++) {
    let tex = createGraphics(200, 200);
    tex.background(40 + i * 10, 45 + i * 5, 50 + i * 10);
    
    // 添加噪点
    tex.loadPixels();
    for(let x = 0; x < tex.width; x++) {
      for(let y = 0; y < tex.height; y++) {
        let index = (x + y * tex.width) * 4;
        let noise = random(-10, 10);
        tex.pixels[index] += noise;
        tex.pixels[index + 1] += noise;
        tex.pixels[index + 2] += noise;
      }
    }
    tex.updatePixels();
    roadTextures.push(tex);
  }
}

/* ======================
   初始化
====================== */

function setup() {
  createCanvas(700, 900);
  angleMode(DEGREES);
  resetGame();
  generateEnvironment();
}

function resetGame() {
  carX = lanes[1];
  carY = height - 160;
  enemyCars = [];
  roadParticles = [];
  hp = 3;
  speed = 0;
  speedometer = 0;
  invincible = false;
  playState = "ready";
  gameMode = "normal";
  score = 0;
  distance = 0;
  timeOfDay = 0;
  weather = "sunny";
  weatherTimer = 0;
  generateEnvironment();
}

/* ======================
   生成环境物体
====================== */

function generateEnvironment() {
  environment = [];
  // 树木和建筑物
  for(let i = 0; i < 20; i++) {
    let type = random(['tree', 'building', 'light']);
    environment.push({
      x: random(type === 'tree' ? [-100, 100, 500, 700] : [-150, 150, 450, 750]),
      y: random(-height, height * 2),
      type: type,
      size: random(30, 100),
      speed: random(0.3, 0.8),
      layer: random(0.5, 1.5)
    });
  }
}

/* ======================
   主循环
====================== */

function draw() {
  if (gameState === "start") {
    drawStartScreen();
    return;
  }

  if (gameState === "over") {
    drawGameOver();
    return;
  }

  updateTimeAndWeather();
  drawEnvironment();
  updateSpeed();
  drawRoad();
  drawEnvironmentObjects();

  if (playState === "enterCyber") {
    updateCyberTransition();
  } else {
    updateEnemyCars();
  }

  handleInvincible();
  drawCar();
  moveCar();
  drawUI();
  updateRoadEffects();

  // 更新距离和分数
  if (playState === "playing") {
    distance += speed / 10;
    score = int(distance * 10);
  }

  // ready 状态下按 ↑ 才真正开始
  if (playState === "ready" && keyIsDown(UP_ARROW)) {
    playState = "playing";
  }
}

/* ======================
   时间和天气系统
====================== */

function updateTimeAndWeather() {
  timeOfDay = (timeOfDay + 0.1) % 360;
  
  weatherTimer++;
  if (weatherTimer > 600) {
    weatherTimer = 0;
    let weathers = ['sunny', 'overcast', 'rain'];
    weather = random(weathers);
  }
}

/* ======================
   开始界面
====================== */

function drawStartScreen() {
  // 渐变色背景
  let bgColor1 = color(10, 20, 40);
  let bgColor2 = color(30, 40, 70);
  for(let y = 0; y < height; y++) {
    let inter = map(y, 0, height, 0, 1);
    let c = lerpColor(bgColor1, bgColor2, inter);
    stroke(c);
    line(0, y, width, y);
  }
  
  spawnParticles();
  updateParticles();

  // 游戏标题
  fill(255, 255, 255, 220);
  textAlign(CENTER, CENTER);
  textSize(48);
  textFont('Arial Black');
  text("NEON DRIVE", width / 2, height / 2 - 80);
  
  // 标题光晕效果
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = color(0, 150, 255);
  fill(100, 200, 255);
  text("NEON DRIVE", width / 2, height / 2 - 80);
  drawingContext.shadowBlur = 0;
  
  // 副标题
  textSize(22);
  textFont('Arial');
  fill(200, 220, 255);
  text("高速公路追击", width / 2, height / 2 - 20);
  
  // 控制说明
  fill(180, 200, 255);
  textSize(18);
  text("← → 键移动车辆", width / 2, height / 2 + 30);
  text("↑ 键加速行驶", width / 2, height / 2 + 60);
  text("SPACE 开始游戏", width / 2, height / 2 + 90);
  
  // 彩蛋提示
  textSize(16);
  fill(150, 180, 255);
  text("提示：在起点按 ↓ 键进入霓虹模式", width / 2, height / 2 + 130);
  
  // 闪烁的提示文字
  if (frameCount % 60 < 30) {
    fill(255, 100, 100);
    textSize(20);
    text("按 SPACE 开始", width / 2, height - 100);
  }
}

function spawnParticles() {
  if (particles.length < 120) {
    particles.push({
      x: random(width),
      y: random(height),
      vx: random(-0.8, 0.8),
      vy: random(-2, -4),
      size: random(2, 6),
      color: color(random(100, 200), random(150, 220), 255, random(150, 255)),
      life: random(100, 255)
    });
  }
}

function updateParticles() {
  noStroke();
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    fill(p.color);
    drawingContext.shadowBlur = 8;
    drawingContext.shadowColor = p.color;
    ellipse(p.x, p.y, p.size, p.size);
    drawingContext.shadowBlur = 0;
    
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 2;
    
    if (p.life <= 0) particles.splice(i, 1);
  }
}

/* ======================
   输入控制
====================== */

function keyPressed() {
  // 空格：进入游戏画面
  if (key === ' ' && gameState === "start") {
    resetGame();
    gameState = "play";
  }

  // 彩蛋触发：ready 状态 + ↓
  if (
    gameState === "play" &&
    playState === "ready" &&
    keyCode === DOWN_ARROW
  ) {
    playState = "enterCyber";
    cyberTransition = 0;
  }
  
  // R键重新开始
  if (key === 'r' && gameState === "over") {
    resetGame();
    gameState = "play";
  }
}

/* ======================
   速度控制
====================== */

function updateSpeed() {
  if (playState !== "playing") {
    speed = 0;
    speedometer = lerp(speedometer, 0, 0.1);
    return;
  }
  
  let targetSpeed = gameMode === "cyber" ? 18 : 12;
  let acceleration = gameMode === "cyber" ? 0.3 : 0.2;
  
  if (keyIsDown(UP_ARROW)) {
    speed = lerp(speed, targetSpeed, acceleration);
  } else {
    speed = lerp(speed, 0, 0.05);
  }
  
  speedometer = lerp(speedometer, speed, 0.1);
}

/* ======================
   环境绘制
====================== */

function drawEnvironment() {
  // 根据时间和天气绘制天空
  let skyColor;
  let horizonColor;
  
  if (gameMode === "normal") {
    let sunAngle = sin(timeOfDay);
    
    if (weather === 'sunny') {
      skyColor = color(
        100 + sunAngle * 50,
        150 + sunAngle * 50,
        255 + sunAngle * 50
      );
      horizonColor = color(
        200 + sunAngle * 30,
        220 + sunAngle * 30,
        255
      );
    } else if (weather === 'overcast') {
      skyColor = color(150, 160, 180);
      horizonColor = color(180, 185, 200);
    } else if (weather === 'rain') {
      skyColor = color(120, 130, 150);
      horizonColor = color(150, 160, 180);
    }
    
    // 天空渐变
    for(let y = 0; y < height / 2; y++) {
      let inter = map(y, 0, height / 2, 0, 1);
      let c = lerpColor(horizonColor, skyColor, inter);
      stroke(c);
      line(0, y, width, y);
    }
    
    // 地面
    let groundColor = weather === 'rain' ? color(70, 80, 60) : color(90, 110, 70);
    fill(groundColor);
    noStroke();
    rect(0, height / 2, width, height / 2);
    
    // 道路区域
    fill(weather === 'rain' ? color(50, 55, 60) : color(60, 65, 70));
    rect(200, 0, 300, height);
    
  } else {
    // 霓虹模式
    let pulse = sin(frameCount * 2) * 20;
    let skyColor1 = color(5, 0, 15 + pulse);
    let skyColor2 = color(20, 0, 40);
    
    for(let y = 0; y < height; y++) {
      let inter = map(y, 0, height, 0, 1);
      let c = lerpColor(skyColor1, skyColor2, inter);
      stroke(c);
      line(0, y, width, y);
    }
    
    // 霓虹光带
    for (let i = 0; i < 3; i++) {
      let y = (frameCount * 2 + i * 120) % (height + 240) - 120;
      let alpha = map(abs(y - height/2), 0, height/2, 50, 10);
      stroke(100 + i*50, 0, 255, alpha);
      strokeWeight(2);
      line(0, y, width, y);
    }
    strokeWeight(1);
    
    // 道路区域
    fill(20, 0, 50);
    rect(190, 0, 320, height);
    
    // 扫描线效果
    stroke(100, 0, 255, 30);
    for(let y = 0; y < height; y += 10) {
      line(190, y, 510, y);
    }
  }
  
  // 太阳/月亮
  if (gameMode === "normal") {
    let sunX = map(sin(timeOfDay), -1, 1, 100, width - 100);
    let sunY = map(cos(timeOfDay), -1, 1, 50, height / 2 - 50);
    
    drawingContext.shadowBlur = 30;
    drawingContext.shadowColor = color(255, 200, 100, 150);
    fill(255, 220, 150);
    noStroke();
    ellipse(sunX, sunY, 40, 40);
    drawingContext.shadowBlur = 0;
  }
  
  // 下雨效果
  if (weather === 'rain' && gameMode === "normal") {
    for(let i = 0; i < 5; i++) {
      let x = (frameCount * 3 + i * 50) % width;
      let y = (frameCount * 10 + i * 30) % height;
      stroke(150, 180, 255, 100);
      line(x, y, x + 5, y + 20);
    }
  }
}

function drawEnvironmentObjects() {
  for(let obj of environment) {
    push();
    
    // 根据速度和图层移动物体
    obj.y += speed * obj.speed;
    if (obj.y > height + 100) {
      obj.y = -100;
      obj.x = random(obj.type === 'tree' ? [-100, 100, 500, 700] : [-150, 150, 450, 750]);
    }
    
  // 计算透视缩放
let scaleFactor = map(obj.y, -100, height, 0.3, 1.5);
scaleFactor = constrain(scaleFactor, 0.3, 1.5);

translate(obj.x, obj.y);
scale(scaleFactor);
    
    if (obj.type === 'tree') {
      // 树
      fill(gameMode === "cyber" ? color(0, 100, 50) : color(30, 80, 40));
      noStroke();
      ellipse(0, -20, 40, 60);
      fill(gameMode === "cyber" ? color(0, 150, 100) : color(50, 120, 60));
      ellipse(0, -40, 30, 40);
      fill(gameMode === "cyber" ? color(0, 200, 150) : color(70, 160, 80));
      ellipse(0, -55, 20, 30);
      
      // 树干
      fill(gameMode === "cyber" ? color(100, 50, 0) : color(80, 50, 30));
      rect(-5, 0, 10, 40);
      
    } else if (obj.type === 'building') {
      // 建筑物
      let w = obj.size;
      let h = obj.size * 1.5;
      fill(gameMode === "cyber" ? color(30, 0, 60) : color(70, 70, 90));
      rect(-w/2, -h, w, h);
      
      // 窗户
      fill(gameMode === "cyber" ? color(100, 0, 200) : color(200, 200, 150));
      for(let i = 0; i < 3; i++) {
        for(let j = 0; j < 4; j++) {
          if(random() > 0.3) {
            rect(-w/2 + 10 + j * (w-20)/4, -h + 15 + i * (h-30)/3, 8, 8);
          }
        }
      }
    }
    
    pop();
  }
}

/* ======================
   道路绘制
====================== */

function drawRoad() {
  roadOffset = (roadOffset + speed) % 40;
  
  // 绘制道路纹理
  let texIndex = int((frameCount / 10) % roadTextures.length);
  if (gameMode === "normal") {
    drawingContext.shadowBlur = 0;
    image(roadTextures[texIndex], 200, 0, 300, height, 
          0, roadOffset, roadTextures[texIndex].width, roadTextures[texIndex].height);
  }
  
  // 车道线
  for (let y = -40; y < height; y += 40) {
    if (gameMode === "cyber") {
      // 霓虹模式车道线
      drawingContext.shadowBlur = 15;
      drawingContext.shadowColor = color(0, 255, 255);
      fill(0, 255, 255);
      rect(width / 2 - 8, y + roadOffset, 16, 25, 3);
      drawingContext.shadowBlur = 0;
    } else {
      // 普通模式车道线
      fill(255, 255, 200);
      noStroke();
      rect(width / 2 - 6, y + roadOffset, 12, 25);
      
      // 反光效果
      if (speed > 5 && y + roadOffset > carY - 100 && y + roadOffset < carY + 100) {
        fill(255, 255, 220, 100);
        rect(width / 2 - 4, y + roadOffset, 8, 25);
      }
    }
  }
  
  // 路肩
  if (gameMode === "normal") {
    // 左侧路肩
    fill(220, 180, 100);
    rect(190, 0, 10, height);
    fill(180, 140, 80);
    rect(200, 0, 5, height);
    
    // 右侧路肩
    fill(220, 180, 100);
    rect(510, 0, 10, height);
    fill(180, 140, 80);
    rect(505, 0, 5, height);
    
    // 路肩标记
    stroke(255, 255, 200);
    strokeWeight(2);
    for(let y = -30; y < height; y += 60) {
      line(195, y + roadOffset * 0.8, 195, y + roadOffset * 0.8 + 30);
      line(515, y + roadOffset * 0.8, 515, y + roadOffset * 0.8 + 30);
    }
    noStroke();
  }
}

/* ======================
   玩家车辆 - 详细模型
====================== */

function drawCar() {
  if (invincible && frameCount % 8 < 4) return;
  
  push();
  translate(carX, carY);
  
  if (gameMode === "cyber") {
    // 霓虹模式车辆
    drawCyberCar();
  } else {
    // 普通模式车辆
    drawNormalCar();
  }
  
  // 速度线效果
  if (speed > 8) {
    drawingContext.shadowBlur = 20;
    drawingContext.shadowColor = gameMode === "cyber" ? 
      color(255, 0, 255, 100) : color(220, 40, 40, 100);
    
    for(let i = 0; i < 3; i++) {
      let len = map(speed, 8, 20, 20, 80) + i * 10;
      stroke(gameMode === "cyber" ? 
        color(255, 0, 255, 100 - i*30) : 
        color(220, 40, 40, 100 - i*30));
      strokeWeight(3 - i);
      line(0, 40, 0, 40 + len);
    }
    noStroke();
    drawingContext.shadowBlur = 0;
  }
  
  pop();
}

function drawNormalCar() {
  let carWidth = 50;
  let carHeight = 80;
  
  // 车身阴影
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = color(0, 0, 0, 100);
  
  // 车身主要部分
  fill(220, 40, 40);
  rect(-carWidth/2, -carHeight/2, carWidth, carHeight, 8, 8, 15, 15);
  
  // 车顶
  fill(200, 30, 30);
  rect(-carWidth/2 + 5, -carHeight/2 - 5, carWidth - 10, 10, 5);
  
  // 车窗
  fill(80, 120, 180, 200);
  rect(-carWidth/2 + 8, -carHeight/2 + 10, carWidth - 16, 25, 3);
  
  // 前挡风玻璃
  fill(100, 150, 220, 180);
  beginShape();
  vertex(-carWidth/2 + 10, -carHeight/2 + 35);
  vertex(carWidth/2 - 10, -carHeight/2 + 35);
  vertex(carWidth/2 - 5, -carHeight/2 + 10);
  vertex(-carWidth/2 + 5, -carHeight/2 + 10);
  endShape(CLOSE);
  
  // 车门线条
  stroke(180, 30, 30);
  strokeWeight(2);
  line(-carWidth/2 + 15, -carHeight/2 + 10, -carWidth/2 + 15, carHeight/2 - 10);
  line(carWidth/2 - 15, -carHeight/2 + 10, carWidth/2 - 15, carHeight/2 - 10);
  noStroke();
  
  // 车轮
  fill(20);
  ellipse(-carWidth/2 + 10, carHeight/2 - 15, 22, 22);
  ellipse(carWidth/2 - 10, carHeight/2 - 15, 22, 22);
  ellipse(-carWidth/2 + 10, -carHeight/2 + 15, 22, 22);
  ellipse(carWidth/2 - 10, -carHeight/2 + 15, 22, 22);
  
  // 轮毂
  fill(100);
  ellipse(-carWidth/2 + 10, carHeight/2 - 15, 14, 14);
  ellipse(carWidth/2 - 10, carHeight/2 - 15, 14, 14);
  ellipse(-carWidth/2 + 10, -carHeight/2 + 15, 14, 14);
  ellipse(carWidth/2 - 10, -carHeight/2 + 15, 14, 14);
  
  // 车灯
  fill(255, 230, 180);
  drawingContext.shadowBlur = 10;
  drawingContext.shadowColor = color(255, 200, 100);
  ellipse(-carWidth/2 + 5, -carHeight/2 + 5, 10, 6);
  ellipse(carWidth/2 - 5, -carHeight/2 + 5, 10, 6);
  
  // 尾灯
  fill(255, 60, 60);
  drawingContext.shadowColor = color(255, 100, 100);
  ellipse(-carWidth/2 + 5, carHeight/2 - 5, 10, 6);
  ellipse(carWidth/2 - 5, carHeight/2 - 5, 10, 6);
  
  drawingContext.shadowBlur = 0;
}

function drawCyberCar() {
  let carWidth = 50;
  let carHeight = 80;
  let pulse = sin(frameCount * 5) * 10;
  
  // 霓虹发光效果
  drawingContext.shadowBlur = 25;
  drawingContext.shadowColor = color(255, 0, 255, 150);
  
  // 车身
  fill(255, 0, 255);
  rect(-carWidth/2, -carHeight/2, carWidth, carHeight, 10);
  
  // 车身细节
  fill(200, 0, 255);
  rect(-carWidth/2 + 5, -carHeight/2 + 5, carWidth - 10, carHeight - 10, 8);
  
  // 能量核心
  fill(0, 255, 255);
  drawingContext.shadowColor = color(0, 255, 255, 150);
  ellipse(0, 0, 30 + pulse, 30 + pulse);
  fill(255, 255, 255);
  ellipse(0, 0, 15, 15);
  
  // 霓虹线条
  stroke(0, 255, 255);
  strokeWeight(3);
  drawingContext.shadowColor = color(0, 255, 255, 150);
  line(-carWidth/2 + 10, -carHeight/2 + 15, carWidth/2 - 10, -carHeight/2 + 15);
  line(-carWidth/2 + 10, carHeight/2 - 15, carWidth/2 - 10, carHeight/2 - 15);
  noStroke();
  
  // 悬浮车轮
  fill(0, 150, 255, 100);
  drawingContext.shadowColor = color(0, 150, 255, 100);
  ellipse(-carWidth/2 + 10, carHeight/2 - 15, 25, 8);
  ellipse(carWidth/2 - 10, carHeight/2 - 15, 25, 8);
  ellipse(-carWidth/2 + 10, -carHeight/2 + 15, 25, 8);
  ellipse(carWidth/2 - 10, -carHeight/2 + 15, 25, 8);
  
  drawingContext.shadowBlur = 0;
}

function moveCar() {
  let moveSpeed = gameMode === "cyber" ? 9 : 7;
  if (keyIsDown(LEFT_ARROW)) carX -= moveSpeed;
  if (keyIsDown(RIGHT_ARROW)) carX += moveSpeed;
  carX = constrain(carX, lanes[0], lanes[2]);
  
  // 车辆倾斜效果
  if (keyIsDown(LEFT_ARROW) && speed > 5) {
    rotate(-3);
  } else if (keyIsDown(RIGHT_ARROW) && speed > 5) {
    rotate(3);
  }
}

/* ======================
   敌车系统 - 增强
====================== */

function updateEnemyCars() {
  spawnTimer++;
  let rate = gameMode === "cyber" ? 45 : 70;

  if (spawnTimer > rate && speed > 0) {
    spawnEnemy();
    spawnTimer = 0;
  }

  for (let i = enemyCars.length - 1; i >= 0; i--) {
    let e = enemyCars[i];
    e.y += speed + e.spd;

    // AI 变道
    let chance = gameMode === "cyber" ? 0.03 : 0.01;
    if (!e.changing && random() < chance) {
      let dir = random([-1, 1]);
      let target = constrain(e.lane + dir, 0, lanes.length - 1);
      if (target !== e.lane) {
        e.targetLane = target;
        e.changing = true;
        e.progress = 0;
      }
    }

    if (e.changing) {
      e.progress += 0.06;
      e.x = lerp(lanes[e.lane], lanes[e.targetLane], e.progress);
      if (e.progress >= 1) {
        e.lane = e.targetLane;
        e.changing = false;
      }
    }

    drawEnemyCar(e);

    if (!invincible && collide(e)) {
      hp--;
      invincible = true;
      invincibleTimer = 60;
      createCollisionParticles(e.x, e.y);
      enemyCars.splice(i, 1);
      if (hp <= 0) gameState = "over";
    }

    if (e.y > height + 120) enemyCars.splice(i, 1);
  }
}

function spawnEnemy() {
  let lane = floor(random(lanes.length));
  let carType = random(['sedan', 'suv', 'sports']);
  let colors = gameMode === "cyber" ? [
    color(random(150,255), 0, 255),
    color(255, 0, random(150,255)),
    color(0, random(150,255), 255)
  ] : [
    color(40, 40, 220),
    color(60, 180, 75),
    color(220, 120, 40)
  ];
  
  enemyCars.push({
    lane,
    targetLane: lane,
    x: lanes[lane],
    y: -120,
    w: 50,
    h: 80,
    spd: gameMode === "cyber" ? random(2, 6) : random(0, 3),
    col: random(colors),
    type: carType,
    changing: false,
    progress: 0
  });
}

function drawEnemyCar(e) {
  push();
  translate(e.x, e.y);
  
  if (gameMode === "cyber") {
    // 霓虹敌车
    drawingContext.shadowBlur = 15;
    drawingContext.shadowColor = e.col;
    fill(e.col);
    rect(-e.w/2, -e.h/2, e.w, e.h, 8);
    
    // 霓虹细节
    fill(255, 255, 255, 100);
    rect(-e.w/2 + 5, -e.h/2 + 5, e.w - 10, 15, 3);
    
    drawingContext.shadowBlur = 0;
  } else {
    // 普通敌车
    fill(e.col);
    rect(-e.w/2, -e.h/2, e.w, e.h, 5, 5, 10, 10);
    
    // 车窗
    fill(60, 100, 160, 180);
    rect(-e.w/2 + 8, -e.h/2 + 10, e.w - 16, 20, 2);
    
    // 车灯
    fill(255, 255, 200);
    rect(-e.w/2 + 5, -e.h/2 + 5, 8, 4, 2);
    rect(e.w/2 - 13, -e.h/2 + 5, 8, 4, 2);
    
    // 车轮
    fill(20);
    ellipse(-e.w/2 + 10, e.h/2 - 15, 18, 18);
    ellipse(e.w/2 - 10, e.h/2 - 15, 18, 18);
  }
  
  pop();
}

/* ======================
   粒子效果
====================== */

function updateRoadEffects() {
  // 创建速度粒子
  if (speed > 5 && playState === "playing") {
    for(let i = 0; i < 2; i++) {
      roadParticles.push({
        x: carX + random(-20, 20),
        y: carY + 40,
        vx: random(-1, 1),
        vy: random(5, 10),
        size: random(2, 5),
        color: gameMode === "cyber" ? 
          color(0, 255, 255, 100) : 
          color(255, 255, 200, 100),
        life: 30
      });
    }
  }
  
  // 更新和绘制粒子
  for(let i = roadParticles.length - 1; i >= 0; i--) {
    let p = roadParticles[i];
    
    fill(p.color);
    noStroke();
    ellipse(p.x, p.y, p.size, p.size);
    
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    
    if(p.life <= 0) {
      roadParticles.splice(i, 1);
    }
  }
}

function createCollisionParticles(x, y) {
  for(let i = 0; i < 20; i++) {
    roadParticles.push({
      x: x,
      y: y,
      vx: random(-5, 5),
      vy: random(-5, 5),
      size: random(3, 8),
      color: color(255, 100, 100, 200),
      life: random(20, 40)
    });
  }
}

/* ======================
   彩蛋倒退动画
====================== */

function updateCyberTransition() {
  cyberTransition += 0.02;
  carY += 4;
  
  // 时间扭曲效果
  push();
  translate(width/2, height/2);
  scale(1 + sin(cyberTransition * 180) * 0.1);
  translate(-width/2, -height/2);
  
  // 扭曲的背景
  fill(0, 30);
  rect(0, 0, width, height);
  
  // 光晕效果
  for(let i = 0; i < 3; i++) {
    let alpha = map(sin(cyberTransition * 360 + i*120), -1, 1, 50, 150);
    fill(100 + i*50, 0, 255, alpha);
    noStroke();
    ellipse(carX, carY + i*20, 100 - i*30, 100 - i*30);
  }
  
  pop();
  
  if (cyberTransition >= 1) {
    gameMode = "cyber";
    playState = "playing";
    carY = height - 160;
  }
}

/* ======================
   碰撞检测和无敌状态
====================== */

function collide(e) {
  return abs(carX - e.x) < 40 && abs(carY - e.y) < 60;
}

function handleInvincible() {
  if (invincible) {
    invincibleTimer--;
    if (invincibleTimer <= 0) invincible = false;
  }
}

/* ======================
   用户界面
====================== */

function drawUI() {
  // 生命值
  push();
  drawingContext.shadowBlur = 10;
  drawingContext.shadowColor = color(0, 0, 0, 100);
  
  fill(gameMode === "cyber" ? color(0, 255, 255) : color(255, 60, 60));
  textSize(28);
  textFont('Arial Black');
  textAlign(LEFT, TOP);
  
  // 心形图标
  text("♥ " + hp, 30, 30);
  
  // 分数
  fill(gameMode === "cyber" ? color(255, 0, 255) : color(255, 200, 100));
  textAlign(RIGHT, TOP);
  text("SCORE: " + nf(score, 6), width - 30, 30);
  
  // 距离
  textAlign(RIGHT, TOP);
  text("DIST: " + nf(int(distance), 4) + "m", width - 30, 70);
  
  pop();
  
  // 速度表
  drawSpeedometer();
  
  // 模式显示
  if (gameMode === "cyber") {
    push();
    fill(0, 255, 255);
    textAlign(CENTER, TOP);
    textSize(24);
    drawingContext.shadowBlur = 15;
    drawingContext.shadowColor = color(0, 255, 255, 150);
    text("NEON MODE", width / 2, 30);
    pop();
  }
  
  // 准备状态提示
  if (playState === "ready") {
    push();
    fill(255, 255, 200, sin(frameCount * 5) * 100 + 155);
    textAlign(CENTER, CENTER);
    textSize(32);
    text("PRESS UP TO START", width / 2, height / 2);
    pop();
  }
}

function drawSpeedometer() {
  let gaugeX = 100;
  let gaugeY = height - 100;
  let radius = 60;
  
  push();
  translate(gaugeX, gaugeY);
  
  // 仪表盘背景
  fill(0, 0, 0, 150);
  stroke(gameMode === "cyber" ? color(0, 150, 255) : color(100, 100, 120));
  strokeWeight(2);
  ellipse(0, 0, radius * 2, radius * 2);
  
  // 刻度
  let maxSpeed = gameMode === "cyber" ? 200 : 120;
  for(let i = 0; i <= 240; i += 30) {
    let angle = map(i, 0, 240, -120, 60);
    let x1 = cos(angle) * radius;
    let y1 = sin(angle) * radius;
    let x2 = cos(angle) * (radius - 10);
    let y2 = sin(angle) * (radius - 10);
    
    stroke(gameMode === "cyber" ? color(0, 200, 255) : color(200, 200, 200));
    strokeWeight(2);
    line(x1, y1, x2, y2);
    
    // 数字标签
    push();
    let labelX = cos(angle) * (radius - 25);
    let labelY = sin(angle) * (radius - 25);
    translate(labelX, labelY);
    rotate(angle + 90);
    fill(gameMode === "cyber" ? color(0, 255, 255) : color(255, 255, 200));
    noStroke();
    textSize(12);
    textAlign(CENTER, CENTER);
    text(int(map(i, 0, 240, 0, maxSpeed)), 0, 0);
    pop();
  }
  
  // 指针
  let speedAngle = map(speedometer, 0, maxSpeed, -120, 60);
  rotate(speedAngle);
  stroke(gameMode === "cyber" ? color(255, 0, 255) : color(255, 50, 50));
  strokeWeight(3);
  line(0, 0, radius - 15, 0);
  
  // 中心点
  fill(gameMode === "cyber" ? color(255, 0, 255) : color(255, 100, 100));
  noStroke();
  ellipse(0, 0, 10, 10);
  
  pop();
  
  // 速度数字显示
  fill(gameMode === "cyber" ? color(0, 255, 255) : color(255, 255, 200));
  noStroke();
  textSize(24);
  textAlign(CENTER, CENTER);
  text(int(speedometer) + " km/h", gaugeX, gaugeY + radius + 30);
}

/* ======================
   游戏结束画面
====================== */

function drawGameOver() {
  // 渐暗背景
  fill(0, 0, 0, 200);
  rect(0, 0, width, height);
  
  // 游戏结束文字
  push();
  translate(width/2, height/2 - 50);
  
  // 发光效果
  drawingContext.shadowBlur = 30;
  drawingContext.shadowColor = color(255, 50, 50);
  
  fill(255, 100, 100);
  textAlign(CENTER, CENTER);
  textSize(48);
  textFont('Arial Black');
  text("GAME OVER", 0, 0);
  
  drawingContext.shadowBlur = 0;
  
  // 最终分数
  fill(255, 200, 100);
  textSize(36);
  text("SCORE: " + score, 0, 60);
  
  // 行驶距离
  textSize(28);
  text("DISTANCE: " + int(distance) + "m", 0, 110);
  
  // 重新开始提示
  fill(150, 200, 255);
  textSize(22);
  if (frameCount % 60 < 30) {
    text("Press R to Restart", 0, 180);
  }
  
  pop();
}