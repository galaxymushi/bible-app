import { useCallback, useRef, useState } from "react";

export type Recorder = {
  recording: boolean;
  error: string | null;
  start: () => Promise<boolean>;
  stop: () => Promise<Blob | null>;
};

export function useRecorder(): Recorder {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mrRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const resolveRef = useRef<((b: Blob | null) => void) | null>(null);

  const start = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone not supported on this device.");
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        resolveRef.current?.(blob);
        resolveRef.current = null;
      };
      mr.start();
      mrRef.current = mr;
      setRecording(true);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Microphone permission denied.");
      return false;
    }
  }, []);

  const stop = useCallback(async () => {
    const mr = mrRef.current;
    if (!mr) return null;
    return new Promise<Blob | null>((resolve) => {
      resolveRef.current = resolve;
      try {
        mr.stop();
      } catch {
        resolve(null);
      }
      setRecording(false);
      mrRef.current = null;
    });
  }, []);

  return { recording, error, start, stop };
}

export const micSupported = () =>
  typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
