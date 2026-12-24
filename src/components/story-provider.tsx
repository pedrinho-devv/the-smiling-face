"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Poem } from "@/lib/types";
import { StoryModal } from "@/components/story-modal";

type StoryContextValue = {
  openStory: (poem: Poem) => void;
};

const StoryContext = createContext<StoryContextValue | null>(null);

export function StoryProvider({ children }: { children: ReactNode }) {
  const [poem, setPoem] = useState<Poem | null>(null);

  const openStory = useCallback((next: Poem) => {
    setPoem(next);
  }, []);

  const value = useMemo(() => ({ openStory }), [openStory]);

  return (
    <StoryContext.Provider value={value}>
      {children}
      <StoryModal poem={poem} onClose={() => setPoem(null)} />
    </StoryContext.Provider>
  );
}

export function useStory() {
  const context = useContext(StoryContext);
  if (!context) {
    throw new Error("useStory precisa estar dentro de StoryProvider");
  }
  return context;
}
