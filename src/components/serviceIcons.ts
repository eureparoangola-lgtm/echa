import { Car, UserRound, PlaneLanding, Heart, ShieldCheck } from "lucide-react";

export const SERVICE_ICONS = {
  self_drive: Car,
  with_driver: UserRound,
  transfer: PlaneLanding,
  event: Heart,
  protocol: ShieldCheck,
} as const;
