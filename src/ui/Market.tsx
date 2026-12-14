import { useStore } from '../store';
import { isTransferWindow } from '../engine/schedule';
import { userClub } from '../engine/season';
import { formatMoney, wageBill } from '../engine/economy';
import { Paper, PaperTitle } from './common';

export function Market() {
  const { game } = useStore();
  if (!game) return null;
  const club = userClub(game);
  return (
    <div className="grid max-w-4xl gap-5 sm:grid-cols-2">
      <Paper>
        <PaperTitle>Transfery i agenci</PaperTitle>
        <p className="m-0 text-sm text-muted">
          Okno jest teraz <b className="text-ink">{isTransferWindow(game.week) ? 'otwarte' : 'zamknięte'}</b>. Scouting, oferty, agenci i negocjacje kontraktów z premiami wejdą w etapie 2.
        </p>
      </Paper>
      <Paper>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="lbl text-muted">Budżet transferowy</div>
            <div className="mt-1 font-mono text-lg">{formatMoney(club.finances.transferBudget)}</div>
          </div>
          <div>
            <div className="lbl text-muted">Wolne w płacach</div>
            <div className="mt-1 font-mono text-lg">{formatMoney(club.finances.wageLimit - wageBill(game.players, club.id))}</div>
            <div className="text-xs text-muted">miesięcznie</div>
          </div>
        </div>
      </Paper>
    </div>
  );
}
