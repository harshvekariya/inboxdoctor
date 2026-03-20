import { ErrorResponse } from '@/types';
import { AxiosError } from 'axios';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const jsonParse = <T>(jsonString: string, defaultValue: T): T => {
  try {
    return JSON.parse(jsonString) as T;
  } catch {
    return defaultValue;
  }
};

export const jsonStringify = <T>(value: T, defaultValue: ''): string => {
  try {
    return JSON.stringify(value);
  } catch {
    return defaultValue;
  }
};

export const storageHelper = (type: 'local' | 'session' = 'local') => {
  const storage = type === 'session' ? sessionStorage : localStorage;
  // Store data
  return {
    setItem: <T>(key: string, data: T, storageType = 'local'): void => {
      try {
        const jsonData = jsonStringify(data, '');
        if (storageType === 'local') storage.setItem(key, jsonData);
      } catch {
        // Handle storage errors silently or log them
      }
    },

    // Retrieve data with optional default value
    getItem: <T>(key: string, defaultValue: T) => {
      const storedData = storage.getItem(key);
      if (!storedData) {
        return defaultValue; // Return the default value if no data is found
      }
      return jsonParse(storedData?.toString(), defaultValue);
    },

    // Remove data
    removeItem: (key: string): void => {
      try {
        storage.removeItem(key);
      } catch {
        // Handle errors silently
      }
    }
  };
};

const TOKEN_KEY = process.env.NEXT_PUBLIC_TOKEN_KEY || 'inbox-doctor-token';

export const setToken = (token: string) => {
  if (typeof window !== 'undefined') {
    storageHelper().setItem(TOKEN_KEY, token);
  }
};

export const getToken = () => {
  if (typeof window !== 'undefined') {
    return storageHelper().getItem(TOKEN_KEY, '');
  }
  return null;
};

export const removeToken = () => {
  if (typeof window !== 'undefined') {
    storageHelper().removeItem(TOKEN_KEY);
    window.location.href = '/login';
  }
};

export const getUserTimeZone = () => {
  if ('Intl' in window && Intl !== undefined) {
    // Get the user's time zone
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
  // Fallback for browsers that don't support Intl
  return 'UTC';
};

export const extractErrors = (error: ErrorResponse): string => {
  let message = '';

  if (error instanceof AxiosError) {
    message =
      typeof error.response?.data?.message === 'string'
        ? error.response?.data?.message
        : error.response?.data?.message?.[0] ||
          error.message ||
          error.toString?.();
  } else if (error instanceof Error) {
    message = error.message;
  } else if (typeof error === 'string') {
    message = error;
  }

  if (typeof message === 'object' && message !== null) {
    const errors: string[] = [];
    Object.values(message).forEach((errorMessages) => {
      errors.push(...(errorMessages as string[]));
    });
    return errors?.[0] || 'Something went wrong';
  }
  return message || 'Something went wrong';
};