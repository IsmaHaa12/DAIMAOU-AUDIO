// A zero-output tap monitors every channel without mixing it back into playback.
class PeakMeter extends AudioWorkletProcessor {
  peak = 0
  frames = 0
  process(inputs) {
    const channels = inputs[0]
    if (!channels.length) return true
    for (let c = 0; c < channels.length; c++) {
      const samples = channels[c]
      for (let i = 0; i < samples.length; i++) {
        this.peak = Math.max(this.peak, Math.abs(samples[i]))
      }
    }
    this.frames += channels[0].length
    if (this.frames >= sampleRate / 12) {
      this.port.postMessage(this.peak)
      this.frames = 0
      this.peak = 0
    }
    return true
  }
}
registerProcessor('sample-peak', PeakMeter)
