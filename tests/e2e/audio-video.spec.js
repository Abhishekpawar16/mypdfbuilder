import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

let fixtures;
let wavPath;
let srtPath;
let vttPath;

test.beforeAll(async () => {
  fixtures = await fs.mkdtemp(path.join(os.tmpdir(), 'mypdfbuilder-media-'));
  wavPath = path.join(fixtures, 'tone.wav');
  const sampleRate = 44100;
  const frames = sampleRate;
  const bytes = Buffer.alloc(44 + frames * 4);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(36 + frames * 4, 4); bytes.write('WAVE', 8);
  bytes.write('fmt ', 12); bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(2, 22); bytes.writeUInt32LE(sampleRate, 24); bytes.writeUInt32LE(sampleRate * 4, 28);
  bytes.writeUInt16LE(4, 32); bytes.writeUInt16LE(16, 34); bytes.write('data', 36); bytes.writeUInt32LE(frames * 4, 40);
  for (let frame = 0; frame < frames; frame += 1) {
    const sample = Math.sin((2 * Math.PI * 440 * frame) / sampleRate) * 0.55;
    bytes.writeInt16LE(Math.round(sample * 32767), 44 + frame * 4);
    bytes.writeInt16LE(Math.round(sample * 32767), 46 + frame * 4);
  }
  await fs.writeFile(wavPath, bytes);
  srtPath = path.join(fixtures, 'captions.srt');
  await fs.writeFile(srtPath, '1\n00:00:00,000 --> 00:00:01,000\nHello world\n', 'utf8');
  vttPath = path.join(fixtures, 'captions.vtt');
  await fs.writeFile(vttPath, 'WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nHello world\n', 'utf8');
});

test.afterAll(async () => {
  if (fixtures) await fs.rm(fixtures, { recursive: true, force: true });
});

test('Audio and Video landing page filters tools and has dedicated routes', async ({ page }) => {
  const response = await page.goto('/audio-video-tools/');
  expect(response.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Free Online Audio & Video Tools', level: 1 })).toBeVisible();
  await expect(page).toHaveTitle(/Audio & Video Tools/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://mypdfbuilder.com/audio-video-tools/');
  await expect(page.locator('#tools a[href*="compress-audio"]')).toHaveCount(1);
  await page.getByRole('textbox', { name: 'Search audio and video tools' }).fill('wav');
  await expect(page.locator('#tools a[href*="audio-to-wav"]')).toHaveCount(1);
  await expect(page.locator('#tools a[href*="compress-audio"]')).toHaveCount(1);
  await page.getByRole('textbox', { name: 'Search audio and video tools' }).fill('mp3');
  await expect(page.locator('#tools a[href*="audio-to-wav"]')).toHaveCount(1);
  await expect(page.locator('#tools a[href*="compress-audio"]')).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Search audio and video tools' }).fill('');
  await page.getByRole('button', { name: 'Audio Tools', exact: true }).click();
  await expect(page.locator('#tools a[href*="audio-video-tools/"]')).toHaveCount(11);
  await page.getByRole('button', { name: 'Transcription & Subtitles', exact: true }).click();
  await expect(page.locator('#tools a[href*="audio-video-tools/"]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Video Tools', exact: true }).click();
  await expect(page.locator('#tools a[href*="audio-video-tools/"]')).toHaveCount(7);
  const mediaAlias = await page.goto('/media/');
  expect(mediaAlias.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Free Online Audio & Video Tools', level: 1 })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://mypdfbuilder.com/audio-video-tools/');
  await page.goto('/media/audio-to-wav/');
  await expect(page.getByRole('heading', { name: 'Audio Converter to WAV', level: 1 })).toBeVisible();
});

test('each implemented media tool opens its own page with one file selector', async ({ page }) => {
  const routes = [
    ['compress-video', 'Compress Video', '.mp4'],
    ['video-to-webm', 'Video to WebM', '.mp4'],
    ['extract-audio', 'Extract Audio from Video', '.mp4'],
    ['audio-to-wav', 'Audio Converter to WAV', '.mp3'],
    ['compress-audio', 'Compress WAV Audio', '.wav'],
    ['mp3-to-wav', 'MP3 to WAV', '.mp3'],
    ['m4a-to-wav', 'M4A to WAV', '.m4a'],
    ['ogg-to-wav', 'OGG to WAV', '.ogg'],
    ['flac-to-wav', 'FLAC to WAV', '.flac'],
    ['aac-to-wav', 'AAC to WAV', '.aac'],
    ['mp4-to-webm', 'MP4 to WebM', '.mp4'],
    ['mov-to-webm', 'MOV to WebM', '.mov'],
    ['mkv-to-webm', 'MKV to WebM', '.mkv'],
    ['audio-trimmer', 'Audio Cutter / Trimmer', '.mp3'],
    ['video-trimmer', 'Video Cutter / Trimmer', '.mp4'],
    ['merge-wav-audio', 'Merge WAV Audio', '.wav'],
    ['audio-metadata', 'Audio Metadata Viewer', '.mp3'],
    ['video-metadata', 'Video Metadata Viewer', '.mp4'],
    ['srt-to-vtt', 'SRT to VTT', '.srt'],
    ['vtt-to-srt', 'VTT to SRT', '.vtt'],
  ];
  for (const [slug, heading, extension] of routes) {
    const response = await page.goto(`/audio-video-tools/${slug}/`);
    expect(response.status(), slug).toBe(200);
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Choose file', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Choose file', exact: true })).toHaveCount(1);
    const accept = await page.locator('[data-testid="av-file-input"]').getAttribute('accept');
    expect(accept).toContain(extension);
    expect(new URL(page.url()).pathname).toBe(`/audio-video-tools/${slug}/`);
  }
});

test('audio conversion creates a valid PCM WAV output with the selected settings', async ({ page }) => {
  await page.goto('/audio-video-tools/audio-to-wav/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles(wavPath);
  await page.getByLabel('Sample rate').selectOption('22050');
  await page.getByRole('button', { name: 'Convert to WAV' }).click();
  await expect(page.getByText('File ready')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download file' }).click();
  const download = await downloadPromise;
  const filePath = path.join(fixtures, await download.suggestedFilename());
  await download.saveAs(filePath);
  const bytes = await fs.readFile(filePath);
  expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
  expect(bytes.toString('ascii', 8, 12)).toBe('WAVE');
  expect(bytes.readUInt32LE(24)).toBe(22050);
  expect(bytes.readUInt16LE(22)).toBe(1);
  expect(bytes.length).toBeGreaterThan(44);
});

test('each dedicated audio-to-WAV converter creates a valid PCM WAV output', async ({ page }) => {
  const source = await fs.readFile(wavPath);
  const routes = [
    ['audio-to-wav', 'Audio Converter to WAV', 'tone.wav'],
    ['mp3-to-wav', 'MP3 to WAV', 'tone.mp3'],
    ['m4a-to-wav', 'M4A to WAV', 'tone.m4a'],
    ['ogg-to-wav', 'OGG to WAV', 'tone.ogg'],
    ['flac-to-wav', 'FLAC to WAV', 'tone.flac'],
    ['aac-to-wav', 'AAC to WAV', 'tone.aac'],
  ];
  for (const [slug, heading, filename] of routes) {
    await page.goto(`/audio-video-tools/${slug}/`);
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    await page.locator('[data-testid="av-file-input"]').setInputFiles({ name: filename, mimeType: 'audio/wav', buffer: source });
    await page.getByRole('button', { name: 'Convert to WAV' }).click();
    await expect(page.getByText('File ready')).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download file' }).click();
    const download = await downloadPromise;
    const outputPath = path.join(fixtures, `${slug}-${download.suggestedFilename()}`);
    await download.saveAs(outputPath);
    const bytes = await fs.readFile(outputPath);
    expect(bytes.toString('ascii', 0, 4), slug).toBe('RIFF');
    expect(bytes.toString('ascii', 8, 12), slug).toBe('WAVE');
    expect(bytes.readUInt32LE(24), slug).toBe(22050);
    expect(bytes.length, slug).toBeGreaterThan(44);
  }
});

test('WAV compression produces a smaller WAV with selected channel and bit depth', async ({ page }) => {
  await page.goto('/audio-video-tools/compress-audio/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles(wavPath);
  await page.getByLabel('Compression profile').selectOption('small');
  await page.getByRole('button', { name: 'Compress WAV' }).click();
  await expect(page.getByText('File ready')).toBeVisible();
  await expect(page.getByText(/smaller/)).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download file' }).click();
  const download = await downloadPromise;
  const filePath = path.join(fixtures, await download.suggestedFilename());
  await download.saveAs(filePath);
  const bytes = await fs.readFile(filePath);
  expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
  expect(bytes.readUInt32LE(24)).toBe(16000);
  expect(bytes.readUInt16LE(22)).toBe(1);
  expect(bytes.readUInt16LE(34)).toBe(8);
  expect(bytes.length).toBeLessThan((await fs.stat(wavPath)).size);
});

test('audio trimming exports only the selected WAV segment', async ({ page }) => {
  await page.goto('/audio-video-tools/audio-trimmer/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles(wavPath);
  await page.getByLabel('Start time (seconds)').fill('0.2');
  await page.getByLabel('End time (seconds)').fill('0.7');
  await page.getByRole('button', { name: 'Trim audio' }).click();
  await expect(page.getByText('File ready')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download file' }).click();
  const download = await downloadPromise;
  const outputPath = path.join(fixtures, await download.suggestedFilename());
  await download.saveAs(outputPath);
  const output = await fs.readFile(outputPath);
  expect(output.toString('ascii', 0, 4)).toBe('RIFF');
  expect(output.length).toBeLessThan((await fs.stat(wavPath)).size);
  expect(output.length).toBeGreaterThan(10_000);
});

test('WAV merge joins files in the selected order and downloads valid WAV', async ({ page }) => {
  await page.goto('/audio-video-tools/merge-wav-audio/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles([wavPath, wavPath]);
  await expect(page.getByRole('list', { name: 'WAV files in merge order' }).getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: 'Merge WAV files' }).click();
  await expect(page.getByText('File ready')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download file' }).click();
  const download = await downloadPromise;
  const outputPath = path.join(fixtures, await download.suggestedFilename());
  await download.saveAs(outputPath);
  const output = await fs.readFile(outputPath);
  expect(output.toString('ascii', 0, 4)).toBe('RIFF');
  expect(output.readUInt32LE(40)).toBeGreaterThan(2 * 44100 * 2);
});

test('SRT to VTT conversion preserves cues and produces valid WebVTT', async ({ page }) => {
  await page.goto('/audio-video-tools/srt-to-vtt/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles(srtPath);
  await page.getByRole('button', { name: 'Convert to VTT' }).click();
  await expect(page.getByText('File ready')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download file' }).click();
  const download = await downloadPromise;
  const outputPath = path.join(fixtures, await download.suggestedFilename());
  await download.saveAs(outputPath);
  const output = await fs.readFile(outputPath, 'utf8');
  expect(output).toContain('WEBVTT');
  expect(output).toContain('00:00:00.000 --> 00:00:01.000');
  expect(output).toContain('Hello world');
});

test('VTT to SRT conversion writes numbered SRT cues', async ({ page }) => {
  await page.goto('/audio-video-tools/vtt-to-srt/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles(vttPath);
  await page.getByRole('button', { name: 'Convert to SRT' }).click();
  await expect(page.getByText('File ready')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download file' }).click();
  const download = await downloadPromise;
  const outputPath = path.join(fixtures, await download.suggestedFilename());
  await download.saveAs(outputPath);
  const output = await fs.readFile(outputPath, 'utf8');
  expect(output).toContain('1\n00:00:00,000 --> 00:00:01,000');
  expect(output).toContain('Hello world');
});

test('audio metadata viewer displays file and playback details without a conversion button', async ({ page }) => {
  await page.goto('/audio-video-tools/audio-metadata/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles(wavPath);
  await expect(page.getByText('File size', { exact: true })).toBeVisible();
  await expect(page.getByText('Media type', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Convert to WAV' })).toHaveCount(0);
});

test('video conversion records a real WebM output in the browser', async ({ page }) => {
  await page.goto('/audio-video-tools/video-to-webm/');
  const encoded = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 160; canvas.height = 120;
    const context = canvas.getContext('2d');
    if (!context) return { reason: 'Canvas 2D unavailable' };
    context.fillStyle = '#147d64';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const stream = canvas.captureStream(24);
    const mimeType = ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'].find((value) => MediaRecorder.isTypeSupported(value));
    if (!mimeType) return { reason: 'No WebM mime type', mediaRecorder: typeof MediaRecorder, supported: ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'].map((value) => [value, MediaRecorder.isTypeSupported(value)]) };
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];
    const stopped = new Promise((resolve, reject) => {
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onerror = () => reject(new Error('Fixture recording failed'));
      recorder.onstop = resolve;
    });
    recorder.start(250);
    for (let frame = 0; frame < 36; frame += 1) {
      context.fillStyle = `hsl(${Math.floor(performance.now() / 10) % 360} 70% 50%)`;
      context.fillRect(0, 0, canvas.width, canvas.height);
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    recorder.requestData();
    await new Promise((resolve) => setTimeout(resolve, 350));
    recorder.stop();
    await stopped;
    stream.getTracks().forEach((track) => track.stop());
    const bytes = new Uint8Array(await new Blob(chunks, { type: mimeType }).arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return { base64: btoa(binary), size: bytes.length, mimeType };
  });
  if (encoded.reason) { console.log('Cannot create a local WebM fixture', encoded); test.skip(true, encoded.reason); }
  if (!encoded.size) test.skip(true, 'This headless browser did not emit media frames from canvas capture.');
  await page.locator('[data-testid="av-file-input"]').setInputFiles({ name: 'short-test.webm', mimeType: encoded.mimeType, buffer: Buffer.from(encoded.base64, 'base64') });
  await expect.poll(() => page.locator('[data-testid="av-video-preview"]').evaluate((video) => video.readyState)).toBeGreaterThanOrEqual(2);
  await page.getByRole('button', { name: 'Convert to WebM' }).click();
  await expect(page.getByText('File ready')).toBeVisible({ timeout: 20_000 });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download file' }).click();
  const download = await downloadPromise;
  const outputPath = path.join(fixtures, await download.suggestedFilename());
  await download.saveAs(outputPath);
  const output = await fs.readFile(outputPath);
  expect(output.subarray(0, 4)).toEqual(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  expect(output.length).toBeGreaterThan(100);

  for (const [slug, filename, label] of [
    ['compress-video', 'short-test.webm', 'Compress video'],
    ['mp4-to-webm', 'short-test.mp4', 'Convert to WebM'],
    ['mov-to-webm', 'short-test.mov', 'Convert to WebM'],
    ['mkv-to-webm', 'short-test.mkv', 'Convert to WebM'],
  ]) {
    await page.goto(`/audio-video-tools/${slug}/`);
    await page.locator('[data-testid="av-file-input"]').setInputFiles({ name: filename, mimeType: encoded.mimeType, buffer: Buffer.from(encoded.base64, 'base64') });
    await expect.poll(() => page.locator('[data-testid="av-video-preview"]').evaluate((video) => video.readyState)).toBeGreaterThanOrEqual(2);
    await page.getByRole('button', { name: label }).click();
    await expect(page.getByText('File ready')).toBeVisible({ timeout: 20_000 });
    const routeDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download file' }).click();
    const routeDownload = await routeDownloadPromise;
    const routePath = path.join(fixtures, `${slug}-${routeDownload.suggestedFilename()}`);
    await routeDownload.saveAs(routePath);
    const routeOutput = await fs.readFile(routePath);
    expect(routeOutput.subarray(0, 4), slug).toEqual(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    expect(routeOutput.length, slug).toBeGreaterThan(100);
  }

  await page.goto('/audio-video-tools/video-metadata/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles({ name: 'short-test.webm', mimeType: encoded.mimeType, buffer: Buffer.from(encoded.base64, 'base64') });
  await expect.poll(() => page.locator('[data-testid="av-video-preview"]').evaluate((video) => video.readyState)).toBeGreaterThanOrEqual(2);
  await expect(page.getByText('File size', { exact: true })).toBeVisible();
  await expect(page.getByText('Media type', { exact: true })).toBeVisible();
  await expect(page.getByText('Duration', { exact: true })).toBeVisible();
  await expect(page.getByText('Video dimensions', { exact: true })).toBeVisible();

  await page.goto('/audio-video-tools/video-trimmer/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles({ name: 'short-test.webm', mimeType: encoded.mimeType, buffer: Buffer.from(encoded.base64, 'base64') });
  await expect.poll(() => page.locator('[data-testid="av-video-preview"]').evaluate((video) => video.readyState)).toBeGreaterThanOrEqual(2);
  await page.getByLabel('Start time (seconds)').fill('0.2');
  await page.getByLabel('End time (seconds)').fill('0.9');
  await page.getByRole('button', { name: 'Trim video' }).click();
  await expect(page.getByText('File ready')).toBeVisible({ timeout: 20_000 });
  const trimDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download file' }).click();
  const trimDownload = await trimDownloadPromise;
  const trimOutputPath = path.join(fixtures, await trimDownload.suggestedFilename());
  await trimDownload.saveAs(trimOutputPath);
  const trimOutput = await fs.readFile(trimOutputPath);
  expect(trimOutput.subarray(0, 4)).toEqual(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  expect(trimOutput.length).toBeGreaterThan(100);
});

test('unsupported files are rejected before processing', async ({ page }) => {
  await page.goto('/audio-video-tools/audio-to-wav/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles({ name: 'not-audio.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
  await expect(page.getByRole('alert')).toContainText('That file type is not supported here.');
  await expect(page.getByRole('button', { name: 'Convert to WAV' })).toBeDisabled();
});

test('the media workspace remains usable at a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/audio-video-tools/');
  await expect(page.getByRole('heading', { name: 'Free Online Audio & Video Tools', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: /Audio Converter to WAV/ }).last().click();
  await expect(page.getByRole('button', { name: 'Choose file', exact: true })).toBeInViewport();
  const bodyWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(bodyWidth).toBeLessThanOrEqual(390);
});

test('VTT cue settings are not copied into SRT timing lines', async ({ page }) => {
  await page.goto('/audio-video-tools/vtt-to-srt/');
  await page.locator('[data-testid="av-file-input"]').setInputFiles({ name: 'styled.vtt', mimeType: 'text/vtt', buffer: Buffer.from('WEBVTT\n\n00:00.000 --> 00:01.500 align:start position:10%\nHello\n') });
  await page.getByRole('button', { name: 'Convert to SRT' }).click();
  await expect(page.getByText('File ready')).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download file' }).click()]);
  expect(await fs.readFile(await download.path(), 'utf8')).toBe('1\n00:00:00,000 --> 00:00:01,500\nHello\n');
});
