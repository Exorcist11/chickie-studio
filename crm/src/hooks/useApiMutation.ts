import { QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { notify } from "../components/ui/Notify";

interface ApiMutationOptions<TInput, TResult> {
  mutationFn: (input: TInput) => Promise<TResult>;
  successMessage?: string;
  invalidateKeys?: QueryKey[];
  onSuccess?: (result: TResult, input: TInput) => void;
}

/** Mutation chuẩn của CRM: báo kết quả bằng toast và làm mới dữ liệu liên quan. */
export const useApiMutation = <TInput = void, TResult = unknown>({
  mutationFn,
  successMessage,
  invalidateKeys = [],
  onSuccess,
}: ApiMutationOptions<TInput, TResult>) => {
  const queryClient = useQueryClient();

  return useMutation<TResult, Error, TInput>({
    mutationFn,
    onSuccess: (result, input) => {
      if (successMessage) notify.success(successMessage);
      invalidateKeys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      onSuccess?.(result, input);
    },
    onError: (error) => {
      notify.error(error.message);
    },
  });
};
