
import { axiosGet, axiosPost } from "./axios";
import { mailboxQueryKeyMap } from "./common/mailbox.queryKey";
import { ApiResponse, Mailbox, MailboxStats, MailboxStatus } from "@/types";
import { useMutation, useQuery } from "./hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/lib/toast";
import { AxiosResponse } from "axios";

const API_BASE_PATH = '/mailboxes';

export const useMailboxes = (
  data: { isEnabled?: boolean } = { isEnabled: true },
  retry?: number
) => {
  return useQuery({
    queryKey: mailboxQueryKeyMap.mailboxes(),
    queryFn: async () => axiosGet<ApiResponse<Mailbox[]>>(API_BASE_PATH),
    select: (res) => res.data.data,
    enabled: data?.isEnabled,
    refetchInterval: process.env.NEXT_PUBLIC_POLL_INTERVAL_MS ? parseInt(process.env.NEXT_PUBLIC_POLL_INTERVAL_MS) : 30000,
    retry
  });
};

export const useMailboxStatus = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationKey: mailboxQueryKeyMap.mailboxes(),
    mutationFn: async (data: {id: string, status: typeof MailboxStatus[keyof typeof MailboxStatus]}) => {
        const endpoint = data.status === MailboxStatus.ACTIVE ? 'pause' : 'resume';
        const response = await axiosPost(`${API_BASE_PATH}/${data.id}/${endpoint}`, {data});
        return response.data;
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: mailboxQueryKeyMap.mailboxes() });
      const previousMailboxes = queryClient.getQueryData<Mailbox[]>(mailboxQueryKeyMap.mailboxes());

      if (previousMailboxes) {
        queryClient.setQueryData<AxiosResponse<ApiResponse<Mailbox[]>>>(mailboxQueryKeyMap.mailboxes(), old => {
          return old?.data?.data?.map(m => m.id === variables.id ? { 
             ...m, 
             status: variables.status === MailboxStatus.ACTIVE ? MailboxStatus.PAUSED : MailboxStatus.ACTIVE 
          } : m);
        });
      }
      return { previousMailboxes };
    },
    onError: (err, variables, context: any) => {
      if (context?.previousMailboxes) {
        queryClient.setQueryData(mailboxQueryKeyMap.mailboxes(), context.previousMailboxes);
      }
      toast('Failed to update mailbox status', 'error');
    },
    onSuccess: () => {
      toast('Mailbox status updated successfully', 'success');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: mailboxQueryKeyMap.mailboxes() });
    },
  });
};

export const useMailboxRefreshHealth = () => {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationKey: mailboxQueryKeyMap.mailboxes(),
    mutationFn: async (data: {id: string}) => {
        const response = await axiosPost(`${API_BASE_PATH}/${data.id}/refresh-health`, {data});
        return response.data;
    },
    onSuccess: () => {
      success('Health check completed and refreshed');
      // queryClient.invalidateQueries({ queryKey: mailboxQueryKeyMap.mailboxes() });
    },
    onError: () => {
      error('Failed to refresh health check currently');
    }
  });
};

export const useCreateMailbox = () =>{
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ['create-mailbox'],
    mutationFn: async (data: {email: string; provider: string}) => {
      const response = await axiosPost(API_BASE_PATH, { data });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mailboxQueryKeyMap.mailboxes() });
    },
  })
}

export const useSendDirectEmail = () => {
  const { success, error } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { 
      mailboxId: string; 
      toEmail: string; 
      subject?: string; 
      message?: string; 
      useAI?: boolean 
    }) => {
      const { mailboxId, ...payload } = data;
      const response = await axiosPost(`${API_BASE_PATH}/${mailboxId}/send-direct`, { data: payload });
      return response.data;
    },
    onSuccess: () => {
      success('Email sent successfully');
      queryClient.invalidateQueries({ queryKey: mailboxQueryKeyMap.mailboxes() });
    },
    onError: (err: any) => {
      const message = err.response?.data?.message || 'Failed to send email';
      error(message);
    }
  });
};