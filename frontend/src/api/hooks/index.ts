import {
  DefaultError,
  MutationFunctionContext,
  QueryFunction,
  type QueryFunctionContext,
  type QueryKey,
  type UseMutationOptions,
  type UseMutationResult,
  type UseQueryOptions,
  type UseQueryResult as UseQueryResultRQ,
  useMutation as useMutationRQ,
  useQuery as useQueryRQ
} from '@tanstack/react-query';
import { AxiosError } from 'axios';

export type UseQueryResult<
  TData = unknown,
  TError = AxiosError | DefaultError
> = UseQueryResultRQ<TData, TError>;

export const useMutation = <
  TData = unknown,
  TError = AxiosError | DefaultError,
  TVariables = void,
  TOnMutateResult = unknown
>(
  options: UseMutationOptions<TData, TError, TVariables, TOnMutateResult>
): UseMutationResult<TData, TError, TVariables, TOnMutateResult> => {
  const mutationFn = options.mutationFn;
  return useMutationRQ({
    ...options,
    ...(mutationFn && {
      mutationFn: async (variables: TVariables, context: MutationFunctionContext): Promise<TData> => {
        return await mutationFn(variables, context);
      }
    }),
    onError: (error) => {
      throw error;
    }
  });
};

export const useQuery = <
  TQueryFnData = unknown,
  TError = AxiosError | DefaultError,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey
>(
  options: UseQueryOptions<TQueryFnData, TError, TData, TQueryKey> & {
    queryFn?: QueryFunction<TQueryFnData, TQueryKey>;
    cacheTime?: number;
    staleTime?: number;
  }
): UseQueryResult<TData, TError> => {
  const queryFn = options.queryFn;
  return useQueryRQ({
    ...options,
    ...(queryFn && {
      queryFn: async (context: QueryFunctionContext<TQueryKey>) =>
        queryFn(context)
    })
  });
};
