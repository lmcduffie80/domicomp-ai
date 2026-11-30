import { useCallback, useMemo } from "react";
import { useAuth } from "@clerk/react";
import { makeApi } from "./api";

type Api = ReturnType<typeof makeApi>;

export function useApi() {
  const { getToken } = useAuth();

  const api = useMemo(() => makeApi(() => getToken()), [getToken]);

  const call = useCallback(
    async <T>(fn: (api: Api) => Promise<T>): Promise<T> => fn(api),
    [api]
  );

  return { api, call };
}
