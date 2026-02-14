import { useState, useRef, useCallback, useEffect } from 'react';
import { RefreshControl, type NativeSyntheticEvent, type NativeScrollEvent } from 'react-native';

const PULL_THRESHOLD = 70;
const HOLD_MS = 1500;

/**
 * Refresh only triggers when the user pulls down past PULL_THRESHOLD and holds
 */
export function useIntentionalRefresh(refreshCallback: () => Promise<void>) {
  const [refreshing, setRefreshing] = useState(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshCallback();
    } finally {
      setRefreshing(false);
    }
  }, [refreshCallback]);

  const onScrollForRefresh = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      if (y < -PULL_THRESHOLD) {
        if (!holdTimerRef.current) {
          holdTimerRef.current = setTimeout(() => {
            holdTimerRef.current = null;
            runRefresh();
          }, HOLD_MS);
        }
      } else {
        if (holdTimerRef.current) {
          clearTimeout(holdTimerRef.current);
          holdTimerRef.current = null;
        }
      }
    },
    [runRefresh],
  );

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    };
  }, []);

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => {}}
    />
  );

  return { refreshing, refreshControl, onScrollForRefresh };
}
