import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Pause,
  Play,
  RefreshCw,
  Shuffle,
  Sparkles,
  SwitchCamera,
  Video,
  Volume2,
  VolumeX,
  ArrowLeft,
  Zap,
} from 'lucide-react';
import type {
  BoothSettings,
  CapturedShot,
  FaceAnchor,
  FaceArMaskId,
  TimelapseFrame,
} from '../types/booth';
import { drawDemoCameraFrame, getPreferredVideoFormat } from '../lib/mediaEngine';
import { POSE_CONCEPTS, getConceptById, type PosePrompt } from '../lib/poseConcepts';
import {
  createDemoFaceAnchor,
  detectFacesInLiveCanvas,
  getVideoFaceLandmarker,
  smoothFaceAnchors,
} from '../lib/faceAr';
import { FACE_AR_MASKS, drawFaceArMasks } from '../lib/faceArMasks';
import { playCountdownTick, playShutterSound } from '../lib/sound';
import { useAspectFitBox } from '../hooks/useTabletViewport';
import { PoseFigureSvg } from './PoseFigureSvg';

interface CaptureStageProps {
  settings: BoothSettings;
  conceptId: string;
  onChangeConceptId: (conceptId: string) => void;
  onUpdateSettings: (patch: Partial<BoothSettings>) => void;
  onBack: () => void;
  onComplete: (shots: CapturedShot[], timelapseFrames: TimelapseFrame[]) => void;
}

export const CaptureStage: React.FC<CaptureStageProps> = ({
  settings,
  conceptId,
  onChangeConceptId,
  onUpdateSettings,
  onBack,
  onComplete,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewfinderStageRef = useRef<HTMLDivElement | null>(null);
  const timelapseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewfinderBox = useAspectFitBox(viewfinderStageRef, 4 / 3, 2);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  // Per-shot live clip MediaRecorder refs
  const clipRecorderRef = useRef<MediaRecorder | null>(null);
  const clipChunksRef = useRef<Blob[]>([]);
  const clipResolveRef = useRef<((blob: Blob | null) => void) | null>(null);

  // Timelapse frames collected across the entire session
  const timelapseFramesRef = useRef<TimelapseFrame[]>([]);
  const lastTimelapseCaptureRef = useRef<number>(0);

  const [cameraStatus, setCameraStatus] = useState<'initializing' | 'ready' | 'error'>('initializing');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [shots, setShots] = useState<CapturedShot[]>([]);
  const shotsRef = useRef<CapturedShot[]>([]);
  shotsRef.current = shots;

  const [sessionState, setSessionState] = useState<'idle' | 'counting' | 'capturing' | 'paused' | 'finishing'>('idle');
  const sessionStateRef = useRef(sessionState);
  sessionStateRef.current = sessionState;

  const [countdown, setCountdown] = useState<number>(settings.countdownSeconds);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [isRecordingClip, setIsRecordingClip] = useState<boolean>(false);
  const [poseOffset, setPoseOffset] = useState<number>(0);
  const [showPoseSilhouette, setShowPoseSilhouette] = useState<boolean>(true);
  const [selectorMode, setSelectorMode] = useState<'pose' | 'ar'>('pose');

  // Real-time AI Face AR state
  const [arMaskId, setArMaskId] = useState<FaceArMaskId>('none');
  const arMaskIdRef = useRef<FaceArMaskId>('none');
  arMaskIdRef.current = arMaskId;
  const [arStatus, setArStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [detectedFaceCount, setDetectedFaceCount] = useState<number>(0);
  const detectedFacesRef = useRef<FaceAnchor[]>([]);
  const lastArDetectMsRef = useRef<number>(0);
  const arDetectBusyRef = useRef<boolean>(false);

  const activeConcept = useMemo(() => getConceptById(conceptId), [conceptId]);

  const currentPose: PosePrompt | null = useMemo(() => {
    if (!activeConcept.poses.length) return null;
    return activeConcept.poses[(shots.length + poseOffset) % activeConcept.poses.length];
  }, [activeConcept, shots.length, poseOffset]);

  const nextPose: PosePrompt | null = useMemo(() => {
    if (!activeConcept.poses.length || shots.length + 1 >= settings.totalShots) return null;
    return activeConcept.poses[(shots.length + 1 + poseOffset) % activeConcept.poses.length];
  }, [activeConcept, shots.length, poseOffset, settings.totalShots]);

  const currentPoseRef = useRef<PosePrompt | null>(currentPose);
  currentPoseRef.current = currentPose;

  const isDemo = settings.useDemoCamera;

  // Lazy-load on-device MediaPipe FaceLandmarker when user enables an AR mask
  useEffect(() => {
    if (arMaskId === 'none') {
      detectedFacesRef.current = [];
      setDetectedFaceCount(0);
      return;
    }
    if (isDemo) {
      setArStatus('ready');
      return;
    }

    let active = true;
    setArStatus('loading');
    getVideoFaceLandmarker()
      .then(() => {
        if (active) setArStatus('ready');
      })
      .catch((err) => {
        console.warn('Face AR model load error:', err);
        if (active) setArStatus('error');
      });

    return () => {
      active = false;
    };
  }, [arMaskId, isDemo]);

  // Start / restart physical webcam unless in demo mode
  const startCamera = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (isDemo) {
      setCameraError(null);
      setCameraStatus('ready');
      return;
    }

    setCameraStatus('initializing');
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('error');
      setCameraError('이 브라우저에서는 카메라 접근이 지원되지 않습니다. HTTPS 또는 localhost에서 실행하거나 데모 카메라를 사용해 주세요.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: settings.facingMode,
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraStatus('ready');
    } catch (err) {
      console.warn('Camera start error:', err);
      setCameraStatus('error');
      setCameraError('카메라 권한이 거부되었거나 연결된 카메라를 찾을 수 없습니다. 아래 버튼으로 데모 스튜디오 모드를 바로 체험할 수 있어요!');
    }
  }, [isDemo, settings.facingMode]);

  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [startCamera]);

  // Continuous canvas render loop (handles mirroring, 4:3 cover crop, demo mode, and timelapse sampling)
  useEffect(() => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!timelapseCanvasRef.current) {
      const tlCanvas = document.createElement('canvas');
      tlCanvas.width = 480;
      tlCanvas.height = 360;
      timelapseCanvasRef.current = tlCanvas;
    }

    const renderLoop = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;

      if (isDemo) {
        drawDemoCameraFrame(ctx, w, h, now, shotsRef.current.length, currentPoseRef.current);
      } else {
        const video = videoRef.current;
        if (video && video.readyState >= 2 && video.videoWidth > 0) {
          const vw = video.videoWidth;
          const vh = video.videoHeight;
          const targetRatio = w / h;
          const sourceRatio = vw / vh;

          let sx = 0;
          let sy = 0;
          let sw = vw;
          let sh = vh;
          if (sourceRatio > targetRatio) {
            sw = vh * targetRatio;
            sx = (vw - sw) / 2;
          } else {
            sh = vw / targetRatio;
            sy = (vh - sh) / 2;
          }

          ctx.save();
          if (settings.mirrorCamera && settings.facingMode === 'user') {
            ctx.translate(w, 0);
            ctx.scale(-1, 1);
          }
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
          ctx.restore();
        } else {
          ctx.fillStyle = '#12121a';
          ctx.fillRect(0, 0, w, h);
        }
      }

      // === Real-time On-Device AI Face AR Tracking & Overlay ===
      const activeMask = arMaskIdRef.current;
      if (activeMask !== 'none') {
        if (isDemo) {
          const demoAnchor = createDemoFaceAnchor(w, h, now);
          detectedFacesRef.current = [demoAnchor];
        } else if (
          videoRef.current &&
          videoRef.current.readyState >= 2 &&
          !arDetectBusyRef.current &&
          now - lastArDetectMsRef.current >= 55
        ) {
          lastArDetectMsRef.current = now;
          arDetectBusyRef.current = true;
          // Run face detection on the clean raw frame BEFORE painting AR masks!
          detectFacesInLiveCanvas(canvas, now)
            .then((anchors) => {
              detectedFacesRef.current = smoothFaceAnchors(detectedFacesRef.current, anchors, 0.55);
              setDetectedFaceCount((prev) => (prev === anchors.length ? prev : anchors.length));
            })
            .catch(() => {})
            .finally(() => {
              arDetectBusyRef.current = false;
            });
        }

        if (detectedFacesRef.current.length > 0) {
          drawFaceArMasks(ctx, detectedFacesRef.current, activeMask, {
            mapPoint: (nx, ny) => ({ x: nx * w, y: ny * h }),
            scaleWidth: (normW) => normW * w,
          });
        }
      }

      // Capture timelapse snapshot every ~320ms while session is active
      if (
        (sessionStateRef.current === 'counting' || sessionStateRef.current === 'capturing') &&
        now - lastTimelapseCaptureRef.current >= 320 &&
        timelapseFramesRef.current.length < 220
      ) {
        lastTimelapseCaptureRef.current = now;
        const tlCanvas = timelapseCanvasRef.current;
        const tlCtx = tlCanvas?.getContext('2d');
        if (tlCanvas && tlCtx) {
          tlCtx.drawImage(canvas, 0, 0, tlCanvas.width, tlCanvas.height);
          const currentShotIdx = shotsRef.current.length;
          tlCanvas.toBlob(
            (blob) => {
              if (blob) {
                timelapseFramesRef.current.push({
                  blob,
                  shotIndex: currentShotIdx,
                  totalShots: settings.totalShots,
                  timestamp: Date.now(),
                });
              }
            },
            'image/jpeg',
            0.72
          );
        }
      }

      rafRef.current = requestAnimationFrame(renderLoop);
    };

    rafRef.current = requestAnimationFrame(renderLoop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isDemo, settings.mirrorCamera, settings.facingMode, settings.totalShots]);

  // Start recording a per-shot live clip from the live canvas
  const startLiveClipRecording = useCallback(() => {
    const canvas = displayCanvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') return;
    if (clipRecorderRef.current && clipRecorderRef.current.state === 'recording') return;

    try {
      const format = getPreferredVideoFormat();
      const stream = canvas.captureStream(24);
      const recorder = new MediaRecorder(
        stream,
        format.mimeType ? { mimeType: format.mimeType, videoBitsPerSecond: 1_800_000 } : undefined
      );
      clipChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          clipChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob =
          clipChunksRef.current.length > 0
            ? new Blob(clipChunksRef.current, {
                type: recorder.mimeType || format.mimeType || 'video/webm',
              })
            : null;
        setIsRecordingClip(false);
        if (clipResolveRef.current) {
          const resolve = clipResolveRef.current;
          clipResolveRef.current = null;
          resolve(blob);
        }
      };

      clipRecorderRef.current = recorder;
      recorder.start(120);
      setIsRecordingClip(true);
    } catch (err) {
      console.warn('Live clip recording unavailable:', err);
      setIsRecordingClip(false);
    }
  }, []);

  const stopLiveClipRecording = useCallback((): Promise<Blob | null> => {
    const recorder = clipRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      clipResolveRef.current = resolve;
      try {
        recorder.stop();
      } catch {
        clipResolveRef.current = null;
        resolve(null);
      }
      // Safety timeout in case onstop doesn't fire
      window.setTimeout(() => {
        if (clipResolveRef.current) {
          const fn = clipResolveRef.current;
          clipResolveRef.current = null;
          fn(null);
        }
      }, 900);
    });
  }, []);

  // Capture a single shot (photo + finalize live clip)
  const triggerCaptureShot = useCallback(async () => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    if (sessionStateRef.current === 'capturing' || sessionStateRef.current === 'finishing') return;

    setSessionState('capturing');
    setFlashKey((k) => k + 1);
    if (settings.soundEnabled) playShutterSound();

    // Capture crisp still photo right on the shutter moment
    const photoDataUrl = canvas.toDataURL('image/jpeg', 0.93);

    // Let clip run 350ms past shutter for a smooth live-photo feel, then stop
    await new Promise((r) => window.setTimeout(r, 350));
    const clipBlob = await stopLiveClipRecording();
    const clipUrl = clipBlob ? URL.createObjectURL(clipBlob) : null;

    const nextIndex = shotsRef.current.length;
    const newShot: CapturedShot = {
      id: `shot-${nextIndex + 1}-${Date.now()}`,
      index: nextIndex,
      photoDataUrl,
      clipBlob,
      clipUrl,
      capturedAt: Date.now(),
    };

    const updatedShots = [...shotsRef.current, newShot];
    setShots(updatedShots);

    if (updatedShots.length >= settings.totalShots) {
      setSessionState('finishing');
      window.setTimeout(() => {
        onComplete(updatedShots, [...timelapseFramesRef.current]);
      }, 650);
    } else {
      // Brief pause so user sees the flash & prepares next pose
      window.setTimeout(() => {
        if (sessionStateRef.current === 'paused') return;
        setCountdown(settings.countdownSeconds);
        setSessionState('counting');
      }, 850);
    }
  }, [onComplete, settings.countdownSeconds, settings.soundEnabled, settings.totalShots, stopLiveClipRecording]);

  // Countdown tick timer
  useEffect(() => {
    if (sessionState !== 'counting') return;

    // Start recording the per-shot live clip when <= 3 seconds remain
    if (countdown <= 3 && !isRecordingClip) {
      startLiveClipRecording();
    }

    if (settings.soundEnabled) {
      playCountdownTick(countdown === 1);
    }

    const timer = window.setTimeout(() => {
      if (countdown <= 1) {
        triggerCaptureShot();
      } else {
        setCountdown((c) => c - 1);
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [
    sessionState,
    countdown,
    isRecordingClip,
    settings.soundEnabled,
    startLiveClipRecording,
    triggerCaptureShot,
  ]);

  // Cleanup recorder if component unmounts
  useEffect(() => {
    return () => {
      if (clipRecorderRef.current && clipRecorderRef.current.state !== 'inactive') {
        try {
          clipRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleStartSession = () => {
    timelapseFramesRef.current = [];
    lastTimelapseCaptureRef.current = 0;
    setShots([]);
    setCountdown(settings.countdownSeconds);
    setSessionState('counting');
  };

  const handleTogglePause = async () => {
    if (sessionState === 'counting') {
      await stopLiveClipRecording();
      setSessionState('paused');
    } else if (sessionState === 'paused') {
      setCountdown(settings.countdownSeconds);
      setSessionState('counting');
    }
  };

  const handleInstantSnap = () => {
    if (sessionState === 'counting') {
      if (!isRecordingClip) {
        startLiveClipRecording();
      }
      triggerCaptureShot();
    }
  };

  const handleFinishEarly = async () => {
    if (shots.length < 4) return;
    await stopLiveClipRecording();
    setSessionState('finishing');
    onComplete(shots, [...timelapseFramesRef.current]);
  };

  const currentShotDisplay = Math.min(shots.length + 1, settings.totalShots);

  return (
    <div className="flex h-full w-full flex-col bg-[#0b0b10] text-white overflow-hidden">
      {/* Hidden video source element */}
      <video ref={videoRef} playsInline muted className="hidden" />

      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 bg-black/40 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 active:scale-95 transition text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            처음으로
          </button>
          <div className="flex items-center gap-2">
            <span className="font-display font-black text-lg tracking-tight bg-gradient-to-r from-pink-400 to-violet-400 bg-clip-text text-transparent">
              4CUT STUDIO
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/8 text-xs font-bold text-zinc-300">
              {shots.length} / {settings.totalShots} 촬영 완료
            </span>
          </div>
        </div>

        {/* Camera Toolbar */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onUpdateSettings({ mirrorCamera: !settings.mirrorCamera })}
            title="좌우 반전"
            className={`p-2.5 rounded-xl border transition active:scale-95 ${
              settings.mirrorCamera
                ? 'bg-pink-500/20 border-pink-400/50 text-pink-300'
                : 'bg-white/6 border-white/10 text-zinc-300 hover:bg-white/12'
            }`}
          >
            <FlipHorizontal2 className="w-4 h-4" />
          </button>
          {!isDemo && (
            <button
              onClick={() =>
                onUpdateSettings({
                  facingMode: settings.facingMode === 'user' ? 'environment' : 'user',
                })
              }
              title="전면/후면 카메라 전환"
              className="p-2.5 rounded-xl bg-white/6 border border-white/10 text-zinc-300 hover:bg-white/12 active:scale-95 transition"
            >
              <SwitchCamera className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            title="셔터 효과음"
            className="p-2.5 rounded-xl bg-white/6 border border-white/10 text-zinc-300 hover:bg-white/12 active:scale-95 transition"
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-zinc-500" />}
          </button>
          <button
            onClick={() => onUpdateSettings({ useDemoCamera: !isDemo })}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition active:scale-95 ${
              isDemo
                ? 'bg-violet-500/25 border-violet-400/60 text-violet-200'
                : 'bg-white/6 border-white/10 text-zinc-300 hover:bg-white/12'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isDemo ? '데모 카메라 ON' : '데모 카메라'}
          </button>
        </div>
      </header>

      {/* Main Studio Body: Viewfinder Left/Center + 10-shot Filmstrip Right */}
      <div className="flex-1 flex flex-col lg:flex-row gap-3 sm:gap-4 p-3 sm:p-4 min-h-0 overflow-hidden">
        {/* Viewfinder Area */}
        <div className="flex-1 flex flex-col items-center justify-between min-h-0 gap-2 overflow-hidden">
          {/* Compact Dual-Mode Bar: Pose Concept OR Real-Time AI Face AR */}
          <div className="w-full flex items-center gap-2 overflow-x-auto pb-0.5 shrink-0">
            <div className="shrink-0 flex items-center p-0.5 rounded-full bg-white/[0.08] border border-white/12">
              <button
                type="button"
                onClick={() => setSelectorMode('pose')}
                className={`px-3 py-1 rounded-full text-[11px] font-black transition ${
                  selectorMode === 'pose'
                    ? 'bg-white text-black shadow'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                포즈 컨셉
              </button>
              <button
                type="button"
                onClick={() => setSelectorMode('ar')}
                className={`flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black transition ${
                  selectorMode === 'ar'
                    ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow'
                    : arMaskId !== 'none'
                      ? 'text-pink-300'
                      : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                AI 얼굴 AR
                {arMaskId !== 'none' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
                )}
              </button>
            </div>

            {selectorMode === 'pose' ? (
              POSE_CONCEPTS.map((concept) => {
                const selected = concept.id === activeConcept.id;
                return (
                  <button
                    key={concept.id}
                    type="button"
                    onClick={() => {
                      onChangeConceptId(concept.id);
                      setPoseOffset(0);
                    }}
                    className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border transition active:scale-95 ${
                      selected
                        ? `bg-gradient-to-r ${concept.accentGradient} border-white/40 text-white shadow-md`
                        : 'bg-white/[0.06] border-white/10 text-zinc-300 hover:bg-white/[0.12]'
                    }`}
                  >
                    <span>{concept.emoji}</span>
                    <span>{concept.name}</span>
                  </button>
                );
              })
            ) : (
              FACE_AR_MASKS.map((mask) => {
                const selected = mask.id === arMaskId;
                return (
                  <button
                    key={mask.id}
                    type="button"
                    onClick={() => setArMaskId(mask.id)}
                    className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border transition active:scale-95 ${
                      selected
                        ? 'bg-gradient-to-r from-pink-500 to-violet-600 border-pink-300/60 text-white shadow-md'
                        : 'bg-white/[0.06] border-white/10 text-zinc-300 hover:bg-white/[0.12]'
                    }`}
                  >
                    <span>{mask.emoji}</span>
                    <span>{mask.name}</span>
                  </button>
                );
              })
            )}
          </div>

          <div
            ref={viewfinderStageRef}
            className="flex-1 w-full min-h-0 flex items-center justify-center overflow-hidden"
          >
            <div
              style={
                viewfinderBox.width > 0 && viewfinderBox.height > 0
                  ? { width: `${viewfinderBox.width}px`, height: `${viewfinderBox.height}px` }
                  : undefined
              }
              className="relative aspect-[4/3] max-w-full max-h-full rounded-3xl overflow-hidden bg-zinc-950 border-2 border-white/15 shadow-2xl shadow-black/70"
            >
            <canvas
              ref={displayCanvasRef}
              width={960}
              height={720}
              className="w-full h-full object-cover block"
            />

            {/* Camera Error Overlay */}
            {cameraStatus === 'error' && !isDemo && (
              <div className="absolute inset-0 bg-zinc-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300">
                  <Camera className="w-8 h-8" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <h3 className="text-lg font-extrabold">카메라를 연결할 수 없어요</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{cameraError}</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={startCamera}
                    className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/12 hover:bg-white/20 font-bold text-sm transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                    다시 연결 시도
                  </button>
                  <button
                    onClick={() => onUpdateSettings({ useDemoCamera: true })}
                    className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-violet-500 font-bold text-sm shadow-lg shadow-pink-500/30 active:scale-95 transition"
                  >
                    <Sparkles className="w-4 h-4" />
                    데모 스튜디오로 바로 체험하기
                  </button>
                </div>
              </div>
            )}

            {/* Top HUD Overlay */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
              <div className="flex items-center gap-2">
                {sessionState !== 'idle' && (
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs font-extrabold">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    메이킹 영상 녹화 중
                  </span>
                )}
                {isRecordingClip && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-pink-500/80 backdrop-blur-md text-xs font-extrabold">
                    <Video className="w-3.5 h-3.5" />
                    LIVE CLIP
                  </span>
                )}
                {arMaskId !== 'none' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-pink-400/40 text-xs font-extrabold text-pink-200">
                    <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                    {arStatus === 'loading'
                      ? 'AI 얼굴 인식 로딩 중...'
                      : arStatus === 'error'
                        ? 'AI 모델 로딩 실패'
                        : isDemo
                          ? 'AI AR 활성 (데모)'
                          : detectedFaceCount > 0
                            ? `AI 얼굴 인식 ${detectedFaceCount}명`
                            : '얼굴을 카메라에 비춰주세요'}
                  </span>
                )}
              </div>

              <div className="px-4 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 font-display font-black text-sm tracking-wide">
                SHOT{' '}
                <span className="text-pink-400">
                  {String(currentShotDisplay).padStart(2, '0')}
                </span>{' '}
                / {settings.totalShots}
              </div>
            </div>

            {/* Center Countdown Display */}
            {sessionState === 'counting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div
                  key={`${shots.length}-${countdown}`}
                  className="animate-countdown-pop flex flex-col items-center"
                >
                  <span className="font-display font-black text-[110px] sm:text-[148px] leading-none text-white drop-shadow-[0_10px_30px_rgba(0,0,0,0.75)]">
                    {countdown}
                  </span>
                  <span className="mt-1 px-4 py-1 rounded-full bg-black/55 backdrop-blur-sm text-sm font-bold text-pink-200">
                    움직여도 좋아요! 라이브 컷 녹화 중
                  </span>
                </div>
              </div>
            )}

            {/* Paused Overlay */}
            {sessionState === 'paused' && (
              <div className="absolute inset-0 bg-black/55 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                <span className="text-3xl font-black">일시정지됨</span>
                <p className="text-sm text-zinc-300">포즈를 준비한 뒤 이어서 촬영해 주세요!</p>
              </div>
            )}

            {/* Finishing Overlay */}
            {sessionState === 'finishing' && (
              <div className="absolute inset-0 bg-black/70 backdrop-blur-md flex flex-col items-center justify-center gap-3">
                <CheckCircle2 className="w-16 h-16 text-emerald-400 animate-bounce" />
                <span className="text-2xl font-black">촬영 완료! 사진 고르러 이동해요 ✨</span>
              </div>
            )}

            {/* Human Pose Silhouette Guide Overlay (HTML-only, never burned into captured photos!) */}
            {showPoseSilhouette &&
              currentPose &&
              sessionState !== 'finishing' &&
              sessionState !== 'capturing' &&
              cameraStatus === 'ready' && (
                <div className="absolute inset-0 pb-16 pt-10 flex items-center justify-center pointer-events-none select-none z-[5]">
                  <PoseFigureSvg
                    figure={currentPose.figure}
                    variant="overlay"
                    className="h-[74%] max-w-[76%] opacity-85 drop-shadow-[0_0_16px_rgba(255,77,141,0.65)] transition-all duration-300"
                  />
                </div>
              )}

            {/* Live Pose Mission Banner (bottom of viewfinder) */}
            {currentPose && sessionState !== 'finishing' && (
              <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 shadow-xl">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br ${activeConcept.accentGradient} p-1.5 flex items-center justify-center shrink-0 shadow-lg`}
                  >
                    <PoseFigureSvg
                      figure={currentPose.figure}
                      variant="card"
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 text-left">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-white/15 text-[10px] font-black text-pink-200 shrink-0">
                        {activeConcept.emoji} {activeConcept.name} #{currentShotDisplay}
                      </span>
                      <span className="font-black text-sm sm:text-base text-white truncate">
                        {currentPose.title}
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-zinc-200/90 truncate mt-0.5">
                      {currentPose.tip}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {nextPose && (
                    <div className="hidden lg:flex flex-col items-end text-right px-2.5 py-1 rounded-xl bg-white/[0.08] border border-white/10">
                      <span className="text-[9px] font-bold text-zinc-400">다음 포즈 예고</span>
                      <span className="text-[11px] font-extrabold text-zinc-200">
                        {nextPose.emoji} {nextPose.title}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPoseSilhouette((v) => !v)}
                    title="화면 위 사람 실루엣 가이드 켜기/끄기"
                    className={`flex items-center gap-1 px-2.5 py-2 rounded-xl border text-[11px] font-bold active:scale-95 transition ${
                      showPoseSilhouette
                        ? 'bg-pink-500/25 border-pink-400/50 text-pink-100'
                        : 'bg-white/10 border-white/15 text-zinc-300'
                    }`}
                  >
                    {showPoseSilhouette ? (
                      <Eye className="w-3.5 h-3.5 text-pink-300" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                    )}
                    <span className="hidden sm:inline">실루엣</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPoseOffset((o) => o + 1)}
                    title="다른 포즈 추천받기"
                    className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 text-[11px] font-bold text-white active:scale-95 transition"
                  >
                    <Shuffle className="w-3.5 h-3.5 text-cyan-300" />
                    <span className="hidden sm:inline">다른 포즈</span>
                  </button>
                </div>
              </div>
            )}

            {/* Shutter Flash */}
            {flashKey > 0 && (
              <div
                key={flashKey}
                className="animate-shutter-flash absolute inset-0 bg-white pointer-events-none"
              />
            )}
            </div>
          </div>

          {/* Primary Touch Action Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 w-full shrink-0">
            {sessionState === 'idle' ? (
              <button
                disabled={cameraStatus !== 'ready'}
                onClick={handleStartSession}
                className="flex items-center justify-center gap-3 px-10 py-4 rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-600 hover:brightness-110 disabled:opacity-40 font-black text-lg sm:text-xl shadow-xl shadow-pink-500/30 active:scale-95 transition"
              >
                <Camera className="w-6 h-6" />
                {settings.totalShots}장 연속 촬영 시작하기
              </button>
            ) : (
              <>
                <button
                  onClick={handleInstantSnap}
                  disabled={sessionState !== 'counting'}
                  className="flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:brightness-110 disabled:opacity-40 font-black text-base shadow-lg shadow-pink-500/25 active:scale-95 transition"
                >
                  <Zap className="w-5 h-5" />
                  지금 바로 찰칵!
                </button>

                <button
                  onClick={handleTogglePause}
                  disabled={sessionState === 'capturing' || sessionState === 'finishing'}
                  className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/15 font-bold text-sm active:scale-95 transition"
                >
                  {sessionState === 'paused' ? (
                    <>
                      <Play className="w-4 h-4 text-emerald-400" />
                      이어서 촬영
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4 text-amber-300" />
                      잠시 멈춤
                    </>
                  )}
                </button>

                {shots.length >= 4 && (
                  <button
                    onClick={handleFinishEarly}
                    className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-bold text-sm active:scale-95 transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {shots.length}장으로 바로 고르기 →
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Shot Filmstrip Tray (Right on tablet landscape, bottom strip on portrait) */}
        <aside className="lg:w-[clamp(215px,22vw,300px)] shrink-0 flex flex-col bg-white/[0.04] border border-white/10 rounded-3xl p-3 min-h-[104px] lg:min-h-0">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-xs font-extrabold tracking-wider text-zinc-300 uppercase">
              촬영된 컷 ({shots.length}/{settings.totalShots})
            </span>
            <span className="text-[11px] text-zinc-400">자동 LIVE 클립 저장</span>
          </div>

          <div className="flex lg:grid lg:grid-cols-2 gap-2 overflow-x-auto lg:overflow-y-auto pb-1 lg:pb-0 flex-1">
            {Array.from({ length: settings.totalShots }).map((_, i) => {
              const shot = shots[i];
              const isCurrent = i === shots.length && sessionState !== 'idle' && sessionState !== 'finishing';
              return (
                <div
                  key={i}
                  className={`relative shrink-0 w-24 lg:w-full aspect-[4/3] rounded-xl overflow-hidden border transition ${
                    shot
                      ? 'border-pink-400/50 bg-zinc-900'
                      : isCurrent
                        ? 'border-pink-500 border-dashed bg-pink-500/10 animate-pulse'
                        : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  {shot ? (
                    <>
                      <img
                        src={shot.photoDataUrl}
                        alt={`컷 ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/70 text-[10px] font-black text-white">
                        #{i + 1}
                      </span>
                      {shot.clipUrl && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-pink-500/90 text-[9px] font-black tracking-wide">
                          LIVE
                        </span>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500">
                      <span className="font-display font-black text-sm">#{i + 1}</span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold text-pink-400 mt-0.5">촬영 중</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
