"use client";

import { useState, useCallback, useEffect } from "react";
import { SessionView } from "@/components/session-view";
import { Onboarding, type VoiceKey } from "@/components/onboarding";
import styles from "./page.module.css";

type AppState =
  | "idle"
  | "onboarding"
  | "mic-prime"
  | "connecting"
  | "connected"
  | "ended"
  | "error"
  | "mic-denied"
  | "daily-limit";
type EndReason = "user" | "timer" | "disconnect";

interface SessionData {
  token: string;
  url: string;
  sessionId: string;
  roomName: string;
}

export default function Home() {
  const [state, setState] = useState<AppState>("idle");
  const [session, setSession] = useState<SessionData | null>(null);
  const [endReason, setEndReason] = useState<EndReason | null>(null);
  const [isReturning, setIsReturning] = useState(false);
  const [nickname, setNickname] = useState<string | null>(null);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    setIsReturning(safeGet("todak_has_session") === "true");
    setNickname(safeGet("todak_nickname"));
  }, []);

  const beginSession = useCallback(async () => {
    try {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        setState("mic-denied");
        return;
      }

      setState("connecting");

      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId: getDeviceId() }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        if (body?.error === "already_used_today") {
          setState("daily-limit");
          return;
        }
        throw new Error("start failed");
      }

      const data = await res.json();
      setSession(data);
      setEndReason(null);
      setState("connected");
      safeSet("todak_has_session", "true");
    } catch {
      setState("error");
    }
  }, []);

  const primeOrStart = useCallback(() => {
    if (safeGet("todak_mic_primed") === "true") {
      void beginSession();
    } else {
      setState("mic-prime");
    }
  }, [beginSession]);

  const handleStartTap = useCallback(() => {
    if (safeGet("todak_onboarded") === "true") {
      primeOrStart();
    } else {
      setState("onboarding");
    }
  }, [primeOrStart]);

  const handleOnboardingDone = useCallback(
    (nick: string, voice: VoiceKey) => {
      if (nick) safeSet("todak_nickname", nick);
      safeSet("todak_voice", voice);
      safeSet("todak_onboarded", "true");
      setNickname(nick || null);
      primeOrStart();
    },
    [primeOrStart],
  );

  const handleMicAllow = useCallback(() => {
    safeSet("todak_mic_primed", "true");
    void beginSession();
  }, [beginSession]);

  // 종료 전환 — 입자가 가라앉는 1.2s 후 종료 화면
  const endSession = useCallback((reason: EndReason) => {
    setEndReason(reason);
    setFadeOut(true);
    setTimeout(() => {
      setSession(null);
      setFadeOut(false);
      setState("ended");
    }, 1200);
  }, []);

  if (fadeOut && session) {
    return (
      <div className={styles.page}>
        <div className={styles.fadeOutVeil} aria-hidden="true" />
      </div>
    );
  }

  if (state === "connected" && session) {
    return (
      <SessionView
        token={session.token}
        url={session.url}
        onDisconnect={endSession}
      />
    );
  }

  if (state === "onboarding") {
    return <Onboarding onDone={handleOnboardingDone} />;
  }

  // H3 — 마이크 권한 사전 안내
  if (state === "mic-prime") {
    return (
      <div className={styles.page}>
        <div className={styles.veilWrap} aria-hidden="true">
          <div className={styles.veil} />
        </div>
        <p className={styles.noticeTitle}>
          목소리로 만나려면
          <br />
          마이크가 필요해.
        </p>
        <p className={styles.noticeBody}>
          네 말은 오늘 대화를 이어가는 데만 쓰여.
          <br />
          결이 열려 있는 동안에만 듣고 있을게.
        </p>
        <button className={styles.cta} onClick={handleMicAllow}>
          마이크 허용하기
        </button>
        <button className={styles.textLink} onClick={() => setState("idle")}>
          다음에 할게
        </button>
      </div>
    );
  }

  // H4 — 연결 중: 결이 맺히는 중
  if (state === "connecting") {
    return (
      <div className={styles.page}>
        <div className={styles.veilWrap} aria-hidden="true">
          <div className={styles.veilConnecting} />
        </div>
        <p className={styles.connectingStatus} role="status" aria-live="polite">
          결이 맺히는 중
        </p>
        <p className={styles.connectingHint}>곧 목소리가 들릴 거야</p>
      </div>
    );
  }

  // H10 — 대화 종료: 침전선과 인사
  if (state === "ended") {
    return (
      <div className={styles.page}>
        <div className={styles.sedimentLine} aria-hidden="true" />
        <p className={styles.endTitle} role="status">
          오늘은 여기까지만 두자.
          <br />잘 자{nickname ? `, ${nickname}` : ""}.
        </p>
        <p className={styles.endNote}>이제 화면을 닫아도 괜찮아.</p>
        {endReason === "disconnect" && (
          <button className={styles.textLink} onClick={handleStartTap}>
            다시 이야기하기
          </button>
        )}
      </div>
    );
  }

  // H12 — 오류
  if (state === "error") {
    return (
      <div className={styles.page}>
        <div className={styles.veilWrap} aria-hidden="true">
          <div className={styles.veilFlicker} />
        </div>
        <p className={styles.noticeTitle}>연결이 잠시 흔들리고 있어.</p>
        <p className={styles.noticeBody}>여기서 기다릴게. 곧 다시 이어질 거야.</p>
        <button className={styles.ctaOutline} onClick={() => void beginSession()}>
          지금 다시 연결하기
        </button>
      </div>
    );
  }

  // H12 변형 — 마이크 거부
  if (state === "mic-denied") {
    return (
      <div className={styles.page}>
        <div className={styles.veilWrap} aria-hidden="true">
          <div className={styles.veilFlicker} />
        </div>
        <p className={styles.noticeTitle}>마이크를 만날 수 없었어.</p>
        <p className={styles.noticeBody}>
          브라우저 설정에서 마이크를 허용한 뒤
          <br />
          다시 눌러줘. 여기서 기다리고 있을게.
        </p>
        <button className={styles.ctaOutline} onClick={() => void beginSession()}>
          다시 시도하기
        </button>
      </div>
    );
  }

  // 하루 1회 제한
  if (state === "daily-limit") {
    return (
      <div className={styles.page}>
        <div className={styles.veilWrap} aria-hidden="true">
          <div className={styles.veilDim} />
        </div>
        <p className={styles.noticeTitle}>오늘은 이미 이야기했어.</p>
        <p className={styles.noticeBody}>
          오늘 감정은 여기 두고 편하게 쉬어.
          <br />
          내일 밤, 같은 자리에서 기다릴게.
        </p>
      </div>
    );
  }

  // H1 첫 진입 / H11 재방문
  return (
    <div className={styles.page}>
      <div className={styles.wordmark}>토 닥</div>
      <div className={styles.veilWrap} aria-hidden="true">
        <div className={styles.veil} />
      </div>
      <div className={styles.heroBlock}>
        <p className={styles.hero}>
          {isReturning ? (
            "다시 왔네."
          ) : (
            <>
              오늘 밤, 여기서
              <br />
              기다리고 있었어.
            </>
          )}
        </p>
        <p className={styles.sub}>
          {isReturning
            ? "오늘은 어떤 하루였어?"
            : "잘 정리해서 말하지 않아도 괜찮아."}
        </p>
      </div>
      <button className={styles.cta} onClick={handleStartTap} aria-label="대화 시작">
        {isReturning ? "오늘 이야기 시작하기" : "목소리로 시작하기"}
      </button>
      {!isReturning && <p className={styles.ctaNote}>가입 없이, 바로.</p>}
    </div>
  );
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* 저장소 차단 환경 — 세션은 계속 진행 */
  }
}

function getDeviceId(): string {
  const key = "todak_device_id";
  let id = safeGet(key);
  if (!id) {
    id = crypto.randomUUID();
    safeSet(key, id);
  }
  return id;
}
