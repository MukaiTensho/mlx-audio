import fs from 'fs';
const design = fs.readFileSync('src/design.js', 'utf8').replace(/^export /gm, '');
const app = fs.readFileSync('src/app.js', 'utf8');
let t = fs.readFileSync('src/template.html', 'utf8');
t = t.replace('/*DESIGN*/', () => design).replace('/*APP*/', () => app);
fs.writeFileSync('index.html', t);
console.log('built', (t.length / 1024).toFixed(1), 'KB');
