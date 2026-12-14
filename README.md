# Head of Football

Prywatna gra menedżerska w przeglądarce i na telefonie (PWA). Grasz dyrektorem sportowym fikcyjnego polskiego klubu: nie ustawiasz składu, tylko budujesz klub.

## Etap 1 (ten kod)

- Generator świata z ziarna: Ekstraliga 16 klubów, kadry według szablonu (wychowankowie, weterani, piłkarze na sprzedaż, gwiazdy), trenerzy z filozofią.
- Wybór klubu z trudnością 1–5.
- Symulacja meczów (model Poissona, skalibrowany: ~2,6 gola na mecz, ~45% wygranych gospodarzy, ~27% remisów).
- Raport meczowy: nagłówek prasowy, statystyki, relacja, podsumowanie trenera, oceny.
- Przepis o młodzieżowcu, zarząd i cele sezonu, finanse, zmiana trenera.
- Zapis w przeglądarce (IndexedDB), eksport i import zapisu.

## Uruchomienie

```bash
npm install
npm run dev        # serwer deweloperski
npm test           # testy silnika i kalibracja
npm run build      # wersja produkcyjna w dist/
```

Silnik gry jest w `src/engine` (czyste funkcje TypeScript, bez Reacta), interfejs w `src/ui`.
