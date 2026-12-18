"use client";

import { createContext, useContext } from "react";

export type ExitScene = (
  signal: AbortSignal,
  overlap: boolean,
) => Promise<void>;

export const TransitionContext = createContext({
  navigate: (_href: string) => {},
  preload: (_href: string) => {},
  registerExit: (_exit: ExitScene) => () => {},
});

export const useSceneTransition = () => useContext(TransitionContext);
