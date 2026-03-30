export async function extractFrames(
  file: File,
  fps: number = 2,
  onProgress?: (progress: number) => void
): Promise<{ time: number; data: string }[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;
    
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '-9999px';
    container.appendChild(video);
    document.body.appendChild(container);

    video.onloadedmetadata = async () => {
      try {
        const canvas = document.createElement('canvas');
        // Use a smaller resolution for analysis to save tokens and speed up
        const scale = Math.min(1, 720 / video.videoHeight);
        canvas.width = video.videoWidth * scale;
        canvas.height = video.videoHeight * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context not supported');

        const duration = video.duration;
        const frames: { time: number; data: string }[] = [];
        const interval = 1 / fps;

        for (let time = 0; time < duration; time += interval) {
          video.currentTime = time;
          await new Promise(r => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked);
              r(null);
            };
            video.addEventListener('seeked', onSeeked);
            setTimeout(r, 1000); // Safety timeout
          });

          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const base64 = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
          frames.push({ time: Number(time.toFixed(2)), data: base64 });

          if (onProgress) onProgress(time / duration);
        }

        URL.revokeObjectURL(video.src);
        document.body.removeChild(container);
        resolve(frames);
      } catch (err) {
        if (container.parentNode) document.body.removeChild(container);
        reject(err);
      }
    };

    video.onerror = () => {
      if (container.parentNode) document.body.removeChild(container);
      reject(new Error('Video load error'));
    };
    video.load();
  });
}

export async function joinClips(
  file: File,
  clips: { start: number; end: number }[],
  onProgress?: (progress: number) => void
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.muted = false; // We want audio
    video.volume = 1;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '-9999px';
    container.appendChild(video);
    document.body.appendChild(container);

    video.onloadedmetadata = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context not supported');

        // Audio Setup
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        source.connect(audioCtx.destination);

        // @ts-ignore
        const videoStream = canvas.captureStream ? canvas.captureStream(30) : canvas.mozCaptureStream(30);
        const combinedStream = new MediaStream([
          ...videoStream.getVideoTracks(),
          ...dest.stream.getAudioTracks()
        ]);
        
        const recorder = new MediaRecorder(combinedStream, { 
          mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm',
          videoBitsPerSecond: 8000000 
        });
        
        const chunks: Blob[] = [];
        recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = () => {
          audioCtx.close();
          URL.revokeObjectURL(video.src);
          if (container.parentNode) document.body.removeChild(container);
          resolve(new Blob(chunks, { type: 'video/webm' }));
        };

        let currentClipIndex = 0;
        let isRecording = true;
        let isSeeking = false;

        const drawFrame = () => {
          if (!isRecording) return;
          if (!isSeeking) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          } else {
            ctx.fillStyle = 'black';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = 'white';
            ctx.font = '30px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('Processing...', canvas.width / 2, canvas.height / 2);
          }
          requestAnimationFrame(drawFrame);
        };

        const playNextClip = async () => {
          if (currentClipIndex >= clips.length) {
            isRecording = false;
            setTimeout(() => {
              if (recorder.state !== 'inactive') recorder.stop();
              video.pause();
              if (onProgress) onProgress(1);
            }, 500);
            return;
          }

          isSeeking = true;
          const clip = clips[currentClipIndex];
          video.currentTime = Math.max(0, clip.start);
          
          await new Promise(r => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked);
              r(null);
            };
            video.addEventListener('seeked', onSeeked);
            setTimeout(r, 2000);
          });

          try {
            if (audioCtx.state === 'suspended') await audioCtx.resume();
            await video.play();
            isSeeking = false;
          } catch (e) {
            console.error("Play failed", e);
            isSeeking = false;
          }

          if (onProgress) onProgress(currentClipIndex / clips.length);
        };

        const checkTime = () => {
          if (!isRecording) return;
          if (!isSeeking) {
            const clip = clips[currentClipIndex];
            if (video.currentTime >= clip.end || video.currentTime >= video.duration - 0.05) {
              video.pause();
              currentClipIndex++;
              playNextClip();
            }
          }
          requestAnimationFrame(checkTime);
        };

        recorder.start();
        requestAnimationFrame(drawFrame);
        playNextClip();
        requestAnimationFrame(checkTime);

      } catch (err) {
        console.error("Join error", err);
        if (container.parentNode) document.body.removeChild(container);
        reject(err);
      }
    };
    
    video.onerror = (e) => {
      console.error("Video error", e);
      if (container.parentNode) document.body.removeChild(container);
      reject(new Error('Video load error'));
    };
    video.load();
  });
}

export async function recordClip(
  file: File,
  start: number,
  end: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.muted = false;
    video.volume = 1;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '-9999px';
    container.appendChild(video);
    document.body.appendChild(container);

    video.onloadedmetadata = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context not supported');

        // Audio Setup
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        source.connect(audioCtx.destination);

        // @ts-ignore
        const videoStream = canvas.captureStream ? canvas.captureStream(30) : canvas.mozCaptureStream(30);
        const combinedStream = new MediaStream([
          ...videoStream.getVideoTracks(),
          ...dest.stream.getAudioTracks()
        ]);
        
        const recorder = new MediaRecorder(combinedStream, { 
          mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm',
          videoBitsPerSecond: 8000000 
        });
        
        const chunks: Blob[] = [];
        recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = () => {
          audioCtx.close();
          URL.revokeObjectURL(video.src);
          if (container.parentNode) document.body.removeChild(container);
          resolve(new Blob(chunks, { type: 'video/webm' }));
        };

        let isRecording = true;
        let isSeeking = false;

        const drawFrame = () => {
          if (!isRecording) return;
          if (!isSeeking) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          }
          requestAnimationFrame(drawFrame);
        };

        isSeeking = true;
        video.currentTime = Math.max(0, start);
        
        const startRecording = async () => {
          try {
            if (audioCtx.state === 'suspended') await audioCtx.resume();
            await video.play();
            isSeeking = false;
            recorder.start();
            
            const checkTime = () => {
              if (video.currentTime >= end || video.currentTime >= video.duration - 0.05) {
                isRecording = false;
                setTimeout(() => {
                  if (recorder.state !== 'inactive') recorder.stop();
                  video.pause();
                }, 500);
              } else {
                if (isRecording) requestAnimationFrame(checkTime);
              }
            };
            
            requestAnimationFrame(drawFrame);
            requestAnimationFrame(checkTime);
          } catch (err) {
            reject(err);
          }
        };

        video.addEventListener('seeked', function onSeeked() {
          video.removeEventListener('seeked', onSeeked);
          startRecording();
        });
        
        setTimeout(() => {
          if (isSeeking) startRecording();
        }, 3000);

      } catch (err) {
        if (container.parentNode) document.body.removeChild(container);
        reject(err);
      }
    };
    
    video.onerror = () => {
      if (container.parentNode) document.body.removeChild(container);
      reject(new Error('Video load error'));
    };
    video.load();
  });
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
