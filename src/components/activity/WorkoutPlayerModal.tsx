'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Clock,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { WorkoutSchedule } from '@/lib/types/database';
import { Button, ProgressBar } from '@/components/ui';
import styles from './WorkoutPlayer.module.css';

interface WorkoutStep {
  exerciseName: string;
  reps: string;
  setNumber: number;
  totalSets: number;
  roundNumber?: number;
  totalRounds?: number;
  restSeconds: number;
  weightKg?: number | null;
}

export function formatSecondsClock(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function buildWorkoutSteps(schedule: WorkoutSchedule): WorkoutStep[] {
  const steps: WorkoutStep[] = [];
  if (schedule.flowMode === 'circuit') {
    const maxRounds = Math.max(1, ...schedule.exercises.map((e) => Math.max(1, e.sets)));
    for (let r = 1; r <= maxRounds; r += 1) {
      for (const ex of schedule.exercises) {
        if (r <= Math.max(1, ex.sets)) {
          steps.push({
            exerciseName: ex.name,
            reps: ex.reps,
            setNumber: r,
            totalSets: Math.max(1, ex.sets),
            roundNumber: r,
            totalRounds: maxRounds,
            restSeconds: Math.max(0, ex.restSeconds || 0),
            weightKg: ex.weightKg,
          });
        }
      }
    }
  } else {
    for (const ex of schedule.exercises) {
      const total = Math.max(1, ex.sets);
      for (let s = 1; s <= total; s += 1) {
        steps.push({
          exerciseName: ex.name,
          reps: ex.reps,
          setNumber: s,
          totalSets: total,
          restSeconds: Math.max(0, ex.restSeconds || 0),
          weightKg: ex.weightKg,
        });
      }
    }
  }
  return steps;
}

function playRestChime(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.14, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.26);
    });
  } catch {
    // Ignore audio errors if device blocks autoplay
  }
}

interface WorkoutPlayerModalProps {
  schedule: WorkoutSchedule | null;
  onClose: () => void;
  onComplete: (schedule: WorkoutSchedule, durationMinutes: number, summaryNote: string) => Promise<void>;
}

export function WorkoutPlayerModal({ schedule, onClose, onComplete }: WorkoutPlayerModalProps) {
  const steps = useMemo(() => (schedule ? buildWorkoutSteps(schedule) : []), [schedule]);

  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<'work' | 'rest' | 'done'>('work');
  const [restRemainingSec, setRestRemainingSec] = useState(0);
  const [restPaused, setRestPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [savingLog, setSavingLog] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const startedAtRef = useRef<number>(Date.now());
  const restEndAtRef = useRef<number>(0);

  // Reset player whenever a new schedule is launched
  useEffect(() => {
    if (!schedule) return;
    startedAtRef.current = Date.now();
    setStepIdx(0);
    setPhase('work');
    setRestRemainingSec(0);
    setRestPaused(false);
    setElapsedSec(0);
  }, [schedule]);

  // Track total elapsed workout time
  useEffect(() => {
    if (!schedule || phase === 'done') return;
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [schedule, phase]);

  // Drift-free rest countdown using Date.now() deadline
  useEffect(() => {
    if (!schedule || phase !== 'rest' || restPaused) return;
    const id = setInterval(() => {
      const left = Math.ceil((restEndAtRef.current - Date.now()) / 1000);
      if (left <= 0) {
        setRestRemainingSec(0);
        if (soundOn) playRestChime();
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate([120, 70, 120]);
          } catch {
            // ignore
          }
        }
        setStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
        setPhase('work');
      } else {
        setRestRemainingSec(left);
      }
    }, 250);
    return () => clearInterval(id);
  }, [schedule, phase, restPaused, soundOn, steps.length]);

  if (!schedule || steps.length === 0) return null;

  const current = steps[stepIdx] || steps[0];
  const nextStep = steps[stepIdx + 1] || null;
  const isLastStep = stepIdx >= steps.length - 1;
  const progressPct =
    phase === 'done' ? 100 : Math.round(((stepIdx + (phase === 'rest' ? 0.5 : 0)) / steps.length) * 100);

  const handleSetDone = () => {
    if (isLastStep) {
      setPhase('done');
      return;
    }
    if (current.restSeconds > 0) {
      restEndAtRef.current = Date.now() + current.restSeconds * 1000;
      setRestRemainingSec(current.restSeconds);
      setRestPaused(false);
      setPhase('rest');
    } else {
      setStepIdx((prev) => prev + 1);
      setPhase('work');
    }
  };

  const handleTogglePauseRest = () => {
    if (restPaused) {
      restEndAtRef.current = Date.now() + restRemainingSec * 1000;
      setRestPaused(false);
    } else {
      setRestPaused(true);
    }
  };

  const handleAdd30s = () => {
    const nextSec = restRemainingSec + 30;
    setRestRemainingSec(nextSec);
    if (!restPaused) {
      restEndAtRef.current = Date.now() + nextSec * 1000;
    }
  };

  const handleSkipRest = () => {
    setStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
    setPhase('work');
    setRestPaused(false);
  };

  const handlePrevStep = () => {
    if (phase === 'rest') {
      setPhase('work');
      return;
    }
    if (stepIdx > 0) {
      setStepIdx((prev) => prev - 1);
      setPhase('work');
    }
  };

  const handleFinishAndLog = async () => {
    setSavingLog(true);
    try {
      const durationMinutes = Math.max(5, Math.round(elapsedSec / 60) || 10);
      const summaryNote = `${schedule.environment === 'home' ? 'Home' : 'Gym'} · ${
        schedule.flowMode === 'circuit' ? 'Circuit' : 'Straight Sets'
      } · ${steps.length} sets completed`;
      await onComplete(schedule, durationMinutes, summaryNote);
      onClose();
    } finally {
      setSavingLog(false);
    }
  };

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label="Workout player">
      <div className={`${styles.panel} anim-scale-in`}>
        <div className={styles.topBar}>
          <div className={styles.topMeta}>
            <span className={styles.eyebrow}>
              {schedule.environment === 'home' ? 'Home Workout' : 'Gym Workout'} ·{' '}
              {formatSecondsClock(elapsedSec)}
            </span>
            <h2 className={styles.title}>{schedule.title}</h2>
          </div>

          <div className={styles.topControls}>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => setSoundOn((v) => !v)}
              title={soundOn ? 'Mute rest chime' : 'Enable rest chime'}
              aria-label={soundOn ? 'Mute rest chime' : 'Enable rest chime'}
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={onClose}
              title="Close player"
              aria-label="Close player"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <ProgressBar
          value={progressPct}
          label={
            phase === 'done'
              ? `Completed all ${steps.length} sets`
              : `Step ${stepIdx + 1} of ${steps.length}`
          }
        />

        {phase === 'work' && (
          <>
            <div className={styles.stageCard}>
              <span className={styles.pillTag}>
                {schedule.flowMode === 'circuit' && current.roundNumber
                  ? `Round ${current.roundNumber} / ${current.totalRounds}`
                  : `Set ${current.setNumber} / ${current.totalSets}`}
              </span>
              <h3 className={styles.exerciseName}>{current.exerciseName}</h3>
              <span className={`${styles.repsBig} tabular-nums`}>
                {current.reps}
                {/\d$/.test(current.reps.trim()) ? ' reps' : ''}
                {current.weightKg ? ` · ${current.weightKg} kg` : ''}
              </span>
              {!isLastStep && current.restSeconds > 0 && (
                <span style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.68)' }}>
                  Rest after set: {formatSecondsClock(current.restSeconds)}
                </span>
              )}
            </div>

            {nextStep && (
              <div className={styles.nextBox}>
                <span>Next Up</span>
                <strong>
                  {nextStep.exerciseName} ({nextStep.reps}
                  {/\d$/.test(nextStep.reps.trim()) ? ' reps' : ''})
                </strong>
              </div>
            )}

            <Button
              type="button"
              variant="sage"
              className={styles.primaryBigBtn}
              onClick={handleSetDone}
            >
              <CheckCircle2 size={17} />
              <span>
                {isLastStep
                  ? 'Finish Final Set'
                  : current.restSeconds > 0
                    ? `Set Done → Start Rest (${formatSecondsClock(current.restSeconds)})`
                    : 'Set Done → Next Exercise'}
              </span>
            </Button>

            {stepIdx > 0 && (
              <div className={styles.controlsRow}>
                <Button type="button" variant="ghost" size="sm" onClick={handlePrevStep}>
                  <ChevronLeft size={14} />
                  <span>Previous Set</span>
                </Button>
              </div>
            )}
          </>
        )}

        {phase === 'rest' && (
          <>
            <div className={`${styles.stageCard} ${styles.stageCardRest}`}>
              <span className={styles.pillTag}>
                <Clock size={12} />
                <span>{restPaused ? 'Rest Paused' : 'Rest Timer'}</span>
              </span>
              <span className={`${styles.timerBig} tabular-nums`}>
                {formatSecondsClock(restRemainingSec)}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Recover, breathe, and hydrate before your next set.
              </span>
            </div>

            {nextStep && (
              <div className={styles.nextBox}>
                <span>Up Next</span>
                <strong>
                  {nextStep.exerciseName} · {nextStep.reps}
                  {/\d$/.test(nextStep.reps.trim()) ? ' reps' : ''}
                  {schedule.flowMode === 'circuit' && nextStep.roundNumber
                    ? ` (R${nextStep.roundNumber})`
                    : ` (Set ${nextStep.setNumber}/${nextStep.totalSets})`}
                </strong>
              </div>
            )}

            <div className={styles.controlsRow}>
              <Button type="button" variant="secondary" size="sm" onClick={handleTogglePauseRest}>
                {restPaused ? <Play size={14} /> : <Pause size={14} />}
                <span>{restPaused ? 'Resume' : 'Pause'}</span>
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={handleAdd30s}>
                <span>+30s</span>
              </Button>
              <Button type="button" variant="primary" size="sm" onClick={handleSkipRest}>
                <SkipForward size={14} />
                <span>Skip Rest</span>
              </Button>
            </div>
          </>
        )}

        {phase === 'done' && (
          <>
            <div className={styles.stageCard}>
              <span className={styles.pillTag}>Session Complete</span>
              <h3 className={styles.exerciseName}>Great Work!</h3>
              <span className={`${styles.repsBig} tabular-nums`}>
                {steps.length} sets · {formatSecondsClock(elapsedSec)}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.72)' }}>
                Log this session to update your weekly activity and Today&apos;s Balance.
              </span>
            </div>

            <Button
              type="button"
              variant="sage"
              loading={savingLog}
              className={styles.primaryBigBtn}
              onClick={handleFinishAndLog}
            >
              <CheckCircle2 size={17} />
              <span>Save to Activity History</span>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
