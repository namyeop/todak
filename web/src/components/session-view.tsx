"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useConnectionState,
  useLocalParticipant,
  useRoomContext,
  useTrackVolume,
  useVoiceAssistant,
} from "@livekit/components-react";
import { ConnectionState, type LocalAudioTrack } from "livekit-client";
import styles from "./session-view.module.css";

interface SessionViewProps {
  token: string;
  url: string;
  onDisconnect: (reason: "user" | "timer" | "disconnect") => void;
}

export function SessionView({ token, url, onDisconnect }: SessionViewProps) {
  return (
    <LiveKitRoom
      token={token}
      serverUrl={url}
      connect={true}
      audio={true}
    >
      <RoomAudioRenderer />
      <SessionUI onDisconnect={onDisconnect} />
    </LiveKitRoom>
  );
}

// H5 입자 — 위험 관리 원칙: 화면당 최대 6개, 내 발화에만 반응
const PARTICLES = [
  { left: "44%", bottom: 230, size: 3, color: "#dcd8e6", dur: 4.5, delay: 0 },
  { left: "55%", bottom: 250, size: 3, color: "#b9b0d6", dur: 5.5, delay: 1.3 },
  { left: "49%", bottom: 214, size: 2, color: "#ece9f4", dur: 6, delay: 2.6 },
  { left: "60%", bottom: 200, size: 2, color: "#a49dbb", dur: 5, delay: 3.6 },
  { left: "40%", bottom: 208, size: 2, color: "#c5bfd6", dur: 5.8, delay: 4.4 },
  { left: "52%", bottom: 242, size: 2, color: "#dcd8e6", dur: 4.8, delay: 5.2 },
];

function SessionUI({
  onDisconnect,
}: {
  onDisconnect: (reason: "user" | "timer" | "disconnect") => void;
}) {
  const room = useRoomContext();
  const connectionState = useConnectionState();
  const { agent, state: agentState, audioTrack } = useVoiceAssistant();
  const { localParticipant, microphoneTrack } = useLocalParticipant();
  const [elapsed, setElapsed] = useState(0);
  const wasConnected = useRef(false);
  const hasEnded = useRef(false);
  const disconnectReasonRef = useRef<"user" | "timer" | "disconnect">("disconnect");

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);

  // 에이전트가 한 번이라도 접속했는지 — 이전 렌더 정보 보존 패턴
  const [hadAgent, setHadAgent] = useState(false);
  if (agent && !hadAgent) {
    setHadAgent(true);
  }

  const waitingForAgent = !agent && !hadAgent;

  // 음량 — listening엔 내 목소리(입자·은빛), speaking엔 토닥 목소리(결 맥동)
  const agentVolume = useTrackVolume(audioTrack);
  const micVolume = useTrackVolume(
    microphoneTrack?.track as LocalAudioTrack | undefined,
  );

  useEffect(() => {
    if (hasEnded.current) return;
    if (connectionState === ConnectionState.Connected) {
      wasConnected.current = true;
    }
    if (wasConnected.current && connectionState === ConnectionState.Disconnected) {
      hasEnded.current = true;
      onDisconnect(disconnectReasonRef.current);
    }
  }, [connectionState, onDisconnect]);

  useEffect(() => {
    if (agent || !hadAgent || hasEnded.current) return;

    hasEnded.current = true;
    const reason = "disconnect";
    disconnectReasonRef.current = reason;
    void room.disconnect();
    onDisconnect(reason);
  }, [agent, hadAgent, onDisconnect, room]);

  useEffect(() => {
    if (connectionState !== ConnectionState.Connected) return;
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [connectionState]);

  // 타이머 종료 판단은 agent 측에서만 관리 (엔지니어링 리뷰 결정)

  const setMic = useCallback(
    (on: boolean) => {
      void localParticipant?.setMicrophoneEnabled(on);
    },
    [localParticipant],
  );

  const handleEnd = useCallback(() => {
    hasEnded.current = true;
    disconnectReasonRef.current = "user";
    room.disconnect();
    onDisconnect("user");
  }, [room, onDisconnect]);

  const handlePause = useCallback(() => {
    setPaused(true);
    setMic(false);
  }, [setMic]);

  const handleResume = useCallback(() => {
    setPaused(false);
    if (!muted) setMic(true);
  }, [muted, setMic]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setMic(!next);
      return next;
    });
  }, [setMic]);

  const minutes = Math.floor(elapsed / 60);
  const timeStr = minutes >= 1 ? `함께한 지 ${minutes}분` : "";

  const level = waitingForAgent
    ? 0
    : agentState === "speaking"
      ? Math.min(agentVolume, 1)
      : agentState === "listening"
        ? Math.min(micVolume, 1)
        : 0;

  const voiceActive = agentState === "listening" && !paused && level > 0.05;

  const veilClass = waitingForAgent
    ? styles.veilConnecting
    : agentState === "speaking"
      ? styles.veilSpeaking
      : agentState === "thinking"
        ? styles.veilThinking
        : styles.veilListening;

  // 발화 중엔 결이 토닥의 목소리 크기에 맞춰 미세하게 맥동
  const veilScale =
    agentState === "speaking" && !waitingForAgent ? 1 + level * 0.05 : 1;

  const statusText = (() => {
    if (waitingForAgent) return "결이 맺히는 중";
    if (connectionState === ConnectionState.Connecting) return "연결하고 있어";
    if (connectionState === ConnectionState.Reconnecting) return "다시 잇는 중";
    if (agentState === "listening") return "듣고 있어";
    if (agentState === "thinking") return "잠깐, 생각하고 있어";
    if (agentState === "speaking") return "토닥이 말하고 있어";
    return "";
  })();

  // H8 — 일시정지: 결의 호흡이 멈추고 마이크 완전 차단
  if (paused) {
    return (
      <div className={styles.page}>
        <div className={styles.veilWrap} aria-hidden="true">
          <div className={styles.veilPaused} />
        </div>
        <p className={styles.pausedTitle} role="status">
          잠시 쉬는 중
        </p>
        <p className={styles.pausedSub}>
          서두르지 않아도 돼. 여기서 기다리고 있을게.
        </p>
        <button className={styles.cta} onClick={handleResume}>
          다시 이야기하기
        </button>
        <button className={styles.textLink} onClick={handleEnd}>
          오늘은 여기까지 할게
        </button>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {timeStr && (
        <p className={styles.time} aria-hidden="true">
          {timeStr}
        </p>
      )}

      <div
        className={styles.veilWrap}
        style={{ transform: `translateX(-50%) scale(${veilScale})` }}
        role="status"
        aria-live="polite"
        aria-label={statusText || "대화 중"}
      >
        <div className={veilClass} aria-hidden="true">
          {agentState === "thinking" && !waitingForAgent && (
            <div className={styles.swirl} />
          )}
        </div>
      </div>

      {/* H5 — 내 음량이 하단 은빛으로 차오르고, 발화가 입자가 되어 떠오름 */}
      <div
        className={styles.bottomGlow}
        style={{
          opacity: agentState === "listening" ? 0.35 + level * 0.6 : 0,
          transform: `scaleY(${1 + (agentState === "listening" ? level : 0) * 0.35})`,
        }}
        aria-hidden="true"
      />
      <div
        className={styles.particles}
        style={{ opacity: voiceActive ? 1 : 0 }}
        aria-hidden="true"
      >
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className={styles.particle}
            style={{
              left: p.left,
              bottom: p.bottom,
              width: p.size,
              height: p.size,
              background: p.color,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      <p className={styles.status}>{statusText}</p>
      {agentState === "speaking" && (
        <p className={styles.hint}>끊고 말해도 괜찮아</p>
      )}
      {waitingForAgent && (
        <p className={styles.hint}>곧 목소리가 들릴 거야</p>
      )}

      <div className={styles.controls}>
        <div className={styles.control}>
          <button
            className={styles.controlButton}
            onClick={handlePause}
            aria-label="잠시 쉬어가기"
          >
            <span className={styles.iconPause} aria-hidden="true" />
          </button>
          <span className={styles.controlLabel}>쉬어가기</span>
        </div>
        <div className={styles.control}>
          <button
            className={`${styles.controlButton} ${muted ? styles.controlButtonActive : ""}`}
            onClick={toggleMute}
            aria-label={muted ? "음소거 해제" : "음소거"}
            aria-pressed={muted}
          >
            <span className={styles.iconMute} aria-hidden="true" />
          </button>
          <span className={styles.controlLabel}>
            {muted ? "소리 켜기" : "음소거"}
          </span>
        </div>
        <div className={styles.control}>
          <button
            className={`${styles.controlButton} ${styles.controlButtonEnd}`}
            onClick={handleEnd}
            aria-label="대화 마무리"
          >
            <span className={styles.iconEnd} aria-hidden="true" />
          </button>
          <span className={styles.controlLabel}>마무리</span>
        </div>
      </div>
    </div>
  );
}
