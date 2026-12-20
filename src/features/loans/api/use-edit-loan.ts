import { useMutation } from "convex/react";
import { useCallback, useMemo, useState } from "react";

import { api } from "../../../../convex/_generated/api";
import { Doc, Id } from "../../../../convex/_generated/dataModel";

type ReturnType = {
  id: Id<"loans">;
  debtorId: Id<"debtors">;
  principalCents: number;
  startDate: number;
  firstDueDate: number;
  installmentsCount: number;
  frequency: "WEEKLY" | "BIWEEKLY" | "MONTHLY";
  notes?: string;
};
type ResponseType = Doc<"loans"> | null;

type Options = {
  onSuccess?: (response: ResponseType) => void;
  onError?: (error: Error) => void;
  onSettled?: () => void;
  throwError?: boolean;
};

type Status = "loading" | "success" | "error" | "settled" | null;

export const useEditLoan = () => {
  const [data, setData] = useState<ResponseType>(null);
  const [error, setError] = useState<Error | null>(null);
  const [status, setStatus] = useState<Status>(null);

  const mutation = useMutation(api.loans.updateLoan);

  const isPending = useMemo(() => status === "loading", [status]);
  const isSuccess = useMemo(() => status === "success", [status]);
  const isError = useMemo(() => status === "error", [status]);
  const isSettled = useMemo(() => status === "settled", [status]);

  const mutate = useCallback(
    async (values: ReturnType, options: Options) => {
      try {
        // Reset state
        setData(null);
        setError(null);
        setStatus("loading");

        // Start loading

        const response = await mutation({
          loanId: values.id,
          debtorId: values.debtorId,
          notes: values.notes,
          principalCents: values.principalCents,
          startDate: values.startDate,
          firstDueDate: values.firstDueDate,
          installmentsCount: values.installmentsCount,
          frequency: values.frequency,
        });
        options?.onSuccess?.(response);
        setData(response);
        setStatus("success");
        return response;
      } catch (error) {
        setError(error as Error);
        setStatus("error");
        options?.onError?.(error as Error);
        if (options?.throwError) {
          throw error;
        }
      } finally {
        // End loading
        setStatus("settled");
        options?.onSettled?.();
        return null;
      }
    },
    [mutation]
  );

  return {
    mutate,
    data,
    error,
    status,
    isPending,
    isSuccess,
    isError,
    isSettled,
  };
};
