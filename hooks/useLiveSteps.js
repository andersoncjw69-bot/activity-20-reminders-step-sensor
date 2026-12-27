import { useEffect, useState } from 'react';
import { Pedometer } from 'expo-sensors';

export function useLiveSteps() {
  const [liveSteps, setLiveSteps] = useState(0);
  const [status, setStatus] = useState('checking');
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let subscription = null;

    const startWatching = async () => {
      try {
        const available = await Pedometer.isAvailableAsync();
        if (cancelled) return;
        if (!available) {
          setStatus('unavailable');
          return;
        }

        let permission = await Pedometer.getPermissionsAsync();
        if (!permission.granted && permission.canAskAgain) {
          permission = await Pedometer.requestPermissionsAsync();
        }
        if (cancelled) return;
        if (!permission.granted) {
          setStatus(permission.canAskAgain ? 'denied' : 'blocked');
          setError(
            permission.canAskAgain
              ? 'Motion permission was not granted.'
              : 'Motion permission is blocked. Enable it in your device settings.'
          );
          return;
        }

        subscription = Pedometer.watchStepCount(({ steps }) => {
          if (!cancelled) setLiveSteps(steps);
        });
        if (cancelled) {
          subscription.remove();
          subscription = null;
          return;
        }
        setStatus('active');
        setError(null);
      } catch (caughtError) {
        if (cancelled) return;
        setStatus('unavailable');
        setError(caughtError instanceof Error ? caughtError.message : 'Could not start the step sensor.');
      }
    };

    startWatching();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  return { liveSteps, status, error };
}
