function createAlarmWavUrl() {
  const sampleRate = 22050;
  const duration = 0.9;
  const sampleCount = Math.floor(sampleRate * duration);
  const dataSize = sampleCount * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeText = (offset, value) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };

  writeText(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < sampleCount; i++) {
    const time = i / sampleRate;
    const firstTone = time < 0.3;
    const secondTone = time >= 0.42 && time < 0.78;
    let sample = 0;
    if (firstTone || secondTone) {
      const localTime = firstTone ? time : time - 0.42;
      const toneLength = firstTone ? 0.3 : 0.36;
      const frequency = firstTone ? 784 : 988;
      const envelope = Math.min(1, localTime / 0.02, (toneLength - localTime) / 0.07);
      sample = Math.sin(2 * Math.PI * frequency * localTime) * Math.max(0, envelope) * 0.34;
    }
    view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return 'data:audio/wav;base64,' + btoa(binary);
}

const alarmAudio = new Audio(createAlarmWavUrl());
alarmAudio.preload = 'auto';
alarmAudio.volume = 0.7;

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.target !== 'pomodoro-offscreen' || message.type !== 'POMODORO_PLAY_SOUND') return false;
  alarmAudio.currentTime = 0;
  alarmAudio.play().catch((error) => console.error('No se pudo reproducir la alarma Pomodoro:', error));
  sendResponse({ ok: true });
  return false;
});
