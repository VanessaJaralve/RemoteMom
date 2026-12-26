declare const __dirname: string;
declare function require(moduleName: 'fs'): {
  existsSync: (path: string) => boolean;
  readFileSync: (path: string, encoding: string) => string;
};
declare function require(moduleName: 'path'): {
  join: (...paths: string[]) => string;
};

const { existsSync, readFileSync } = require('fs');
const { join } = require('path');

const landingDir = join(__dirname, '..', 'landing');
const htmlPath = join(landingDir, 'index.html');
const betaHtmlPath = join(landingDir, 'beta', 'index.html');
const betaFeedbackHtmlPath = join(landingDir, 'beta-feedback', 'index.html');
const blackFridayHtmlPath = join(landingDir, 'black-friday', 'index.html');
const launchpadHtmlPath = join(landingDir, 'launchpad', 'index.html');
const launchpadDownloadHtmlPath = join(landingDir, 'launchpad', 'download', 'index.html');
const launchpadPdfPath = join(
  landingDir,
  'launchpad',
  'download',
  'remote-moms-work-fit-safety-starter-kit.pdf'
);
const cssPath = join(landingDir, 'styles.css');
const scriptPath = join(landingDir, 'waitlist.js');
const mockupPath = join(landingDir, 'remotemom-dashboard-mockup.png');

describe('RemoteMom landing page', () => {
  it('includes a focused waitlist page for niche validation', () => {
    expect(existsSync(htmlPath)).toBe(true);
    expect(existsSync(cssPath)).toBe(true);
    expect(existsSync(scriptPath)).toBe(true);
    expect(existsSync(mockupPath)).toBe(true);

    const html = readFileSync(htmlPath, 'utf8');

    expect(html).toContain('RemoteMom');
    expect(html).toContain('A calm daily command center for remote working moms.');
    expect(html).toContain('1-Tap Brain Dump');
    expect(html).toContain('Built for 2+ kids');
    expect(html).toContain('Founding Family: $29/year');
    expect(html).toContain('Lock in Founding Family ($29/yr)');
    expect(html).toContain('href="https://payhip.com/b/1r48K"');
    expect(html).toContain('Try RemoteMom Live (Free)');
    expect(html).toContain('href="/app/"');
    expect(existsSync(join(landingDir, 'app', 'index.html'))).toBe(true);
    expect(existsSync(join(landingDir, 'app', 'manifest.json'))).toBe(true);
    expect(html).toContain('Join the waitlist');
    expect(html).toContain('name="name"');
    expect(html).toContain('name="email"');
    expect(html).toContain('remotemom-dashboard-mockup.png');
  });

  it('includes validation survey fields for MVP demand signals', () => {
    const html = readFileSync(htmlPath, 'utf8');
    const script = readFileSync(scriptPath, 'utf8');

    expect(html).toContain('Help validate the MVP');
    expect(html).toContain('name="childrenCount"');
    expect(html).toContain('name="hardestArea"');
    expect(html).toContain('name="premiumFeature"');
    expect(html).toContain('name="priceComfort"');
    expect(html).toContain('name="interviewPermission"');
    expect(html).toContain('$39/year');
    expect(script).toContain('remotemom:validation-survey');
  });

  it('submits validation answers to a real collection endpoint', () => {
    const html = readFileSync(htmlPath, 'utf8');
    const script = readFileSync(scriptPath, 'utf8');

    expect(html).toContain('Your answers help decide what RemoteMom should become next.');
    expect(script).toContain('/api/validation');
    expect(script).toContain('fetch(validationEndpoint');
    expect(script).toContain('Saved as a backup on this device');
    expect(html).not.toContain('Real collection form for MVP validation');
    expect(script).not.toContain('Local mock survey for MVP validation');
  });

  it('submits waitlist signups to a real collection endpoint', () => {
    const html = readFileSync(htmlPath, 'utf8');
    const script = readFileSync(scriptPath, 'utf8');

    expect(html).toContain('Join the early list and I will send updates as RemoteMom takes shape.');
    expect(script).toContain('/api/waitlist');
    expect(script).toContain('fetch(waitlistEndpoint');
    expect(script).toContain('remotemom:waitlist');
    expect(script).toContain('Saved as a backup on this device');
    expect(html).not.toContain('Real waitlist collection');
    expect(html).not.toContain('Offline preview saves a local backup');
    expect(html).not.toContain('Focused MVP validation before payments.');
    expect(html).toContain('Built with care for remote working moms.');
    expect(script).not.toContain('Firebase');
    expect(script).not.toContain('Stripe');
  });

  it('includes plain-language privacy and beta feedback paths', () => {
    const html = readFileSync(htmlPath, 'utf8');

    expect(html).toContain('Privacy in plain language');
    expect(html).toContain('The mobile MVP keeps app data on your device.');
    expect(html).toContain('RemoteMom is an organization tool, not medical advice.');
    expect(html).toContain('Send beta feedback');
    expect(html).toContain('mailto:vanessa.jaralve@gmail.com');
  });

  it('includes a separate Android beta recruitment page without a public APK link', () => {
    expect(existsSync(betaHtmlPath)).toBe(true);

    const betaHtml = readFileSync(betaHtmlPath, 'utf8');
    const normalizedBetaHtml = betaHtml.replace(/\s+/g, ' ');

    expect(betaHtml).toContain('Help test RemoteMom for Android');
    expect(betaHtml).toContain('Join the Android beta interest list.');
    expect(betaHtml).toContain('How the Android invite works');
    expect(betaHtml).toContain('same Google account');
    expect(normalizedBetaHtml).toContain('the same Google account you used to accept the invitation');
    expect(normalizedBetaHtml).toContain('account may differ from the email address that received the invitation');
    expect(betaHtml).toContain('Firebase App Tester');
    expect(betaHtml).toContain('Firebase App Tester is optional.');
    expect(betaHtml).toContain('data-endpoint="/api/waitlist"');
    expect(betaHtml).toContain('../styles.css');
    expect(betaHtml).toContain('../waitlist.js');
    expect(betaHtml).toContain('../remotemom-dashboard-mockup.png');
    expect(betaHtml).toContain(
      'Was one child enough for this test, or would you need multiple children before using it weekly?'
    );
    expect(betaHtml).toContain('sharing with a partner or caregiver');
    expect(betaHtml).toContain('RemoteMom organizes medicine routines only.');
    expect(normalizedBetaHtml).toContain('not backed up to RemoteMom cloud storage');
    expect(betaHtml).not.toContain('RemoteMom-0.1.0-beta.apk');
    expect(betaHtml).not.toContain('expo.dev/artifacts');
  });

  it('includes a separate beta feedback survey page with private APK handling', () => {
    expect(existsSync(betaFeedbackHtmlPath)).toBe(true);

    const feedbackHtml = readFileSync(betaFeedbackHtmlPath, 'utf8');
    const css = readFileSync(cssPath, 'utf8');
    const script = readFileSync(scriptPath, 'utf8');

    expect(feedbackHtml).toContain('RemoteMom beta feedback');
    expect(css).toContain('#feedback-title');
    expect(css).toContain('font-size: clamp(56px, 7vw, 108px)');
    expect(feedbackHtml).toContain('data-beta-feedback-form');
    expect(feedbackHtml).toContain('data-endpoint="/api/beta-feedback"');
    expect(feedbackHtml).toContain('name="installedAndOpened"');
    expect(feedbackHtml).toContain('name="todayHelped"');
    expect(feedbackHtml).toContain('name="mostUsefulFeature"');
    expect(feedbackHtml).toContain('name="oneChildEnough"');
    expect(feedbackHtml).toContain('name="nextPriority"');
    expect(feedbackHtml).toContain('name="useAgainTomorrow"');
    expect(feedbackHtml).toContain('Do not enter private medicine details.');
    expect(feedbackHtml).not.toContain('RemoteMom-0.1.0-beta.apk');
    expect(feedbackHtml).not.toContain('expo.dev/artifacts');
    expect(script).toContain('remotemom:beta-feedback');
    expect(script).toContain('data-beta-feedback-form');
    expect(script).toContain('/api/beta-feedback');
  });

  it('includes a separate Black Friday early-access beta page without payment collection', () => {
    expect(existsSync(blackFridayHtmlPath)).toBe(true);

    const campaignHtml = readFileSync(blackFridayHtmlPath, 'utf8');
    const css = readFileSync(cssPath, 'utf8');
    const script = readFileSync(scriptPath, 'utf8');

    expect(campaignHtml).toContain('Black Friday Early Access');
    expect(campaignHtml).toContain('early-access beta');
    expect(campaignHtml).toContain('founding mom benefits');
    expect(campaignHtml).toContain('not a full public launch yet');
    expect(campaignHtml).toContain('data-black-friday-form');
    expect(campaignHtml).toContain('data-endpoint="/api/black-friday"');
    expect(campaignHtml).toContain('name="androidPhone"');
    expect(campaignHtml).toContain('name="childrenCount"');
    expect(campaignHtml).toContain('name="biggestStruggle"');
    expect(campaignHtml).toContain('name="betaInterest"');
    expect(campaignHtml).toContain('RemoteMom organizes medicine routines only.');
    expect(campaignHtml).toContain('does not provide medical advice');
    expect(campaignHtml).not.toContain('Stripe');
    expect(campaignHtml).not.toContain('Buy now');
    expect(css).toContain('.campaign-hero');
    expect(script).toContain('remotemom:black-friday-early-access');
    expect(script).toContain('data-black-friday-form');
    expect(script).toContain('/api/black-friday');
  });

  it('includes a dedicated global Launchpad starter-kit funnel', () => {
    expect(existsSync(launchpadHtmlPath)).toBe(true);
    expect(existsSync(launchpadDownloadHtmlPath)).toBe(true);
    expect(existsSync(launchpadPdfPath)).toBe(true);

    const launchpadHtml = readFileSync(launchpadHtmlPath, 'utf8');
    const downloadHtml = readFileSync(launchpadDownloadHtmlPath, 'utf8');
    const script = readFileSync(scriptPath, 'utf8');

    expect(launchpadHtml).toContain(
      '<h1 id="launchpad-title">Remote work<br>that fits <em>real life.</em></h1>'
    );
    expect(launchpadHtml).toContain("Remote Mom's Work Fit and Safety Starter Kit");
    expect(launchpadHtml).toContain('working mothers and career-returning moms');
    expect(launchpadHtml).not.toContain('Pinay Mom');
    expect(launchpadHtml).not.toContain('for the Philippines');
    expect(launchpadHtml).not.toContain('Filipino mothers');
    expect(launchpadHtml).toContain('data-launchpad-form');
    expect(launchpadHtml).toContain('data-endpoint="/api/launchpad-lead"');
    expect(launchpadHtml).toContain('name="name"');
    expect(launchpadHtml).toContain('name="email"');
    expect(launchpadHtml).toContain('name="currentStage"');
    expect(launchpadHtml).toContain('value="looking-for-remote-work"');
    expect(launchpadHtml).toContain('value="returning-after-career-break"');
    expect(launchpadHtml).toContain('value="already-working-remotely"');
    expect(launchpadHtml).toContain('value="exploring-both"');
    expect(launchpadHtml).toContain('name="biggestChallenge"');
    expect(launchpadHtml).toContain("I'm already working remotely");
    expect(launchpadHtml).toContain('Look at boundaries that support your day.');
    expect(launchpadHtml).toContain('Boundaries, routines, and a seven-day action plan');
    expect(launchpadHtml).toContain(
      'does not guarantee employment, income, flexibility, or that a listing is safe'
    );
    expect(downloadHtml).toContain('Download your starter kit');
    expect(downloadHtml).toContain('remote-moms-work-fit-safety-starter-kit.pdf');
    expect(downloadHtml).toContain('Start with the path that matches your next goal');
    expect(downloadHtml).toContain('https://www.facebook.com/VanJaralve');
    expect(downloadHtml).toContain('https://www.instagram.com/vdjaralve/');
    expect(downloadHtml).toContain('/beta/');
    expect(script).toContain('remotemom:launchpad-leads');
    expect(script).toContain('data-launchpad-form');
    expect(script).toContain('/api/launchpad-lead');
    expect(script).toContain('utm_source');
    expect(script).toContain('utm_medium');
    expect(script).toContain('utm_campaign');
    expect(script).toContain("formData.get('currentStage')");
    expect(script).toContain("window.location.assign('./download/')");
  });

  it('displays optional Etsy Share & Save storefront and eBook links on the Launchpad pages', () => {
    const launchpadHtml = readFileSync(launchpadHtmlPath, 'utf8');
    const downloadHtml = readFileSync(launchpadDownloadHtmlPath, 'utf8');
    const designCss = readFileSync(join(landingDir, 'launchpad', 'design.css'), 'utf8');

    const shopUrl = 'https://remotemomslaunchpad.etsy.com';
    const book1Url =
      'https://remotemomslaunchpad.etsy.com/listing/4626640883/the-remote-moms-launchpad-ebook-free';
    const book2Url =
      'https://remotemomslaunchpad.etsy.com/listing/4626642343/the-high-value-hybrid-ebook-skills';

    expect(launchpadHtml).toContain('href="#guides"');
    expect(launchpadHtml).toContain('id="guides"');
    expect(launchpadHtml).toContain(`href="${shopUrl}"`);
    expect(launchpadHtml).toContain(`href="${book1Url}"`);
    expect(launchpadHtml).toContain(`href="${book2Url}"`);
    expect(launchpadHtml).toContain('The Remote Mom’s Launchpad');
    expect(launchpadHtml).toContain('The High-Value Hybrid');
    expect(launchpadHtml).toContain('rel="noopener noreferrer"');
    expect(launchpadHtml).toContain(
      'Educational guides do not guarantee employment, income, or flexible hours.'
    );
    expect(launchpadHtml).not.toContain('25% off through December 20, 2026');

    expect(downloadHtml).toContain('id="etsy-guides"');
    expect(downloadHtml).toContain(`href="${shopUrl}"`);
    expect(downloadHtml).toContain(`href="${book1Url}"`);
    expect(downloadHtml).toContain(`href="${book2Url}"`);
    expect(downloadHtml).toContain('Your Starter Kit stands on its own.');
    expect(downloadHtml).not.toContain('25% off through December 20, 2026');

    expect(designCss).toContain('.guides-grid');
    expect(designCss).toContain('.guides-shop');
    expect(designCss).toContain('.guides-sale-note');
  });

  it('adds a Launchpad Blog tab with four Brand-Guide articles and scheduled-date support', () => {
    const launchpadHtml = readFileSync(launchpadHtmlPath, 'utf8');
    const downloadHtml = readFileSync(launchpadDownloadHtmlPath, 'utf8');
    const blogHtmlPath = join(landingDir, 'launchpad', 'blog', 'index.html');
    const blogJsPath = join(landingDir, 'launchpad', 'blog', 'blog.js');
    const designCss = readFileSync(join(landingDir, 'launchpad', 'design.css'), 'utf8');

    expect(existsSync(blogHtmlPath)).toBe(true);
    expect(existsSync(blogJsPath)).toBe(true);
    expect(existsSync(join(landingDir, 'launchpad', 'blog', 'assets', 'blog-w1-header.png'))).toBe(true);
    expect(existsSync(join(landingDir, 'launchpad', 'blog', 'assets', 'blog-w2-header.png'))).toBe(true);
    expect(existsSync(join(landingDir, 'launchpad', 'blog', 'assets', 'blog-w3-header.png'))).toBe(true);
    expect(existsSync(join(landingDir, 'launchpad', 'blog', 'assets', 'blog-w4-header.png'))).toBe(true);

    expect(launchpadHtml).toContain('class="nav-blog" href="blog/"');
    expect(downloadHtml).toContain('href="../blog/"');

    const blogHtml = readFileSync(blogHtmlPath, 'utf8');
    const blogJs = readFileSync(blogJsPath, 'utf8');

    expect(blogHtml).toContain('id="remote-vs-flexible"');
    expect(blogHtml).toContain('id="time-blocking-non-linear-days"');
    expect(blogHtml).toContain('id="honest-skills-evidence"');
    expect(blogHtml).toContain('id="work-home-transitions"');
    expect(blogHtml).toContain('data-blog-filter="work"');
    expect(blogHtml).toContain('data-blog-filter="life"');
    expect(blogHtml).toContain('data-publish-date=');
    expect(blogHtml).toContain('utm_source=launchpad_blog');
    expect(blogHtml).toContain('Does not guarantee employment, income, or flexible working hours.');
    expect(blogJs).toContain('Asia/Manila');
    expect(blogJs).toContain('data-publish-date');
    expect(designCss).toContain('.blog-hero');
    expect(designCss).toContain('.nav-blog');
  });
});
