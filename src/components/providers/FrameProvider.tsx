"use client";

import { sdk } from "@farcaster/miniapp-sdk";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

interface SafeAreaInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface MiniAppClient {
  platformType?: "web" | "mobile";
  clientFid: number;
  added: boolean;
  safeAreaInsets?: SafeAreaInsets;
  notificationDetails?: {
    url: string;
    token: string;
  };
}

interface MiniAppContext {
  user: {
    fid: number;
    username?: string;
    displayName?: string;
    pfpUrl?: string;
  };
  location?: Record<string, unknown>;
  client: MiniAppClient;
}

type FrameContextType = {
  context: MiniAppContext | Record<string, unknown> | null;
  isInMiniApp: boolean;
} | null;

const FrameContext = createContext<FrameContextType>(null);

export const useFrameContext = () => useContext(FrameContext);

export default function FrameProvider({ children }: { children: ReactNode }) {
  const [frameContext, setFrameContext] = useState<FrameContextType>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const inMiniApp = await sdk.isInMiniApp();
        let context: MiniAppContext | Record<string, unknown> | null = null;
        if (inMiniApp) {
          context = (await sdk.context) as unknown as MiniAppContext;
        }
        if (!cancelled) setFrameContext({ context, isInMiniApp: Boolean(inMiniApp) });
      } catch {
        if (!cancelled) setFrameContext({ context: null, isInMiniApp: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return <FrameContext.Provider value={frameContext}>{children}</FrameContext.Provider>;
}
