"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
} from "react";
import { sdk } from "@farcaster/miniapp-sdk";

// Types
export interface AuthUser {
  fid: number;
  username: string | null;
  displayName: string | null;
  pfpUrl: string | null;
  custodyAddress: string | null;
  neynarScore: number;
  isValidScore: boolean;
  verifiedAddresses: {
    ethAddresses: string[];
    solAddresses: string[];
  };
  // Cryptographic authentication data (from useAuthenticate)
  signature?: string;
  message?: string;
}

// Authenticated user type for cryptographic proof
interface AuthenticatedUser {
  fid: string;
  signature: string;
  message: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isValidatingScore: boolean;
  isInFarcasterApp: boolean;
  isCheckingContext: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => void;
  validateScore: () => Promise<boolean>;
  refreshUser: () => Promise<void>;
  // Cryptographic authentication for secure operations
  authenticatedUser: AuthenticatedUser | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Minimum score required (0.28)
const MIN_SCORE = 0.28;

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authenticatedUser, setAuthenticatedUser] =
    useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isValidatingScore, setIsValidatingScore] = useState(false);
  const [isInFarcasterApp, setIsInFarcasterApp] = useState(false);
  const [isCheckingContext, setIsCheckingContext] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Farcaster host context (set once on mount, from the mini app SDK).
  const [context, setContext] = useState<{ user?: { fid?: number } } | null>(null);

  useEffect(() => {
    let cancelled = false;
    sdk.context
      .then((c) => {
        if (!cancelled) setContext(c as unknown as { user?: { fid?: number } });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Helper function to login with FID
  const loginWithFid = useCallback(
    async (
      fid: number,
      authData?: { signature?: string; message?: string }
    ): Promise<boolean> => {
      console.log("[Auth] Logging in with FID:", fid);

      try {
        // Validate with Neynar and get user data
        const validateResponse = await fetch("/api/user/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fid }),
        });

        const validateData = await validateResponse.json();
        console.log("[Auth] Neynar validation response:", validateData);

        if (!validateResponse.ok) {
          const errorMsg = validateData.error || "Failed to validate user";
          console.error("[Auth] Validation failed:", errorMsg);
          setError(errorMsg);
          return false;
        }

        // Create user object
        const newUser: AuthUser = {
          fid,
          username: validateData.user?.username || null,
          displayName: validateData.user?.displayName || null,
          pfpUrl: validateData.user?.pfpUrl || null,
          custodyAddress: validateData.user?.custodyAddress || null,
          neynarScore: validateData.score || 0,
          isValidScore: validateData.valid || false,
          verifiedAddresses: {
            ethAddresses: [],
            solAddresses: [],
          },
          // Include cryptographic auth data if available
          signature: authData?.signature,
          message: authData?.message,
        };

        console.log("[Auth] Created user object:", newUser);
        setUser(newUser);
        localStorage.setItem("santa_chain_user", JSON.stringify(newUser));

        // Store authenticated user data if available
        if (authData?.signature && authData?.message) {
          const authUser: AuthenticatedUser = {
            fid: fid.toString(),
            signature: authData.signature,
            message: authData.message,
          };
          setAuthenticatedUser(authUser);
        }

        // Show warning if score is too low
        if (!validateData.valid) {
          setError(
            `Your Neynar score (${(validateData.score || 0).toFixed(
              2
            )}) is below the minimum required (${MIN_SCORE}). You can view chains but cannot participate.`
          );
        }

        return true;
      } catch (err) {
        console.error("[Auth] Login with FID error:", err);
        setError(
          `Login failed: ${
            err instanceof Error ? err.message : "Unknown error"
          }`
        );
        return false;
      }
    },
    []
  );

  // Check for Farcaster context and auto-login on mount
  useEffect(() => {
    const checkFarcasterContext = async () => {
      console.log("[Auth] Checking Farcaster context...");
      setIsCheckingContext(true);

      // First check localStorage for existing session
      const storedUser = localStorage.getItem("santa_chain_user");
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
          console.log("[Auth] Restored user from localStorage:", parsed.fid);

          // Restore authenticated user data if available
          if (parsed.signature && parsed.message) {
            setAuthenticatedUser({
              fid: parsed.fid.toString(),
              signature: parsed.signature,
              message: parsed.message,
            });
          }
        } catch (e) {
          localStorage.removeItem("santa_chain_user");
        }
      }

      // Check if we're inside Farcaster app using MiniKit context first
      if (context?.user?.fid) {
        console.log(
          "[Auth] Running inside Farcaster app with FID (MiniKit context):",
          context.user.fid
        );
        setIsInFarcasterApp(true);

        // Auto-login if not already logged in
        if (!storedUser) {
          setIsLoading(true);
          await loginWithFid(context.user.fid);
          setIsLoading(false);
        }
        setIsCheckingContext(false);
        return;
      }

      // Fallback: Check SDK context
      try {
        const sdkContext = await sdk.context;
        console.log("[Auth] SDK context:", JSON.stringify(sdkContext, null, 2));

        if (sdkContext?.user?.fid) {
          console.log(
            "[Auth] Running inside Farcaster app with FID (SDK context):",
            sdkContext.user.fid
          );
          setIsInFarcasterApp(true);

          // Auto-login if not already logged in
          if (!storedUser) {
            setIsLoading(true);
            await loginWithFid(sdkContext.user.fid);
            setIsLoading(false);
          }
        } else {
          console.log(
            "[Auth] Not running inside Farcaster app (no context or FID)"
          );
          setIsInFarcasterApp(false);
        }
      } catch (err) {
        console.log("[Auth] Error checking Farcaster context:", err);
        setIsInFarcasterApp(false);
      }

      setIsCheckingContext(false);
    };

    checkFarcasterContext();
  }, [loginWithFid, context]);

  // Validate user's Neynar score
  const validateScore = useCallback(async (): Promise<boolean> => {
    if (!user) return false;

    setIsValidatingScore(true);
    setError(null);

    try {
      const response = await fetch(`/api/user/validate?fid=${user.fid}`);
      const data = await response.json();

      if (data.valid) {
        const updatedUser = {
          ...user,
          neynarScore: data.score,
          isValidScore: true,
        };
        setUser(updatedUser);
        localStorage.setItem("santa_chain_user", JSON.stringify(updatedUser));
        return true;
      } else {
        const updatedUser = {
          ...user,
          neynarScore: data.score,
          isValidScore: false,
        };
        setUser(updatedUser);
        localStorage.setItem("santa_chain_user", JSON.stringify(updatedUser));
        setError(
          data.error ||
            `Your Neynar score (${data.score.toFixed(
              2
            )}) is below the minimum required (${MIN_SCORE})`
        );
        return false;
      }
    } catch (err) {
      setError("Failed to validate user score");
      return false;
    } finally {
      setIsValidatingScore(false);
    }
  }, [user]);

  // Refresh user data from Neynar
  const refreshUser = useCallback(async (): Promise<void> => {
    if (!user) return;

    try {
      const response = await fetch("/api/user/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fid: user.fid }),
      });

      const data = await response.json();

      if (data.valid && data.user) {
        const updatedUser: AuthUser = {
          fid: data.user.fid,
          username: data.user.username,
          displayName: data.user.displayName,
          pfpUrl: data.user.pfpUrl,
          custodyAddress: data.user.custodyAddress,
          neynarScore: data.score,
          isValidScore: data.valid,
          verifiedAddresses: {
            ethAddresses: [],
            solAddresses: [],
          },
          // Preserve existing auth data
          signature: user.signature,
          message: user.message,
        };
        setUser(updatedUser);
        localStorage.setItem("santa_chain_user", JSON.stringify(updatedUser));
      }
    } catch (err) {
      console.error("Failed to refresh user:", err);
    }
  }, [user]);

  // Sign in with Farcaster. Inside a Farcaster client the host gives us the
  // account in context; otherwise ask the host to sign a SIWF message.
  const signIn = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log("[Auth] Starting sign-in process...");

      // 1. The host context already tells us who is signed in.
      if (context?.user?.fid) {
        console.log("[Auth] Found FID in host context:", context.user.fid);
        await loginWithFid(context.user.fid);
        setIsInFarcasterApp(true);
        return;
      }

      try {
        const sdkContext = await sdk.context;
        if (sdkContext?.user?.fid) {
          console.log("[Auth] Found FID in SDK context:", sdkContext.user.fid);
          setContext(sdkContext as unknown as { user?: { fid?: number } });
          await loginWithFid(sdkContext.user.fid);
          setIsInFarcasterApp(true);
          return;
        }
      } catch (contextError) {
        console.log("[Auth] No SDK context available:", contextError);
      }

      // 2. Ask the host to sign a Sign-In-With-Farcaster message (no wallet).
      try {
        const nonceBytes = crypto.getRandomValues(new Uint8Array(8));
        const nonce = Array.from(nonceBytes)
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        console.log("[Auth] Calling sdk.actions.signIn...");
        const result = await sdk.actions.signIn({ nonce });
        const sdkContext = await sdk.context;
        const fid = sdkContext?.user?.fid;
        if (fid) {
          await loginWithFid(fid, {
            signature: result?.signature,
            message: result?.message,
          });
          setIsInFarcasterApp(true);
          return;
        }
      } catch (signInError) {
        console.log("[Auth] Host signIn failed:", signInError);
      }

      setError(
        "Could not verify your Farcaster identity. Open this app inside a Farcaster client to sign in."
      );
    } catch (err) {
      console.error("[Auth] Sign-in error:", err);
      setError(
        `Sign-in failed: ${
          err instanceof Error ? err.message : "Unknown error"
        }`
      );
    } finally {
      setIsLoading(false);
    }
  }, [context, loginWithFid]);

  // Sign out
  const signOut = useCallback(() => {
    setUser(null);
    setAuthenticatedUser(null);
    setError(null);
    localStorage.removeItem("santa_chain_user");
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    isValidatingScore,
    isInFarcasterApp,
    isCheckingContext,
    error,
    signIn,
    signOut,
    validateScore,
    refreshUser,
    authenticatedUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook to use auth context
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// Hook to check if auth is ready (not loading and context check complete)
export function useAuthReady(): AuthContextType & { isReady: boolean } {
  const auth = useAuth();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!auth.isCheckingContext && !auth.isLoading) {
      setIsReady(true);
    }
  }, [auth.isCheckingContext, auth.isLoading]);

  return { ...auth, isReady };
}

// Hook to require authentication (redirects or shows error if not authenticated)
export function useRequireAuth(): AuthContextType {
  const auth = useAuth();

  useEffect(() => {
    if (!auth.isCheckingContext && !auth.isLoading && !auth.isAuthenticated) {
      // User is not authenticated after loading is complete
      console.log("[Auth] User not authenticated, authentication required");
    }
  }, [auth.isCheckingContext, auth.isLoading, auth.isAuthenticated]);

  return auth;
}

// Hook to require valid Neynar score
export function useRequireValidScore(): AuthContextType & {
  canParticipate: boolean;
} {
  const auth = useAuth();
  const canParticipate =
    auth.isAuthenticated && auth.user?.isValidScore === true;

  return { ...auth, canParticipate };
}
