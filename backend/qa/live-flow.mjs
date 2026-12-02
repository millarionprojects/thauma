import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import {certificate, audio, prepareVideo, approveVideo, playApprovedVideo} from './approved-flow.mjs';

const config = await readFile(new URL('../../assets/sharing-config.js', import.meta.url), 'utf8');
const match = /export const API_BASE = ['"]([^'"]*)['"]/.exec(config);
if (!match?.[1]) {
  console.log('SKIP: live sharing is not configured');
  process.exit(0);
}
const site = 'https://millarionprojects.github.io/thauma/';
const revision = process.env.GITHUB_SHA || Date.now().toString();
const entryFiles = await Promise.all([
  'index.html', 'open.html', 'assets/open-bootstrap.js', 'assets/sharing-config.js', 'assets/gift-api.js',
  'assets/sender-review.js', 'assets/render-gift-video.js', 'assets/approved-player.js'
].map(async path => {
  const source = await readFile(new URL('../../' + path, import.meta.url), 'utf8');
  return [path, source.replaceAll('\r\n', '\n')];
}));
let ready = false;
for (let attempt = 0; attempt < 24; attempt++) {
  try {
    const matches = await Promise.all(entryFiles.map(async ([path, expected]) => {
      const url = new URL(path, site);
      url.searchParams.set('revision', revision);
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      return response.ok && await response.text() === expected;
    }));
    const config = await fetch(match[1] + '/api/config', {cache:'no-store',signal:AbortSignal.timeout(10000)});
    if (matches.every(Boolean) && config.ok && (await config.json()).videoSharing === true) { ready = true; break; }
  } catch {}
  await new Promise(resolve => setTimeout(resolve, 5000));
}
assert.ok(ready, 'The approved-video frontend and backend have not both become available');
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const senderContext = await browser.newContext();
  const sender = await senderContext.newPage();
  sender.on('pageerror', error => errors.push(error.message));
  await sender.goto(site + 'preview-7f3a9c/?revision=' + revision);
  await sender.waitForURL(url => !url.pathname.includes('/preview-7f3a9c/'));
  await sender.locator('#recordingMode').waitFor();
  await sender.locator('#giftFile').setInputFiles({ name: 'check.png', mimeType: 'image/png', buffer: certificate });
  await sender.locator('#audioFile').setInputFiles({ name: 'check.wav', mimeType: 'audio/wav', buffer: audio });
  await sender.locator('#giftTitle').fill('Проверка отправки Таумы');
  await sender.locator('#giftMessage').fill('Подарок с сертификатом и аудио');
  const hash = await prepareVideo(sender);
  const link = await approveVideo(sender);
  const recipientContext = await browser.newContext({
    viewport: {width:390, height:844}, isMobile:true, hasTouch:true
  });
  const recipient = await recipientContext.newPage();
  recipient.on('pageerror', error => errors.push(error.message));
  await playApprovedVideo(recipient, link, hash);
  assert.deepEqual(errors, []);
  console.log('PASS: public sender approves a video; an independent mobile browser plays the same file and downloads the original certificate');
} finally {
  await browser.close();
}
