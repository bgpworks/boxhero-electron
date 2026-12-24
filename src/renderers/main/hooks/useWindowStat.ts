import { useEffect, useState } from "react";

import type { WindowStat } from "../../../electronAPI";

const useWindowStat = () => {
  const [windowStat, setWindowStat] = useState<WindowStat>({
    isMaximized: false,
    isFullScreen: false,
  });

  useEffect(() => {
    const { getWindowStat, onSyncWindowStat, offSyncWindowStat } =
      window.electronAPI.window;
    const listener = (_: unknown, stat: WindowStat) => setWindowStat(stat);

    getWindowStat().then(setWindowStat);
    onSyncWindowStat(listener);

    return () => offSyncWindowStat(listener);
  }, []);

  return windowStat;
};

export default useWindowStat;
