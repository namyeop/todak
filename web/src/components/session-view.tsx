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

function SessionUI({
  onDisconnect,
}: {
  onDisconnect: (reason: "user" | "timer" | "disconnect") => void;
}) {
  const room = useRoomContext();
  const connectionState = useConnectionState();
  const { agent, state: agentState, audioTrack } = useVoiceAssistant();
  const { microphoneTrack } = useLocalParticipant();
  const [elapsed, setElapsed] = useState(0);
  const wasConnected = useRef(false);
  const hasEnded = useRef(false);
  const disconnectReasonRef = useRef<"user" | "timer" | "disconnect">("disconnect");

  // 에이전트가 한 번이라도 접속했는지 — 이전 렌더 정보 보존 패턴
  const [hadAgent, setHadAgent] = useState(false);
  if (agent && !hadAgent) {
    setHadAgent(true);
  }

  // D6: 에이전트 대기 시간 추적 (한 번이라도 접속하면 대기 종료)
  const waitingForAgent = !agent && !hadAgent;
  const [waitElapsed, setWaitElapsed] = useState(0);

  // 오브 오디오 반응 — speaking엔 에이전트 목소리, listening엔 사용자 목소리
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

  // D6: 에이전트 대기 타이머
  useEffect(() => {
    if (!waitingForAgent) return;
    const interval = setInterval(() => setWaitElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [waitingForAgent]);

  // 타이머 종료 판단은 agent 측에서만 관리 (엔지니어링 리뷰 결정)

  const handleEnd = useCallback(() => {
    hasEnded.current = true;
    disconnectReasonRef.current = "user";
    room.disconnect();
    onDisconnect("user");
  }, [room, onDisconnect]);

  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  const timeStr = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  // D6: 에이전트 대기 중이면 호흡 오브 + 대기 메시지
  const orbClass = waitingForAgent
    ? styles.orbWaiting
    : agentState === "speaking"
      ? styles.orbSpeaking
      : agentState === "thinking"
        ? styles.orbThinking
        : agentState === "listening"
          ? styles.orbListening
          : styles.orb;

  // 실제 음량 → 오브 미세 반응 (호흡 리듬을 해치지 않도록 진폭은 작게)
  const level = waitingForAgent
    ? 0
    : agentState === "speaking"
      ? Math.min(agentVolume, 1)
      : agentState === "listening"
        ? Math.min(micVolume, 1)
        : 0;
  const orbScale = 1 + level * (agentState === "speaking" ? 0.06 : 0.03);
  const orbGlow =
    agentState === "speaking" && !waitingForAgent
      ? `0 0 ${60 + level * 60}px ${20 + level * 25}px rgba(200, 168, 130, ${
          0.05 + level * 0.09
        })`
      : undefined;

  // 화면 텍스트는 시스템 상태만 — 대화 상태는 오브의 움직임으로 표현
  const statusText = (() => {
    if (waitingForAgent) {
      return waitElapsed >= 10 ? "조금만 기다려주세요" : "준비하고 있어요...";
    }
    if (connectionState === ConnectionState.Connecting) return "연결 중";
    if (connectionState === ConnectionState.Reconnecting) return "다시 연결하는 중";
    if (agentState === "listening") return "듣고 있어요";
    return "";
  })();

  // D5: 스크린리더에는 대화 상태를 계속 전달
  const orbAriaLabel = (() => {
    if (waitingForAgent) return statusText;
    if (agentState === "listening") return "듣고 있어요";
    if (agentState === "thinking") return "생각하고 있어요";
    if (agentState === "speaking") return "말하고 있어요";
    return statusText || "대화 중";
  })();

  return (
    <div className={styles.page}>
      <p className={styles.time} aria-hidden="true">{timeStr}</p>

      {/* D5: aria-live로 오브 상태 변경 스크린리더에 전달 */}
      <div
        className={styles.orbWrap}
        style={{ transform: `scale(${orbScale})`, boxShadow: orbGlow }}
        role="status"
        aria-live="polite"
        aria-label={orbAriaLabel}
      >
        <div className={orbClass} aria-hidden="true" />
      </div>

      <p className={styles.status}>{statusText}</p>

      <button
        className={styles.end}
        onClick={handleEnd}
        aria-label="대화 종료"
      >
        그만할게
      </button>
    </div>
  );
}
