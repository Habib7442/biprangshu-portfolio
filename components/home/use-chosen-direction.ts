"use client";

import { useSyncExternalStore } from "react";
import { getChosenDirection, onDirectionChange } from "@/lib/house/chosen-direction";

export function useChosenDirection() {
  return useSyncExternalStore(onDirectionChange, getChosenDirection, () => null);
}
