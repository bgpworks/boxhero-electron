import { useEffect, useState } from "react";

const useLoadingStat = () => {
  // 첫 로딩이 끝났다는 이벤트를 받기 전까지는 로딩 중으로 간주
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const { onSyncLoading, offSyncLoading } = window.electronAPI.loading;
    const listener = (_: unknown, loading: boolean) => setIsLoading(loading);

    onSyncLoading(listener);

    return () => offSyncLoading(listener);
  }, []);

  return isLoading;
};

export default useLoadingStat;
