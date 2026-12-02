const FPS = 30;
const AUDIO_BLOCK = 1024;

// Recording a canvas stream depends on the display and device scheduling. For
// supported codecs, assign each rendered frame its timestamp before encoding.
export async function encodeEnvelopeVideo({ canvas, painter, duration, audio, signal, onProgress }) {
  if (!globalThis.VideoEncoder || !globalThis.VideoFrame ||
      (audio && (!globalThis.AudioEncoder || !globalThis.AudioData))) return null;

  const { width, height } = canvas;
  const videoConfig = { codec: 'avc1.42001f', width, height, framerate: FPS, bitrate: 4_000_000, avc: { format: 'avc' } };
  const audioConfig = audio && {
    codec: 'mp4a.40.2', sampleRate: audio.sampleRate, numberOfChannels: audio.numberOfChannels, bitrate: 192_000,
  };
  const [videoSupport, audioSupport] = await Promise.all([
    VideoEncoder.isConfigSupported(videoConfig),
    audioConfig && AudioEncoder.isConfigSupported(audioConfig),
  ]).catch(() => [null, null]);
  if (!videoSupport?.supported || (audioConfig && !audioSupport?.supported)) return null;

  const { Muxer, ArrayBufferTarget } = await import('./vendor/mp4-muxer.min.mjs');
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target, fastStart: 'in-memory', video: { codec: 'avc', width, height, frameRate: FPS },
    ...(audioConfig && { audio: { codec: 'aac', numberOfChannels: audio.numberOfChannels, sampleRate: audio.sampleRate } }),
  });
  let failure;
  const fail = error => { failure ??= error; };
  const check = () => {
    if (signal.aborted) throw new DOMException('Recording interrupted', 'AbortError');
    if (failure) throw failure;
  };
  const video = new VideoEncoder({
    error: fail,
    output: (chunk, metadata) => { try { muxer.addVideoChunk(chunk, metadata); } catch (error) { fail(error); } },
  });
  let sound;
  const close = () => {
    if (video.state !== 'closed') video.close();
    if (sound && sound.state !== 'closed') sound.close();
  };
  signal.addEventListener('abort', close, { once: true });
  try {
    check();
    video.configure(videoSupport.config);
    const frames = Math.ceil(duration * FPS);
    const videoShare = audioConfig ? 85 : 98;
    for (let index = 0; index < frames; index++) {
      check();
      const timestamp = Math.round(index * 1e6 / FPS);
      painter.paint(index / FPS);
      const frame = new VideoFrame(canvas, { timestamp, duration: Math.round((index + 1) * 1e6 / FPS) - timestamp });
      try { video.encode(frame, { keyFrame: index % (2 * FPS) === 0 }); }
      finally { frame.close(); }
      if (video.encodeQueueSize >= 8) await video.flush();
      onProgress(Math.floor(videoShare * (index + 1) / frames));
    }
    await video.flush();
    if (audioConfig) {
      sound = new AudioEncoder({
        error: fail,
        output: (chunk, metadata) => { try { muxer.addAudioChunk(chunk, metadata); } catch (error) { fail(error); } },
      });
      sound.configure(audioSupport.config);
      const channels = Array.from({ length: audio.numberOfChannels }, (_, index) => audio.getChannelData(index));
      for (let first = 0; first < audio.length; first += AUDIO_BLOCK) {
        check();
        const length = Math.min(AUDIO_BLOCK, audio.length - first);
        const data = new Float32Array(length * channels.length);
        channels.forEach((channel, index) => data.set(channel.subarray(first, first + length), index * length));
        const block = new AudioData({ format: 'f32-planar', sampleRate: audio.sampleRate, numberOfFrames: length,
          numberOfChannels: channels.length, timestamp: Math.round(first * 1e6 / audio.sampleRate), data });
        try { sound.encode(block); } finally { block.close(); }
        if (sound.encodeQueueSize >= 16) await sound.flush();
        onProgress(videoShare + Math.floor((98 - videoShare) * (first + length) / audio.length));
      }
      await sound.flush();
    }
    check();
    muxer.finalize();
    return new Blob([target.buffer], { type: 'video/mp4' });
  } finally {
    signal.removeEventListener('abort', close);
    close();
  }
}
