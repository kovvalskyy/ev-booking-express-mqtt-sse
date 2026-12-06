# FastCharging Gdańsk

[English](README.md)

System rezerwacji pięciu ładowarek samochodów elektrycznych. Użytkownik rezerwuje termin i zarządza własnymi rezerwacjami, a administrator obsługuje konta, rezerwacje i statusy ładowarek.

![Panel ładowarek i formularz rezerwacji z aktywnym oraz anulowanym terminem](docs/screenshots/reservation-confirmed.png)

## Kontekst i wkład

Projekt uczelniany z protokołów sieciowych. Wkład autora obejmował API rezerwacji i reguły terminów w SQLite, kontrolę dostępu na podstawie ról, aktualizacje SSE oraz publikację zdarzeń przez MQTT.

## Co robi aplikacja

- Rejestruje i loguje użytkowników oraz rozdziela dostęp według ról `user` i `admin`.
- Pozwala rezerwować ładowarkę z wyprzedzeniem na 30–180 minut w obrębie jednego dnia UTC. SQLite blokuje nakładające się aktywne rezerwacje tej samej ładowarki oraz więcej niż jedną aktywną rezerwację użytkownika w tym dniu.
- Pozwala anulować rezerwację. Zadanie cykliczne co 30 sekund oznacza zakończone rezerwacje jako `finished`.
- Pokazuje zmiany w widoku na żywo i publikuje zdarzenia rezerwacji oraz zmian stanu ładowarek przez MQTT.

## Technologie

- **Node.js i Express** obsługują REST API i serwują interfejs HTML/CSS/JavaScript.
- **SQLite**, obsługiwany przez moduł `node:sqlite`, przechowuje użytkowników, ładowarki i rezerwacje.
- **JWT w ciasteczku HTTP-only** utrzymuje sesję użytkownika.
- **SSE** przesyła aktualizacje do przeglądarki, a **MQTT** przekazuje zdarzenia przez broker.

## Uruchomienie lokalne

Potrzebujesz Node.js 24.15.0 lub nowszego i npm. Aby skorzystać z MQTT, potrzebujesz także brokera, np. Mosquitto.

W PowerShellu, w katalogu projektu, uruchom:

```powershell
npm.cmd ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Wpisz wygenerowany ciąg jako `JWT_SECRET` w `.env`. Jeśli chcesz korzystać z MQTT, uruchom `mosquitto -v` w osobnym terminalu albo ustaw `MQTT_URL` na adres działającego brokera.

```powershell
npm.cmd start
```

Otwórz [aplikację](http://localhost:3443/) i [podgląd zdarzeń](http://localhost:3443/live.html). Przy konfiguracji TLS użyj odpowiednich adresów `https://`.

## Scenariusz demo

1. Zarejestruj konto i zaloguj się.
2. W sekcji **Nowa rezerwacja** wybierz dostępną ładowarkę i przyszły termin. Zarezerwuj ją na 30 minut w obrębie jednego dnia UTC.
3. Sprawdź wpis w **Moich rezerwacjach** i zdarzenie w otwartym podglądzie na żywo.
4. Kliknij **Anuluj**. Sprawdź zmianę statusu i ponownie zarezerwuj ten sam termin.
5. Jeśli skonfigurowano konto administratora, zaloguj się na nie i sprawdź listę wszystkich rezerwacji oraz zarządzanie statusem ładowarki.

![Konsola SSE ze zdarzeniami utworzenia i anulowania rezerwacji](docs/screenshots/reservation-events.png)

## Testy

Zainstaluj zależności poleceniem `npm.cmd ci` i uruchom testy integracyjne API rezerwacji.

```powershell
npm.cmd test
```

Testy startują API na osobnym porcie lokalnym z odizolowaną bazą SQLite. Sprawdzają równoczesne nakładające się rezerwacje, limit dzienny UTC i anulowanie, dostęp według ról oraz dostęp do własnych rezerwacji.

## Dodatkowa konfiguracja

| Ustawienie | Zastosowanie |
| --- | --- |
| `JWT_SECRET` | Własny klucz podpisywania JWT. Wymagane jest co najmniej 32 bajty. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Opcjonalne dane do utworzenia administratora. Ustaw obie wartości. Hasło musi mieć co najmniej 8 znaków i maksymalnie 72 bajty. |
| `HTTPS_PORT` | Port serwera HTTP lub HTTPS. Domyślnie `3443`. |
| `MQTT_URL` | Adres brokera. Domyślnie `mqtt://127.0.0.1:1883`. REST i SSE działają także bez połączenia z brokerem. |
| `TLS_PFX_PASSPHRASE` | Hasło do pliku `certs/server.pfx`, jeśli jest wymagane. Obecność tego pliku włącza HTTPS. Bez niego serwer uruchamia się przez HTTP. |

Dane administratora służą do utworzenia konta. Zmiana hasła w `.env` nie nadpisuje hasła już zapisanego w SQLite. Pliki z lokalną konfiguracją, bazą i certyfikatem pozostają poza repozytorium.

Najważniejsze ścieżki to `/api/auth/*`, `/api/chargers`, `/api/reservations`, `/api/reservations/me` i `/api/admin/*`. Strumień SSE działa pod `GET /api/events`. Tematy MQTT to `station/chargers/{id}/status` i `station/reservations/events`.
