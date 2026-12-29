"use client";

import type { ComponentProps } from "react";
import { DoorCompass } from "@/components/ui/door-compass";
import { chooseDirection } from "@/lib/house/chosen-direction";
import { useChosenDirection } from "./use-chosen-direction";

type Props = Omit<ComponentProps<typeof DoorCompass>, "value" | "onChoose">;

export function HomeCompass(props: Props) {
  return <DoorCompass {...props} value={useChosenDirection()} onChoose={chooseDirection} />;
}
