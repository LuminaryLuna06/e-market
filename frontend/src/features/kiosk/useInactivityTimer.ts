import { useCallback, useEffect, useRef, useState } from 'react';

interface UseInactivityTimerResult {
  secondsLeft: number;
  resetTimer: () => void;
}

/**
 * Auto-reset countdown hook for public Kiosk lookup screen.
 * Resets on user interaction and calls onTimeout when remaining time reaches 0.
 */
export function useInactivityTimer(
  timeoutMs: number,
  active: boolean,
  onTimeout: () => void,
): UseInactivityTimerResult {
  const totalSeconds = Math.max(1, Math.round(timeoutMs / 1000));
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const onTimeoutRef = useRef(onTimeout);

  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  const resetTimer = useCallback(() => {
    setSecondsLeft(totalSeconds);
  }, [totalSeconds]);

  useEffect(() => {
    if (!active) {
      setSecondsLeft(totalSeconds);
      return;
    }

    setSecondsLeft(totalSeconds);

    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          onTimeoutRef.current();
          return totalSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    const handleActivity = () => setSecondsLeft(totalSeconds);
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((eventName) => window.addEventListener(eventName, handleActivity, { passive: true }));

    return () => {
      window.clearInterval(intervalId);
      events.forEach((eventName) => window.removeEventListener(eventName, handleActivity));
    };
  }, [active, totalSeconds]);

  return { secondsLeft, resetTimer };
}
