/**
 * Clube Chabango tiers, by completed rentals. Thresholds and perks are proposals for
 * E.CHABANGO to confirm (texts in messages: app.club).
 */
export const CLUB_TIERS = [
  { id: "member", from: 0, colors: ["#0b2a6b", "#005bff"] },
  { id: "silver", from: 3, colors: ["#475569", "#94a3b8"] },
  { id: "gold", from: 10, colors: ["#92400e", "#d97706"] },
] as const;

export type ClubTier = (typeof CLUB_TIERS)[number];

export function clubTier(completed: number): ClubTier {
  let tier: ClubTier = CLUB_TIERS[0];
  for (const t of CLUB_TIERS) if (completed >= t.from) tier = t;
  return tier;
}
