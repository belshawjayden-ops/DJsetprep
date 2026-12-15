import { ANALYSIS_RATE } from "./features";

export interface DecodedAudio {
  samples: Float32Array;
  durationSec: number;
}

/**
 * Decode a local audio file to mono at a low sample rate, in the browser.
 * The file is read from disk only; it is never uploaded.
 * Which formats work depends on the browser (AIFF, for example, is not
 * supported by Chrome).
 */
export async function decodeToMono(file: File): Promise<DecodedAudio> {
  const bytes = await file.arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, ANALYSIS_RATE);
  const audio = await ctx.decodeAudioData(bytes);
  const n = audio.length;
  const out = new Float32Array(n);
  const chans = audio.numberOfChannels;
  for (let c = 0; c < chans; c++) {
    const data = audio.getChannelData(c);
    for (let i = 0; i < n; i++) out[i] += data[i] / chans;
  }
  return { samples: out, durationSec: audio.duration };
}
