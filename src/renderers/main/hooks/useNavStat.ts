import { useEffect, useState } from "react";

import type { NavStat } from "../../../electronAPI";

const useNavStat = () => {
  const [navStat, setNavStat] = useState<NavStat>({
    canGoBack: false,
    canGoForward: false,
  });

  useEffect(() => {
    const { onSyncNav, offSyncNav } = window.electronAPI.navigation;
    const listener = (_: unknown, stat: NavStat) => setNavStat(stat);

    onSyncNav(listener);

    return () => offSyncNav(listener);
  }, []);

  return navStat;
};

export default useNavStat;
