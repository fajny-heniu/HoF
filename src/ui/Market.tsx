import { useStore } from '../store';
import { isTransferWindow } from '../engine/schedule';
import { userClub } from '../engine/season';
import { formatMoney, wageBill } from '../engine/economy';
import { Card, SectionTitle } from './common';

export function Market() {
  const { game } = useStore();
  if (!game) return null;
  const club = userClub(game);
  return (
    <div>
      <Card>
        <div className="font-semibold">Rynek transferowy</div>
        <p className="mt-1 text-sm text-slate-400">
          Okno jest teraz {isTransferWindow(game.week) ? 'otwarte' : 'zamknięte'}. Scouting, oferty, agenci i negocjacje kontraktów z premiami wejdą w etapie 2.
        </p>
      </Card>
      <SectionTitle>Twoje możliwości</SectionTitle>
      <Card>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-xs text-slate-400">Budżet transferowy</div>
            <div className="font-semibold">{formatMoney(club.finances.transferBudget)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Wolne w budżecie płac</div>
            <div className="font-semibold">{formatMoney(club.finances.wageLimit - wageBill(game.players, club.id))}/mies.</div>
          </div>
        </div>
      </Card>
    </div>
  );
}
