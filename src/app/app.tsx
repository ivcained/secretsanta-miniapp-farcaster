"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { sdk } from "@farcaster/miniapp-sdk";
import { AddFramePrompt } from "~/components/AddFramePrompt";

const SecretSantaChain = dynamic(
  () => import("~/components/SecretSantaChain"),
  {
    ssr: false,
  }
);

export default function App() {
  const [showAddPrompt, setShowAddPrompt] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const inMiniApp = await sdk.isInMiniApp();
        if (cancelled) return;
        if (inMiniApp) {
          await sdk.actions.ready();
          const timer = setTimeout(() => {
            if (!cancelled) setShowAddPrompt(true);
          }, 500);
          return () => clearTimeout(timer);
        }
      } catch {
        // Not inside a Farcaster host: keep rendering as a normal web page.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <SecretSantaChain />
      {showAddPrompt && (
        <AddFramePrompt onClose={() => setShowAddPrompt(false)} />
      )}
    </>
  );
}
