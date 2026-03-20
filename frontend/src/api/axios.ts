import { getToken, getUserTimeZone, removeToken } from '@/lib/utils';
import axios, { AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

axios.defaults.baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5005/api';

export const axiosGet = async <T = unknown>(
  url: string,
  config?: AxiosRequestConfig<object>
) => axios.get<T>(url, { ...config });

export const axiosPost = async <T = unknown>(
  url: string,
  { data, ...config }: { data?: object } & AxiosRequestConfig<object>
) => axios.post<T>(url, data, config);

export const axiosPatch = async (
  url: string,
  { data, ...config }: { data?: object } & AxiosRequestConfig<object>
) => axios.patch(url, data, config);

export const axiosPut = async (
  url: string,
  { data, ...config }: { data?: object } & AxiosRequestConfig<object>
) => axios.put(url, data, config);

export const axiosDelete = async (
  url: string,
  config?: AxiosRequestConfig<object>
) => axios.delete(url, config);


axios.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    config.headers.TimeZone = getUserTimeZone();
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Auto logout on unauthorized
      removeToken();
    }
    return Promise.reject(error);
  }
);

export default axios;
