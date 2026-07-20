"use client";

import { useState } from "react";
import styles from "./onboarding.module.css";

export type VoiceKey = "mist" | "silk" | "breath";

const VOICES: {
  key: VoiceKey;
  name: string;
  tone: string;
  desc: string;
  swatchClass: "swatchMist" | "swatchSilk" | "swatchBreath";
}[] = [
  { key: "mist", name: "안개", tone: "맑고 차분하게", desc: "이른 새벽 공기처럼, 담백한 온도", swatchClass: "swatchMist" },
  { key: "silk", name: "비단", tone: "낮고 안정되게", desc: "무게가 실린 결, 느긋한 온도", swatchClass: "swatchSilk" },
  { key: "breath", name: "숨", tone: "조금 더 다정하게", desc: "온기가 도는 결, 말끝이 부드러움", swatchClass: "swatchBreath" },
];

export function Onboarding({
  onDone,
}: {
  onDone: (nickname: string, voice: VoiceKey) => void;
}) {
  const [nickname, setNickname] = useState("");
  const [voice, setVoice] = useState<VoiceKey>("mist");

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h2 className={styles.title}>토닥을 너에게 맞출게.</h2>
        <p className={styles.subtitle}>둘 다 나중에 언제든 바꿀 수 있어.</p>
      </div>

      <label className={styles.field}>
        <span className={styles.label}>
          어떻게 불러줄까? <em className={styles.optional}>(선택)</em>
        </span>
        <input
          className={styles.input}
          value={nickname}
          maxLength={12}
          placeholder="예: 지안"
          onChange={(e) => setNickname(e.target.value)}
        />
      </label>

      <div className={styles.field} role="radiogroup" aria-label="목소리 선택">
        <span className={styles.label}>어떤 결의 목소리가 좋아?</span>
        {VOICES.map((v) => (
          <button
            key={v.key}
            type="button"
            role="radio"
            aria-checked={voice === v.key}
            className={`${styles.voiceCard} ${voice === v.key ? styles.voiceCardActive : ""}`}
            onClick={() => setVoice(v.key)}
          >
            <span className={`${styles.swatch} ${styles[v.swatchClass]}`} aria-hidden="true" />
            <span className={styles.voiceMeta}>
              <span className={styles.voiceName}>
                {v.name} — {v.tone}
              </span>
              <span className={styles.voiceDesc}>{v.desc}</span>
            </span>
          </button>
        ))}
      </div>

      <button className={styles.cta} onClick={() => onDone(nickname.trim(), voice)}>
        이제 이야기하자
      </button>
    </div>
  );
}
