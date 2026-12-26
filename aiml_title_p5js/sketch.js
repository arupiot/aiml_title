/*
 * AIML network particles text (p5.js port)
 * Original Processing sketch: 2017 francesco.anselmo@arup.com
 */

// Global variables
const particles = [];
const pixelSteps = 6; // Amount of pixels to skip
let drawAsPoints = false;
const words = [
  "ARTIFICIAL INTELLIGENCE",
  "    ",
  "Enabling machines to learn",
  "    ",
];
let wordIndex = 0;
let bgColor;
const fontName = "Titillium Web";

let lastWordTime = 0;
const wait = [32000, 10000, 32000, 10000];
const spring = 0.0000001;
let initialized = false;

class Particle {
  constructor() {
    this.pos = createVector(0, 0);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.target = createVector(0, 0);

    this.closeEnoughTarget = 50;
    this.maxSpeed = 10.0;
    this.maxForce = 0.5;
    this.particleSize = 2;
    this.isKilled = false;

    this.startColor = color(0);
    this.targetColor = color(0);
    this.colorWeight = 0;
    this.colorBlendRate = 0.025;
  }

  move() {
    // Check if particle is close enough to its target to slow down
    let proximityMult = 1.0;
    const distance = dist(
      this.pos.x,
      this.pos.y,
      this.target.x,
      this.target.y
    );
    if (distance < this.closeEnoughTarget) {
      proximityMult = distance / this.closeEnoughTarget;
    }

    // Add force towards target
    const towardsTarget = p5.Vector.sub(this.target, this.pos);
    towardsTarget.normalize();
    towardsTarget.mult(this.maxSpeed * proximityMult);

    const steer = p5.Vector.sub(towardsTarget, this.vel);
    steer.normalize();
    steer.mult(this.maxForce);
    this.acc.add(steer);

    // Move particle
    this.vel.add(this.acc);
    this.pos.add(this.vel);
    this.acc.mult(0);
  }

  draw() {
    // Draw particle
    const currentColor = lerpColor(
      this.startColor,
      this.targetColor,
      this.colorWeight
    );
    if (drawAsPoints) {
      stroke(currentColor);
      point(this.pos.x, this.pos.y);
    } else {
      noStroke();
      fill(currentColor);
      ellipse(this.pos.x, this.pos.y, this.particleSize, this.particleSize);
    }

    // Blend towards its target color
    if (this.colorWeight < 1.0) {
      this.colorWeight = min(this.colorWeight + this.colorBlendRate, 1.0);
    }
  }

  kill() {
    if (!this.isKilled) {
      // Set its target outside the scene
      const randomPos = generateRandomPos(
        width / 2,
        height / 2,
        (width + height) / 2
      );
      this.target.x = randomPos.x;
      this.target.y = randomPos.y;

      // Begin blending its color to black
      this.startColor = lerpColor(
        this.startColor,
        this.targetColor,
        this.colorWeight
      );
      this.targetColor = color(0);
      this.colorWeight = 0;

      this.isKilled = true;
    }
  }
}

// Picks a random position from a point's radius
function generateRandomPos(x, y, mag) {
  const randomDir = createVector(random(0, width), random(0, height));
  const pos = createVector(x, y);
  pos.sub(randomDir);
  pos.normalize();
  pos.mult(mag);
  pos.add(x, y);
  return pos;
}

// Makes all particles draw the next word
function nextWord(word) {
  // Draw word in offscreen graphics buffer
  const pg = createGraphics(width, height);
  pg.pixelDensity(1);
  pg.clear();
  pg.fill(255);
  const fontSize = min(100, max(28, floor(width / 14)));
  pg.textSize(fontSize);
  pg.textAlign(CENTER, CENTER);
  pg.textFont(fontName);
  pg.text(word, width / 2, height / 2);
  pg.loadPixels();

  const newColor = color(255, 255, 255);
  const particleCount = particles.length;
  let particleIndex = 0;

  // Collect non-blank pixel indexes at pixelSteps intervals
  const coordsIndexes = [];
  const totalPixels = width * height;
  for (let i = 0; i < totalPixels; i += pixelSteps) {
    if (pg.pixels[i * 4 + 3] > 0) {
      coordsIndexes.push(i);
    }
  }
  pg.remove();

  // Fisher-Yates shuffle for fluid motion
  for (let i = coordsIndexes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = coordsIndexes[i];
    coordsIndexes[i] = coordsIndexes[j];
    coordsIndexes[j] = tmp;
  }

  for (let i = 0; i < coordsIndexes.length; i++) {
    const coordIndex = coordsIndexes[i];
    const x = coordIndex % width;
    const y = Math.floor(coordIndex / width);

    let newParticle;

    if (particleIndex < particleCount) {
      // Reuse a particle that is already on the screen
      newParticle = particles[particleIndex];
      newParticle.isKilled = false;
      particleIndex += 1;
    } else {
      // Create a new particle
      newParticle = new Particle();

      const randomPos = generateRandomPos(
        width / 2,
        height / 2,
        (width + height) / 2
      );
      newParticle.pos.x = randomPos.x;
      newParticle.pos.y = randomPos.y;

      newParticle.maxSpeed = random(2.0, 5.0);
      newParticle.maxForce = newParticle.maxSpeed * 0.05;
      newParticle.particleSize = random(3, 6);
      newParticle.colorBlendRate = 0.002;

      particles.push(newParticle);
    }

    // Blend from black to target color
    newParticle.startColor = color(0);
    newParticle.targetColor = newColor;
    newParticle.colorWeight = 0;

    // Assign the particle's new target to seek
    newParticle.target.x = x;
    newParticle.target.y = y;
  }

  // Kill off any leftover particles
  if (particleIndex < particleCount) {
    for (let i = particleIndex; i < particleCount; i++) {
      particles[i].kill();
    }
  }
}

function springTo(p1, p2) {
  const dx = p2.pos.x - p1.pos.x;
  const dy = p2.pos.y - p1.pos.y;
  const distSq = dx * dx + dy * dy;

  if (distSq < 400 && distSq > 25) {
    const d = Math.sqrt(distSq);
    const ax = dx * spring;
    const ay = dy * spring;
    const alpha = 50 + (d / 100) * 200;

    p1.vel.x += ax;
    p1.vel.y += ay;
    p2.vel.x -= ax;
    p2.vel.y -= ay;

    stroke(alpha);
    line(p1.pos.x, p1.pos.y, p2.pos.x, p2.pos.y);
  }
}

function setup() {
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.elt.oncontextmenu = () => false;
  bgColor = color(0);
  background(0);

  const startSketch = () => {
    if (initialized) return;
    initialized = true;
    nextWord(words[wordIndex]);
    lastWordTime = millis();
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(startSketch);
  } else {
    startSketch();
  }
}

function draw() {
  // Background
  fill(bgColor);
  noStroke();
  rect(0, 0, width * 2, height * 2);

  if (!initialized) return;

  const springLimit = Math.floor((particles.length - 1) / 5);

  for (let x = particles.length - 1; x >= 0; x--) {
    const particle = particles[x];
    particle.move();

    for (let y = springLimit; y >= 0; y--) {
      springTo(particle, particles[y]);
    }

    particle.draw();

    // Remove any dead pixels out of bounds
    if (particle.isKilled) {
      if (
        particle.pos.x < 0 ||
        particle.pos.x > width ||
        particle.pos.y < 0 ||
        particle.pos.y > height
      ) {
        particles.splice(x, 1);
      }
    }
  }

  // Advance to next word after the configured wait interval
  if (millis() - lastWordTime >= wait[wordIndex]) {
    wordIndex = (wordIndex + 1) % words.length;
    nextWord(words[wordIndex]);
    lastWordTime = millis();
  }
}

// Show next word on left click
function mousePressed() {
  if (!initialized) return;
  if (mouseButton === LEFT) {
    wordIndex = (wordIndex + 1) % words.length;
    nextWord(words[wordIndex]);
    lastWordTime = millis();
  }
}

// Kill particles in range on right-click drag
function mouseDragged() {
  if (!initialized) return;
  if (mouseButton === RIGHT) {
    for (const particle of particles) {
      if (dist(particle.pos.x, particle.pos.y, mouseX, mouseY) < 50) {
        particle.kill();
      }
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  background(0);
  if (initialized) {
    nextWord(words[wordIndex]);
  }
}
