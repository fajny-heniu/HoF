import type { Coach, GameState } from './types';

export function clubCoachOf(s: GameState, clubId: string): Coach | undefined {
  const club = s.clubs.find((c) => c.id === clubId);
  return s.coaches.find((k) => k.id === club?.coachId);
}
