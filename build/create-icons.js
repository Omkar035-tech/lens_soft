const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

// Create a simple 16x16 icon
const canvas = createCanvas(16, 16);
const ctx = canvas.getContext('2d');

// Draw a purple circle (matches the app's theme)
ctx.fillStyle = '#667eea';
ctx.beginPath();
ctx.arc(8, 8, 6, 0, 2 * Math.PI);
ctx.fill();

// Save as PNG
const buffer = canvas.toBuffer('image/png');
fs.writeFileSync(path.join(__dirname, 'tray-icon.png'), buffer);
fs.writeFileSync(path.join(__dirname, 'icon.png'), buffer);

console.log('Placeholder icons created!');
