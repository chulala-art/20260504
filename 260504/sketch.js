let capture;
let faceMesh;
let faces = [];
let stars = [];
let options = { maxFaces: 1, refineLandmarks: true, flipHorizontal: false };

// --- 點位定義 ---
const lipsInner = [409, 270, 269, 267, 0, 37, 39, 40, 185, 61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291];
const lipsOuter = [76, 77, 90, 180, 85, 16, 315, 404, 320, 307, 306, 408, 304, 303, 302, 11, 72, 73, 74, 184];

// 右眼 (編號 247 外圈, 246 內圈相關點位)
const eyeRightOuter = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
const eyeRightInner = [362, 382, 381, 380, 374, 373, 390, 249, 466, 388, 387, 386, 385, 384, 398, 362];

// 左眼 (對應編號)
const eyeLeftOuter = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466];
const eyeLeftInner = [7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 33];

// 臉部最外層輪廓
const faceOutline = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];

function preload() {
  faceMesh = ml5.faceMesh(options);
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  capture = createCapture(VIDEO);
  capture.size(640, 480);
  capture.hide();
  faceMesh.detectStart(capture, gotFaces);

  // 初始化星星位置
  for (let i = 0; i < 200; i++) {
    stars.push({
      x: random(width),
      y: random(height),
      size: random(1, 3),
      opacity: random(100, 255)
    });
  }
}

function gotFaces(results) {
  faces = results;
}

function draw() {
  // 1. 背景：外太空黑色背景 + 隨機星星
  background(0);
  drawStars();

  let targetW = width * 0.5;
  let targetH = height * 0.5;

  if (faces.length > 0) {
    let face = faces[0];

    push();
    translate(width / 2, height / 2);
    scale(-1, 1); // 鏡像

    // --- A. 製作臉部遮罩區域 ---
    // 我們先畫出攝影機影像，然後挖掉輪廓以外的部分
    // 技巧：先畫黑色背景在影像層，再用 erase 挖出臉部
    
    push();
    imageMode(CENTER);
    
    // 建立一個離屏遮罩效果
    // 這裡我們直接在主畫布操作：先畫影像，再處理輪廓外黑屏
    image(capture, 0, 0, targetW, targetH);
    
    // 移到影像左上角開始計算點位
    translate(-targetW / 2, -targetH / 2);

    // 遮罩邏輯：填滿影像範圍，但挖掉臉部輪廓
    fill(0);
    noStroke();
    beginShape();
    // 外部大框 (覆蓋整個影像區域)
    vertex(-10, -10);
    vertex(targetW + 10, -10);
    vertex(targetW + 10, targetH + 10);
    vertex(-10, targetH + 10);
    // 內部輪廓 (逆時針挖空)
    beginContour();
    for (let i = faceOutline.length - 1; i >= 0; i--) {
      let pt = face.keypoints[faceOutline[i]];
      let mx = map(pt.x, 0, capture.width, 0, targetW);
      let my = map(pt.y, 0, capture.height, 0, targetH);
      vertex(mx, my);
    }
    endContour();
    endShape(CLOSE);
    pop();

    // --- B. 繪製霓虹燈線條 ---
    push();
    translate(-targetW / 2, -targetH / 2);
    
    // 設定霓虹發光效果 (利用 Canvas Shadow)
    drawingContext.shadowBlur = 15;
    drawingContext.shadowColor = 'red';
    stroke(255, 0, 0);
    strokeWeight(1);
    noFill();

    // 繪製所有要求路徑
    drawPath(face, lipsInner, false, targetW, targetH);
    drawPath(face, lipsOuter, false, targetW, targetH);
    drawPath(face, eyeRightOuter, true, targetW, targetH);
    drawPath(face, eyeRightInner, true, targetW, targetH);
    drawPath(face, eyeLeftOuter, true, targetW, targetH);
    drawPath(face, eyeLeftInner, true, targetW, targetH);
    drawPath(face, faceOutline, true, targetW, targetH); // 最外層輪廓線
    pop();

    pop();
  } else {
    // 沒偵測到臉時顯示背景色
    background('#e7c6ff');
    drawStars();
  }
}

function drawStars() {
  noStroke();
  for (let s of stars) {
    fill(255, s.opacity);
    circle(s.x, s.y, s.size);
    // 讓星星微弱閃爍
    s.opacity += random(-5, 5);
  }
}

function drawPath(faceData, indices, isClosed, tw, th) {
  beginShape();
  for (let i = 0; i < indices.length; i++) {
    let pt = faceData.keypoints[indices[i]];
    if (pt) {
      let mx = map(pt.x, 0, capture.width, 0, tw);
      let my = map(pt.y, 0, capture.height, 0, th);
      vertex(mx, my);
    }
  }
  isClosed ? endShape(CLOSE) : endShape();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}