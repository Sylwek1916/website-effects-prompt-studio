import { createFileRoute } from "@tanstack/react-router";
import { MonsterFarm } from "@/components/wynik/monster-farm";

export const Route = createFileRoute("/wynik")({
  component: MonsterFarm,
});
