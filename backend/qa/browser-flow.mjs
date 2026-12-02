import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import {fileURLToPath} from 'node:url';
import { chromium } from 'playwright';
import worker from '../worker.mjs';
import {certificate, audio, prepareVideo, approveVideo, playApprovedVideo} from './approved-flow.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const objects = new Map();
const env = {
  GIFT_TTL_DAYS: '30',
  GIFTS_UPLOAD_LIMIT: { limit: async () => ({ success: true }) },
  GIFTS: {
    async put(key, body, options) {
      const bytes = new Uint8Array(await new Response(body).arrayBuffer());
      if (options?.onlyIf?.get('If-None-Match') === '*' && objects.has(key)) return null;
      objects.set(key, bytes);
      return {size:bytes.length};
    },
    async get(key, options) {
      const bytes = objects.get(key);
      if (!bytes) return null;
      const range = options?.range;
      return {body:range ? bytes.slice(range.offset, range.offset + range.length) : bytes.slice(),
        json:async () => JSON.parse(new TextDecoder().decode(bytes))};
    },
    async delete(keys) { for (const key of [].concat(keys)) objects.delete(key); }
  }
};
let cloud = true;
let base;
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, base);
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      const request = new Request(url, {
        method: req.method, headers: req.headers,
        ...(['GET', 'HEAD'].includes(req.method) ? {} : { body })
      });
      const response = await worker.fetch(request, env);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (url.pathname === '/assets/sharing-config.js') {
      res.setHeader('Content-Type', 'text/javascript');
      res.end('export const API_BASE = ' + JSON.stringify(cloud ? base : '') + ';');
      return;
    }
    const path = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
    if (!path.startsWith(root + sep)) { res.writeHead(403); res.end(); return; }
    const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4' };
    const content = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' });
    res.end(content);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
base = 'http://127.0.0.1:' + server.address().port;
env.ALLOWED_ORIGINS = base;

const browser = await chromium.launch({ channel:'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const pageErrors = [];
async function fillForm(page) {
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(base);
  await page.waitForFunction(() => document.querySelector('#fileStatus').textContent.length && window.MagixDB);
  await page.locator('#giftFile').setInputFiles({ name: 'certificate.png', mimeType: 'image/png', buffer: certificate });
  await page.locator('#audioFile').setInputFiles({ name: 'greeting.wav', mimeType: 'audio/wav', buffer: audio });
  await page.locator('#giftTitle').fill('Подарок для тебя');
  await page.locator('#giftMessage').fill('С днём рождения!');
}
try {
  const sender = await browser.newContext();
  const senderPage = await sender.newPage();
  await fillForm(senderPage);
  const hash = await prepareVideo(senderPage);
  assert.equal(objects.size, 0, 'Preparation unexpectedly published the gift');
  const source = await senderPage.locator('#senderVideo').getAttribute('src');
  await senderPage.route('**/api/gifts', route => route.abort('internetdisconnected'));
  await senderPage.locator('#approveVideo').click();
  await senderPage.getByRole('button', {name:'Повторить отправку'}).waitFor();
  assert.equal(await senderPage.locator('#senderVideo').getAttribute('src'), source);
  assert.equal(await senderPage.locator('#downloadSenderVideo').getAttribute('href'), source);
  assert.equal(await senderPage.locator('.share-url').getAttribute('href'), null);
  assert.equal(objects.size, 0);
  await senderPage.unroute('**/api/gifts');
  const link = await approveVideo(senderPage);
  assert.equal(await senderPage.getByRole('button', { name: 'Отправить подарок', exact: true }).count(), 1);
  const recipient = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce'
  });
  const recipientPage = await recipient.newPage();
  recipientPage.on('pageerror', error => pageErrors.push(error.message));
  await playApprovedVideo(recipientPage, link, hash);
  await senderPage.locator('#giftTitle').fill('Изменённый подарок');
  assert.equal(await senderPage.locator('.share-url').isVisible(), false);
  assert.equal(await senderPage.locator('.share-url').getAttribute('href'), null);
  assert.equal(await senderPage.locator('#senderVideo').getAttribute('src'), null);
  console.log('PASS: retry preserves the approved video; the recipient plays the exact file; edits invalidate the link');


  // The old preview URL must use the current app, and its IndexedDB gift must
  // remain accessible on this same origin before explicit publication.
  const legacyId = await senderPage.evaluate(async ({certificate, audio}) => {
    const id = crypto.randomUUID();
    await window.MagixDB.put({
      id, title: 'Старый подарок', amount: '', message: 'Сохранённое поздравление',
      design: 'envelope-copper', theme: 'light', lang: 'ru', createdAt: Date.now(),
      file: { name: 'legacy.png', type: 'image/png', blob: new Blob([new Uint8Array(certificate)], {type:'image/png'}) },
      audio: { name: 'legacy.wav', type: 'audio/wav', blob: new Blob([new Uint8Array(audio)], {type:'audio/wav'}) }
    });
    return id;
  }, {certificate: [...certificate], audio: [...audio]});
  const legacyPage = await sender.newPage();
  await legacyPage.goto(base + '/preview-7f3a9c/open.html?id=' + legacyId);
  await legacyPage.getByRole('button', {name:'Получить ссылку для отправки', exact:true}).waitFor();
  assert.equal(new URL(legacyPage.url()).pathname, '/open.html');
  assert.equal(new URL(legacyPage.url()).searchParams.get('id'), legacyId);
  assert.match(await legacyPage.locator('.local-gift-sharing').innerText(), /не откроется у получателя/);

  const missingLegacy = await recipient.newPage();
  await missingLegacy.goto(base + '/preview-7f3a9c/open.html?id=' + legacyId);
  await missingLegacy.locator('.error-panel').waitFor();
  assert.match(await missingLegacy.locator('.error-panel').innerText(), /браузере отправителя/);

  await legacyPage.route('**/api/gifts', route => route.abort('internetdisconnected'));
  await legacyPage.getByRole('button', {name:'Получить ссылку для отправки', exact:true}).click();
  await legacyPage.waitForFunction(() => !document.querySelector('.local-gift-sharing button').disabled);
  assert.equal(new URL(legacyPage.url()).searchParams.get('id'), legacyId);
  assert.equal(await legacyPage.evaluate(async id => !!await window.MagixDB.get(id), legacyId), true);
  await legacyPage.unroute('**/api/gifts');
  await legacyPage.getByRole('button', {name:'Получить ссылку для отправки', exact:true}).click();
  await legacyPage.locator('.local-gift-link').waitFor();
  const migratedLink = await legacyPage.locator('.local-gift-link').inputValue();
  assert.match(new URL(migratedLink).searchParams.get('id'), /^[a-f0-9]{64}$/);
  assert.equal(legacyPage.url(), migratedLink);
  const migratedRecipient = await recipient.newPage();
  await migratedRecipient.goto(migratedLink);
  await migratedRecipient.waitForFunction(() => document.querySelector('#openButton')?.disabled === false);
  await migratedRecipient.locator('#openButton').click();
  await migratedRecipient.waitForFunction(() => document.querySelector('#giftStage').dataset.state === 'revealed');
  assert.equal(await migratedRecipient.locator('#giftMessage').innerText(), 'Сохранённое поздравление');
  const migratedBytes = await migratedRecipient.evaluate(async () => ({
    file: [...new Uint8Array(await (await fetch(document.querySelector('#downloadCertificate').href)).arrayBuffer())],
    audio: [...new Uint8Array(await (await fetch(document.querySelector('#giftAudio').src)).arrayBuffer())]
  }));
  assert.deepEqual(Buffer.from(migratedBytes.file), certificate);
  assert.deepEqual(Buffer.from(migratedBytes.audio), audio);
  console.log('PASS: old preview redirects, local gift publication retries safely, independent recipient gets identical certificate and audio');

  await legacyPage.goto(base + '/preview-7f3a9c/index.html#createStart');
  await legacyPage.waitForURL(base + '/index.html#createStart');
  await legacyPage.locator('#recordingMode').waitFor();
  await legacyPage.evaluate(() => {
    window.captureRequests = [];
    window.recorderOptions = [];
    window.captureEvents = [];
    const nativeCapture = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = constraints => {
      window.captureRequests.push(structuredClone(constraints));
      return nativeCapture(constraints).then(stream => {
        window.captureEvents.push({settings:stream.getAudioTracks().map(track=>track.getSettings())});
        return stream;
      });
    };
    const Recorder = window.MediaRecorder;
    window.MediaRecorder = class extends Recorder {
      constructor(stream, options) {
        window.recorderOptions.push(structuredClone(options));
        super(stream, options);
        this.addEventListener("dataavailable", event=>window.captureEvents.push({dataSize:event.data.size,type:event.data.type}));
        this.addEventListener("error", event=>window.captureEvents.push({error:event.error?.message,name:event.error?.name}));
        this.addEventListener("stop", ()=>window.captureEvents.push({stopped:true}));
      }
    };
  });
  for (const mode of ['music', 'voice']) {
    await legacyPage.locator('#recordingMode').selectOption(mode);
    await legacyPage.locator('#recordAudio').click();
    await legacyPage.waitForFunction(() => document.querySelector('#recordAudio').textContent === 'Остановить запись');
    assert.equal(await legacyPage.locator('#recordingMode').isDisabled(), true);
    await legacyPage.waitForTimeout(1200);
    await legacyPage.locator('#recordAudio').click();
    try {
      await legacyPage.waitForFunction(() => !document.querySelector('#recordingMode').disabled && !!document.querySelector('#audioPreview').getAttribute('src') && !document.querySelector('#removeAudio').hidden, null, {timeout:10000});
    } catch (error) {
      console.log('Recording diagnostics:', await legacyPage.evaluate(() => ({
        events:window.captureEvents, requests:window.captureRequests, options:window.recorderOptions,
        status:document.querySelector('#audioStatus').textContent,
        modeDisabled:document.querySelector('#recordingMode').disabled,
        recordDisabled:document.querySelector('#recordAudio').disabled
      })));
      throw error;
    }
    const recorded = await legacyPage.evaluate(async () => {
      const blob = await (await fetch(document.querySelector('#audioPreview').src)).blob();
      return {type:blob.type, size:blob.size, header:[...new Uint8Array(await blob.slice(0,4).arrayBuffer())]};
    });
    assert.ok(recorded.size > 44);
    if (mode === 'voice') {
      assert.equal(recorded.type, 'audio/wav');
      assert.deepEqual(recorded.header, [82,73,70,70]);
    } else {
      assert.notEqual(recorded.type, 'audio/wav');
      assert.notDeepEqual(recorded.header, [82,73,70,70]);
    }
  }
  const requests = await legacyPage.evaluate(() => ({capture:window.captureRequests, record:window.recorderOptions}));
  assert.deepEqual(requests.capture.map(r=>r.audio.channelCount.ideal), [2,1]);
  for (const {audio:options} of requests.capture) {
    assert.equal(options.echoCancellation, false);
    assert.equal(options.noiseSuppression, false);
    assert.equal(options.autoGainControl, false);
  }
  assert.deepEqual(requests.record.map(r=>r.audioBitsPerSecond), [256000,192000]);
  console.log('PASS: actual microphone recording in both modes; music skips voice processing, voice keeps WAV leveling');

  cloud = false;
  const localContext = await browser.newContext();
  const localPage = await localContext.newPage();
  await fillForm(localPage);
  await prepareVideo(localPage);
  assert.equal(await localPage.locator('#approveVideo').isVisible(), false);
  assert.equal(await localPage.locator('#downloadSenderVideo').isVisible(), true);
  const popup = localPage.waitForEvent('popup');
  await localPage.locator('#selectedDesignDemo').click();
  const localPreview = await popup;
  await localPreview.waitForFunction(() => document.querySelector('#openButton')?.disabled === false, null, {timeout:30000});
  assert.match(new URL(localPreview.url()).searchParams.get('id'), /^[a-f0-9-]{36}$/);
  assert.equal(await localPreview.getByRole('button', {name:'Получить ссылку для отправки'}).count(), 0);
  console.log('PASS: a local-only deployment can preview a gift and download its finished video');
  assert.deepEqual(pageErrors, []);
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
