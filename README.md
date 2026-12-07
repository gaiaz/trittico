# Trittico

Una sala giochi per tre display affiancati in orizzontale. Ogni browser inquadra una porzione dello stesso campo. Il dispositivo centrale ospita i comandi di partita. Stanza e punteggi vivono nella memoria del processo Node.

## Avvio

Serve Node.js 24 e npm su un computer. Estrai lo ZIP, apri il terminale nella cartella con package.json ed esegui:

```sh
npm ci
npm run build
npm start
```

Apri http://127.0.0.1:2567 sul computer. Per una prova da tavolo apri tre finestre orizzontali. Il server distribuisce anche la build Vite. Dopo una modifica al client ripeti la build e ricarica, dopo una modifica al server riavvia il processo.

## Tre dispositivi sul Wi-Fi

Collega computer e telefoni alla stessa rete privata. Arresta un eventuale server di prova con Ctrl+C, poi avvialo sulla LAN:

```sh
HOST=0.0.0.0 npm start
```

In PowerShell usa `$env:HOST="0.0.0.0"` seguito da `npm start`. Trova l’IPv4 Wi-Fi del computer nelle impostazioni di rete. Apri su tutti i telefoni `http://IP-DEL-COMPUTER:2567`. Se necessario consenti la porta TCP 2567 sul profilo di rete privata. Le reti ospiti possono impedire ai dispositivi di comunicare. Nessun inoltro di porte sul router è necessario.

1. Disponi i display in orizzontale, con i centri verticali allineati. Sul primo tocca **Crea stanza**. Sugli altri inserisci il codice e tocca **Entra**.
2. Seleziona **Sinistra**, **Centro** e **Destra** sui rispettivi dispositivi. Per la prova rapida conferma la calibrazione predefinita. Per dispositivi di taglia diversa misura la larghezza visibile di ogni display in millimetri e inseriscila su ciascuno prima di confermare. La scala comune può lasciare due bande sopra e sotto il campo.
3. Dal centro scegli **Prova** e tocca **Avvia**. Segui la pallina lungo entrambi i bordi. Le cornici fisiche costituiscono un piccolo intervallo tra le immagini.
4. Scegli **Hockey** e tocca **Riparti**. Alle estremità trascina un dito in verticale per difendere la porta. Il primo lato a tre gol vince. Il centro avvia la rivincita.
5. In **Flipper** ogni giocatore tocca il proprio campo per azionare la paletta. Ogni attraversamento di una giunzione vale un passaggio di squadra. **Riparti** riporta la pallina al centro e azzera i passaggi.

Se un giocatore esce, la stanza torna in attesa. Rientra con il codice, scegli il posto libero e conferma la calibrazione. Quando escono tutti, la stanza viene eliminata.

## Verifica automatica

Con il server in esecuzione, da un secondo terminale con Python e Playwright:

```sh
python -m pip install playwright
python -m playwright install chromium
python test_browser.py
```

Puoi impostare CHROMIUM al percorso di un eseguibile compatibile o URL a un server diverso. Il test usa la pagina iniziale, il renderer PixiJS e il server Colyseus. Apre tre sessioni indipendenti da 760×380, 820×400 e 680×360 pixel, assegna i posti, calibra, segue la pallina nelle tre camere e prova hockey e flipper.

## Struttura

- `server.ts` gestisce stanze, posti, passi fisici di 1/60 s, collisioni, gol, fine partita e ripartenza. Trasmette 30 aggiornamenti al secondo.
- `shared.ts` definisce geometria, coordinate delle palette e formato dello stato.
- `client.ts` gestisce gli input, la calibrazione e il disegno PixiJS. I browser inviano al server i gesti.
- `index.html` e `style.css` contengono l’interfaccia italiana.

## Da provare sul tavolo

Su tre telefoni veri controlla continuità e diametro della pallina in corrispondenza delle cornici, risposta contemporanea dei tocchi, fluidità su Wi-Fi e comportamento di Safari quando cambia l’altezza della barra del browser. Il prototipo visualizza l’ultimo aggiornamento ricevuto. La latenza di rete e lo sfasamento dei display possono risultare visibili durante il passaggio.

## Pubblicazione da iPad

Il frontend statico può stare su GitHub Pages e il processo Colyseus su un servizio WebSocket. Il codice della stanza viene creato dal server. Tutti e tre i dispositivi aprono lo stesso link Pages. Il workflow si avvia manualmente, così il semplice caricamento dei sorgenti non avvia la pubblicazione.

1. Carica i file estratti nella radice del repository, inclusa la cartella nascosta `.github/workflows`. Nel repository scegli **Settings → Pages → Build and deployment → Source → GitHub Actions**.
2. Per il server usa per esempio un **Web Service** Render collegato allo stesso repository. Scegli **Docker** con il Dockerfile alla radice e una sola istanza. Il container ascolta su tutte le interfacce e usa la porta PORT del provider. Il servizio deve accettare HTTP per il matchmaking e WebSocket sullo stesso dominio, con TLS. I riavvii azzerano le stanze in memoria. Verifica il piano prima di confermare la creazione. [WebSocket su Render](https://render.com/docs/websocket)
3. Copia il dominio pubblico del backend. Nelle impostazioni del repository, **Secrets and variables → Actions → Variables**, crea la variabile pubblica `VITE_GAME_SERVER_URL` con valore `wss://dominio-del-server`. Vite incorpora questo indirizzo nella build. Dopo un cambio dell’indirizzo esegui di nuovo il workflow.
4. In **Actions → Pubblica Trittico su Pages → Run workflow**, scegli il branch principale. Apri il link dell’ambiente github-pages mostrato al termine. Su ogni telefono crea o raggiungi una stanza come descritto sopra.

Il comando locale continua a usare la stessa origine per sito e server quando la variabile è assente. Per riprodurre il sito statico su un’altra porta, avvia `npm start` e in un secondo terminale esegui:

```sh
VITE_GAME_SERVER_URL=ws://127.0.0.1:2567 npm run build
mkdir -p anteprima/trittico
cp -R dist/. anteprima/trittico/
python -m http.server 4173 --bind 127.0.0.1 --directory anteprima
```

Apri http://127.0.0.1:4173/trittico/ oppure esegui il test con `URL=http://127.0.0.1:4173/trittico/ python test_browser.py`. Per tornare alla build locale esegui `npm run build` senza la variabile.
