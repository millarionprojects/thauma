import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export const certificate = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAoCAIAAADBrGu+AAAAVUlEQVR4nO3PMQ2AQBREwZOCEeTQYw0z6LkKDZNPXjLFlvvW/byjLf6ggG9dxzlIAVoBWgFaAVoBWgFaAVoBWgFaAVoBWgFaAVoBWgFaAVoBWgFaAdofA4YqQNuUNlpTT1aYSwAAAABJRU5ErkJggg==', 'base64');
const rate = 16000, samples = rate / 2;
export const audio = Buffer.alloc(44 + samples * 2);
audio.write('RIFF', 0); audio.writeUInt32LE(audio.length - 8, 4); audio.write('WAVEfmt ', 8);
audio.writeUInt32LE(16, 16); audio.writeUInt16LE(1, 20); audio.writeUInt16LE(1, 22);
audio.writeUInt32LE(rate, 24); audio.writeUInt32LE(rate * 2, 28); audio.writeUInt16LE(2, 32); audio.writeUInt16LE(16, 34);
audio.write('data', 36); audio.writeUInt32LE(samples * 2, 40);
for (let i = 0; i < samples; i++) audio.writeInt16LE(Math.round(2200 * Math.sin(2 * Math.PI * 330 * i / rate)), 44 + i * 2);

async function mediaHash(locator, attribute) {
  return locator.evaluate(async (element, key) => {
    const response = await fetch(element[key]);
    if (!response.ok) throw new Error('Test attachment could not be downloaded');
    const bytes = await response.arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  }, attribute);
}

export async function prepareVideo(page) {
  await page.locator('#giftDesign').selectOption('envelope-gold');
  await page.locator('#giftForm button[type=submit]').click();
  await page.waitForFunction(() => {
    const video = document.querySelector('#senderVideo');
    return !video.hidden || !document.querySelector('#giftForm button[type=submit]').disabled;
  }, null, {timeout:180000});
  const preview = page.locator('#senderVideo');
  assert.equal(await preview.isVisible(), true, await page.locator('#giftSendMessage').innerText());
  assert.equal(await page.locator('#senderPercent').innerText(), '100%');
  assert.equal(await page.locator('.share-url').getAttribute('href'), null);
  assert.equal(await page.locator('#downloadSenderVideo').getAttribute('href'), await preview.getAttribute('src'));
  return mediaHash(preview, 'src');
}

export async function approveVideo(page) {
  await page.locator('#approveVideo').click();
  const share = page.locator('.share-url');
  await share.waitFor({timeout:180000});
  const link = await share.getAttribute('href');
  assert.equal(await share.innerText(), link);
  const params = new URL(link).searchParams;
  assert.match(params.get('id'), /^[a-f0-9]{64}$/);
  assert.equal(params.get('video'), '1');
  assert.match(await page.locator('.gift-expiry').innerText(), /Доступен до/);
  return link;
}

export async function playApprovedVideo(page, link, approvedHash) {
  const requests = [];
  page.on('request', request => requests.push(new URL(request.url()).pathname));
  await page.goto(link);
  await page.locator('#approvedOpen').click({timeout:60000});
  await page.waitForFunction(() => {
    const video = document.querySelector('#approvedVideo');
    return video && !video.hidden && video.currentTime > 0;
  }, null, {timeout:60000});
  assert.equal(await page.locator('#approvedVideo').evaluate(video => video.muted), false);
  assert.equal(requests.some(p => p.endsWith('/file') || p.endsWith('/audio')), false);
  assert.equal(requests.some(p => /encode-envelope-video|render-gift-video|open-continuous-review/.test(p)), false);
  assert.equal(await mediaHash(page.locator('#approvedVideo'), 'src'), approvedHash);
  assert.equal(await mediaHash(page.locator('#approvedCertificate'), 'href'),
    createHash('sha256').update(certificate).digest('hex'));
}
