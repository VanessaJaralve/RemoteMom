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

// Brand Guide v1.0 secondary monogram tile: Forest Green (#173D32) with Warm Cream (#F6EBDD)
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#173D32"/>
  <rect x="34" y="34" width="444" height="444" rx="84" fill="none" stroke="#A9C0A8" stroke-opacity="0.45" stroke-width="6"/>
  <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#F6EBDD" font-family="'Josefin Sans', Arial, sans-serif" font-size="214" font-weight="600" letter-spacing="10">RM</text>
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
  background_color: '#F6EBDD',
  theme_color: '#173D32',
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

const brandFontsStyle = `<style id="remotemom-brand-guide">
      @font-face {
        font-family: 'Allura';
        font-style: normal;
        font-weight: 400;
        font-display: swap;
        src: url('/launchpad/assets/Allura.ttf') format('truetype');
      }
      @font-face {
        font-family: 'Josefin Sans';
        font-style: normal;
        font-weight: 100 700;
        font-display: swap;
        src: url('/launchpad/assets/JosefinSans.ttf') format('truetype');
      }
      @font-face {
        font-family: 'Source Sans 3';
        font-style: normal;
        font-weight: 200 900;
        font-display: swap;
        src: url('/launchpad/assets/SourceSans3.ttf') format('truetype');
      }
      html, body {
        background-color: #F6EBDD;
        color: #17221D;
        font-family: 'Source Sans 3', Arial, -apple-system, BlinkMacSystemFont, sans-serif;
      }
    </style>`;

const pwaTags = [
  '<meta name="theme-color" content="#173D32" />',
  '<link rel="manifest" href="/app/manifest.json" />',
  '<link rel="icon" href="/app/icon.svg" type="image/svg+xml" />',
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '<meta name="apple-mobile-web-app-title" content="RemoteMom" />',
  brandFontsStyle
].join('\n    ');

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `    ${pwaTags}\n  </head>`);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('RemoteMom PWA exported cleanly to landing/app/');
