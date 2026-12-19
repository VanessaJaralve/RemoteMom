const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const outDir = path.join(rootDir, 'landing', 'app');

fs.rmSync(outDir, { recursive: true, force: true });

execSync('npx expo export --platform web --output-dir landing/app', {
  cwd: rootDir,
  stdio: 'inherit'
});

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#1F2D50"/>
  <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="290" font-weight="800">R</text>
</svg>
`;

fs.writeFileSync(path.join(outDir, 'icon.svg'), iconSvg, 'utf8');

const manifest = {
  name: 'RemoteMom — Daily Command Center',
  short_name: 'RemoteMom',
  description:
    'Manage the day without carrying it all in your head: 1-Tap Brain Dump, Multi-Child schedules, groceries, and medicine routines.',
  start_url: '/app/',
  scope: '/app/',
  display: 'standalone',
  background_color: '#F7F4EF',
  theme_color: '#1F2D50',
  icons: [
    {
      src: '/app/icon.svg',
      sizes: 'any',
      type: 'image/svg+xml',
      purpose: 'any maskable'
    }
  ]
};

fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

const indexPath = path.join(outDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// Ensure exported absolute asset paths resolve cleanly under /app/
html = html.replace(/(src|href)="\/_expo\//g, '$1="/app/_expo/');
html = html.replace(/(src|href)="\/assets\//g, '$1="/app/assets/');
html = html.replace(/<title>.*?<\/title>/, '<title>RemoteMom — Daily Command Center</title>');

const pwaTags = [
  '<link rel="manifest" href="/app/manifest.json" />',
  '<link rel="icon" href="/app/icon.svg" type="image/svg+xml" />',
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '<meta name="apple-mobile-web-app-title" content="RemoteMom" />'
].join('\n    ');

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `    ${pwaTags}\n  </head>`);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('RemoteMom PWA exported cleanly to landing/app/');
