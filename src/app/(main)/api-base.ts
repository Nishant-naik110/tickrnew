 
"use client";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient, QueryObserverResult } from "@tanstack/react-query";
const handleUnauthorized = () => {
  const currentPath = window.location.pathname;
  if (currentPath !== '/') {
    localStorage.setItem('redirectPath', currentPath);
  }
  localStorage.clear();
  window.location.href = '/';
};
 
export interface UseApiOptions {
  enabled?: boolean;
  staleTime?: number;        
  cacheTime?: number;      
  queryKey?: string[];    
  headers?: Record<string, string>;
  refetchOnMount?: boolean | "always";
  refetchOnWindowFocus?: boolean | "always";
  refetchInterval?: number;
}
 
/**
* Generic API hook using React Query
*/
export const useApi = <T = any>(
  url: string,
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
  payload?: any,
  options?: UseApiOptions
) => {
  const [isMounted, setIsMounted] = useState(false);
  const [token, setToken] = useState<string>("");
  const queryClient = useQueryClient();
 
  useEffect(() => {
    setIsMounted(true);
    const storedToken = localStorage.getItem("IDToken") || "";
    setToken(storedToken);
  }, []);
 
  const queryKey = options?.queryKey || [url, method, JSON.stringify(payload)];
 
  const query = useQuery<T>({
    queryKey,
    queryFn: async () => {
      // Get fresh token on each API call to ensure it's current
      const freshToken = localStorage.getItem("IDToken") || token || "";
      if (!freshToken && method !== "GET") {
        throw new Error("No authentication token available");
      }
      
      const controller = new AbortController();
      let finalUrl = url;
 
      const isFormData = payload instanceof FormData;
      
      const config: RequestInit = {
        method,
        headers: {
          ...(isFormData ? {} : { "Content-Type": "application/json" }),
          ...(freshToken && { Authorization: `${freshToken}` }),
          ...options?.headers,
        },
        signal: controller.signal,
      };

      if (method === "GET" && payload) {
        const query = new URLSearchParams(payload).toString();
        finalUrl = `${url}?${query}`;
      } else if (method !== "GET" && payload) {
        config.body = isFormData ? payload : JSON.stringify(payload);
      }
 
      const response = await fetch(finalUrl, config);
 
      if (!response.ok) {
        if (response.status === 401) handleUnauthorized();
        throw new Error(`HTTP ${response.status} - ${response.statusText}`);
      }
 
      return response.json();
    },
    enabled:
      options?.enabled !== false &&
      isMounted &&
      (method === "GET" ? true : !!(token || (typeof window !== "undefined" && localStorage.getItem("IDToken")))),
    staleTime: options?.staleTime ?? 5 * 60 * 1000,   // 5 min default
    gcTime: options?.cacheTime ?? 10 * 60 * 1000,  // 10 min default
    refetchOnMount: options?.refetchOnMount ?? false,
   
    retry: (failureCount, error) => {
      if (error instanceof Error && error.message.includes("401")) return false;
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  }) as QueryObserverResult<T, Error>;
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKey });
 
  return { ...query, invalidate };
};
 
 
 