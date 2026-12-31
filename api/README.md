# TravelOnTheGravel - API

Backend aplikacji TravelOnTheGravel wykonany z użyciem Spring Boot 4.

## Wymagania

- **JDK 25** (np. Eclipse Temurin 25) — `java -version` musi zwracać 25
- **Docker** (uruchomiony) — wymagany do testów integracyjnych i lokalnego uruchomienia z Testcontainers
- Maven nie jest wymagany — projekt używa Maven Wrappera (`./mvnw`, na Windows `mvnw.cmd`)

Wszystkie polecenia poniżej wykonujemy z katalogu `api/`.

## Uruchomienie w kontenerach (Docker Compose)

Aplikacja i baza PostgreSQL uruchamiają się jednym poleceniem. Polecenia wykonujemy
z **głównego katalogu repozytorium** (tam jest `docker-compose.yml`):

```bash
cp .env.example .env
docker compose up --build
```

Maile wysyłane lokalnie (np. reset hasła) trafiają do **Mailpit**: `http://localhost:8025`.

- zatrzymanie: `docker compose down`
- zatrzymanie i usunięcie danych bazy: `docker compose down -v`
- przebudowanie aplikacji po zmianach w kodzie: `docker compose up --build`

## Przykładowe dane (profil dev)

Z profilem `dev` (`SPRING_PROFILES_ACTIVE=dev`, domyślnie w `.env.example`) Liquibase ładuje przykładowe konta,
podróże, punkty i odcinki. Bez tego profilu (produkcja, testy) dane się nie ładują.

Hasło wszystkich kont testowych: `haslo1234`
Dostępne konta: `anna@example.com`, `bartek@example.com`, `celina@example.com` (profil prywatny), `dawid@example.com` (konto zablokowane)

Konto administratora tworzy się ze zmiennych `ADMIN_EMAIL` i `ADMIN_PASSWORD`, nie z tych danych.
Żeby wyczyścić bazę i załadować dane od nowa: `docker compose down -v`, potem `docker compose up --build`.

## Uruchomienie lokalne

Najprostszy sposób — aplikacja sama postawi kontener PostgreSQL przez Testcontainers
(klasa `TestTravelonthegravelApplication` w `src/test`):

```bash
./mvnw spring-boot:test-run
```

Alternatywnie, z własną bazą PostgreSQL:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/travelonthegravel \
SPRING_DATASOURCE_USERNAME=postgres \
SPRING_DATASOURCE_PASSWORD=postgres \
JWT_SECRET=change-me-to-your-own-random-secret-at-least-32-chars \
./mvnw spring-boot:run
```

Po starcie aplikacja jest dostępna pod `http://localhost:8080`:

- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Specyfikacja OpenAPI: `http://localhost:8080/v3/api-docs`
- Health check: `http://localhost:8080/actuator/health`

Migracje bazy danych (Liquibase) znajdują się w `src/main/resources/db/changelog/`
i są wykonywane automatycznie przy starcie aplikacji.

## Build

```bash
./mvnw clean package
```

Wynikowy JAR: `target/travelonthegravel-0.0.1-SNAPSHOT.jar`. Aby zbudować bez testów, dodaj `-DskipTests`.

## Testy

Testy jednostkowe (`*Test.java`, `*Tests.java` — surefire):

```bash
./mvnw test
```

Testy jednostkowe + integracyjne (`*IT.java` — failsafe, wymagają Dockera):

```bash
./mvnw verify
```

## Linter

Używamy **Spotless** z formatem **Palantir Java Format** — formatuje kod (wcięcia, klamry, spacje, długość linii, importy).

Autopoprawki (z katalogu głównego repozytorium):

```bash
make lint
```

Samo sprawdzenie, bez zmieniania kodu (tak samo jak w CI):

```bash
make lint-check
```

Bez `make`, z katalogu `api/`: `./mvnw spotless:apply` (poprawki) albo `./mvnw spotless:check` (sprawdzenie).

## Deploy (AWS)

API, PostgreSQL i Caddy (HTTPS) działają na jednym EC2 z [docker-compose.prod.yml](../docker-compose.prod.yml).
Po merge do `main` i zielonych testach workflow **API CD** czeka na akceptację właściciela repo,
buduje obraz, wysyła go do GHCR i uruchamia na serwerze.
Można go też uruchomić ręcznie w zakładce Actions, np. po zmianie samej konfiguracji.

### Jednorazowa konfiguracja

1. EC2: Ubuntu 26.04 ARM, `t4g.small`, dysk 20 GB, Elastic IP. Security group: porty 22, 80 i 443.
2. Rekord DNS `A` domeny API wskazujący na Elastic IP.
3. Docker na serwerze:

   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker ubuntu
   ```

4. Plik `~/travelonthegravel/.env` na serwerze według [.env.prod.example](../.env.prod.example), z prawami `600`.
5. Osobny klucz SSH do deployu (`ssh-keygen -t ed25519`), część publiczna w `~/.ssh/authorized_keys` na serwerze.
6. Środowisko `production` (Settings → Environments): *Required reviewers* = właściciel repo, *Deployment branches* = tylko `main`.
   W nim (nie w sekretach repozytorium, bo te może odczytać każdy z prawem zapisu):

   | Nazwa | Typ | Wartość |
   |---|---|---|
   | `DEPLOY_SSH_KEY` | secret | prywatny klucz SSH |
   | `DEPLOY_HOST` | variable | Elastic IP |
   | `DEPLOY_KNOWN_HOSTS` | variable | wynik `ssh-keyscan -t ed25519 <Elastic IP>` |
   | `API_DOMAIN` | variable | domena API, taka sama jak w `.env` |

7. Uruchomienie workflow **API CD** i akceptacja deployu (*Review deployments*).
8. Codzienny backup, `crontab -e` na serwerze:

   ```
   0 3 * * * $HOME/travelonthegravel/deploy/backup.sh
   ```

### Backup

Kopie z 7 dni są w `~/backups` na serwerze. Na wypadek utraty dysku włącz w AWS codzienne snapshoty
(EC2 → Lifecycle Manager). Przywrócenie do pustej bazy, z katalogu `~/travelonthegravel`:

```bash
gunzip -c ~/backups/<plik>.sql.gz | docker compose -f docker-compose.prod.yml exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'
```
