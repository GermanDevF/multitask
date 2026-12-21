import { useMutation } from "convex/react";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";
import { useCallback, useMemo, useState } from "react";

type Status = "loading" | "success" | "error" | null;

type Options<T> = {
  onSuccess?: (data: T) => void;
  onError?: (error: Error) => void;
  onSettled?: () => void;
  throwError?: boolean;
};

/** Envuelve una mutación de Convex con la forma estándar de hooks de mutación. */
export function useConvexMutation<M extends FunctionReference<"mutation">>(ref: M) {
  type Result = FunctionReturnType<M>;
  const [data, setData] = useState<Result | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [status, setStatus] = useState<Status>(null);

  const mutation = useMutation(ref) as unknown as (
    args: FunctionArgs<M>,
  ) => Promise<Result>;

  const isPending = useMemo(() => status === "loading", [status]);
  const isSuccess = useMemo(() => status === "success", [status]);
  const isError = useMemo(() => status === "error", [status]);
  const isSettled = useMemo(
    () => status === "success" || status === "error",
    [status],
  );

  const mutate = useCallback(
    async (values: FunctionArgs<M>, options: Options<Result> = {}) => {
      try {
        setData(null);
        setError(null);
        setStatus("loading");
        const response = await mutation(values);
        options.onSuccess?.(response);
        setData(response);
        setStatus("success");
        return response;
      } catch (err) {
        setError(err as Error);
        setStatus("error");
        options.onError?.(err as Error);
        if (options.throwError) throw err;
        return null;
      } finally {
        options.onSettled?.();
      }
    },
    [mutation],
  );

  return { mutate, data, error, status, isPending, isSuccess, isError, isSettled };
}
