
import { ApiResponse, LoginResponse } from '@/types';
import { axiosPost } from './axios';
import { useMutation } from './hooks';

const API_BASE_PATH = '/auth';

export const useGetAccessToken = () => {
  return useMutation({
    mutationKey: ['access_token'],
    mutationFn: async (data: {email: string, password: string}) => {
          const response = await axiosPost<ApiResponse<LoginResponse>>(`${API_BASE_PATH}/login`, {data});
          return response.data;
        },
  });
};

