/**
 * Encodes captured Float32 PCM buffers into a compact 16kHz mono 16-bit WAV base64 string.
 * Universally supported across Chrome, Safari, Firefox, Edge, Android, and iOS.
 */
export function encodePcmToWavBase64(
  chunks: Float32Array[],
  inputSampleRate: number,
  targetSampleRate = 16000
): string {
  const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
  if (totalLength === 0) return '';

  // Flatten chunks into a single Float32Array
  const merged = new Float32Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  // Linear downsample to targetSampleRate (16kHz is ideal for speech recognition)
  let samples: Float32Array;
  let outRate = inputSampleRate;

  if (inputSampleRate > targetSampleRate) {
    const ratio = inputSampleRate / targetSampleRate;
    const outLength = Math.max(1, Math.floor(merged.length / ratio));
    samples = new Float32Array(outLength);
    for (let i = 0; i < outLength; i++) {
      const srcIdx = i * ratio;
      const idx0 = Math.floor(srcIdx);
      const idx1 = Math.min(idx0 + 1, merged.length - 1);
      const frac = srcIdx - idx0;
      samples[i] = merged[idx0] * (1 - frac) + merged[idx1] * frac;
    }
    outRate = targetSampleRate;
  } else {
    samples = merged;
  }

  const numBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + numBytes);
  const view = new DataView(buffer);

  const writeStr = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(pos + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, outRate, true);
  view.setUint32(28, outRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeStr(36, 'data');
  view.setUint32(40, numBytes, true);

  let pos = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(pos, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    pos += 2;
  }

  // Convert Uint8Array to base64 safely in chunks (avoids call-stack overflow on large buffers)
  const bytes = new Uint8Array(buffer);
  const CHUNK_SIZE = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE)));
  }
  return btoa(parts.join(''));
}
