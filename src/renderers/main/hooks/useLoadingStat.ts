import { useEffect, useState } from "react";

const useLoadingStat = () => {
  // 첫 로딩이 끝났다는 이벤트를 받기 전까지는 로딩 중으로 간주
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const listener = (_: unknown, loadingFromEvent: boolean) => {
      setLoading(loadingFromEvent);
    };

    window.electronAPI.loading.onSyncLoading(listener);

    return () => {
      window.electronAPI.loading.offSyncLoading(listener);
    };
  }, [setLoading]);

  return { loading };
};

export default useLoadingStat;
