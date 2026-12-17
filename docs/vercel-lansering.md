# Lansera Daygem på Vercel

En guide för dig som aldrig har använt Vercel. Det tar ungefär 10 minuter och kostar inget.
Allt i koden är redan förberett: du behöver bara koppla ihop Vercel med GitHub och klicka på Deploy.

## Vad du får

- En riktig adress, till exempel `daygem-abc123.vercel.app`, som fungerar på mobil och dator.
- Varje gång `main` ändras på GitHub bygger Vercel om sajten automatiskt, på cirka 2 minuter.
- Varje pull request får en egen förhandslänk, så du kan testa en ändring innan du godkänner den.

Spelarnas resultat sparas fortfarande bara i deras egen webbläsare. Konton och riktiga topplistor kommer i
nästa etapper (se planen).

## Steg 1: Skapa ett Vercel-konto

1. Gå till [vercel.com/signup](https://vercel.com/signup).
2. Välj **Hobby** (gratis) och skriv ditt namn.
3. Klicka **Continue with GitHub** och logga in med GitHub-kontot `Babien123`.
4. Godkänn att Vercel får läsa ditt GitHub-konto.

## Steg 2: Importera projektet

1. På Vercels startsida, klicka **Add New…** och sedan **Project**.
2. Under **Import Git Repository** ska `Daygem` synas. Klicka **Import**.
   - Syns det inte: klicka **Adjust GitHub App Permissions**, välj **Only select repositories**,
     lägg till `Daygem` och spara. Gå tillbaka till Vercel så syns det.
3. På nästa sida ska det stå **Framework Preset: Next.js**. Ändra ingenting:
   - Root Directory: `./`
   - Build- och Install-inställningar: lämna som de är (de styrs av `vercel.json` i koden).
   - Environment Variables: inga behövs än.
4. Klicka **Deploy**.

Efter ungefär 2 minuter visas konfetti och en bild av sajten. Klicka på bilden för att öppna den.

## Steg 3: Testa att allt fungerar

Öppna adressen på både datorn och mobilen och kontrollera:

- [ ] Startsidan visar dagens utmaningar.
- [ ] Du kan spela ett dagligt spel och se resultatet.
- [ ] Ladda om sidan: resultatet finns kvar och spelet räknas som klart.
- [ ] Leagues, Profile och Explore öppnas.
- [ ] Dela-knappen ger en länk som börjar med din nya adress.

Fungerar något inte, skriv i projektchatten vad du såg. En skärmbild hjälper.

## Så fungerar det sedan

- **Ny ändring godkänd (pull request sammanslagen till `main`):** Vercel bygger och publicerar automatiskt.
- **Ny pull request:** Vercel lägger en kommentar med en förhandslänk i pull requesten. Förhandslänkar är
  som standard bara synliga för dig när du är inloggad på Vercel. Den riktiga adressen är öppen för alla.
- **Något gick fel:** öppna projektet på Vercel, klicka på **Deployments**, välj den röda, och sedan
  **Build Logs**. Kopiera texten till chatten så fixar vi det. Den gamla versionen ligger kvar tills en ny
  fungerar, så sajten går aldrig ner av ett misslyckat bygge.
- **Ångra:** under **Deployments** kan du välja en äldre version och klicka **Promote to Production**.

## Senare: koppla domänen daygem.app

Gör detta när du har köpt domänen (till exempel direkt i Vercel under **Domains**, eller hos en annan
domänsäljare).

1. Öppna projektet på Vercel, gå till **Settings** och sedan **Domains**.
2. Skriv `daygem.app` och klicka **Add**. Välj att `www.daygem.app` ska skickas vidare till `daygem.app`.
3. Har du köpt domänen någon annanstans visar Vercel två DNS-rader att lägga in hos säljaren.
   Det kan ta upp till några timmar innan det fungerar.
4. Gå till **Settings** och sedan **Environment Variables**. Lägg till:
   - Key: `NEXT_PUBLIC_SITE_URL`
   - Value: `https://daygem.app`
   - Environment: **Production**
5. Gå till **Deployments**, klicka på de tre prickarna vid den senaste och välj **Redeploy**.

Variabeln gör två saker: delningslänkar pekar på daygem.app, och Google får börja visa sajten i sök.
Innan den är satt ber sajten sökmotorer att låta bli (via `robots.txt`), så att testadressen inte hamnar i
Google.

## Bra att veta

- **Gratis gäller bara utan annonser.** Vercels Hobby-plan får enligt deras villkor bara användas
  icke-kommersiellt. När Daygem ska visa annonser behövs Pro, som kostar 20 USD i månaden.
- **Gränser på Hobby:** 100 GB trafik och 1 000 000 serveranrop per månad. Det räcker för flera tusen
  dagliga spelare med dagens sajt.
- **Region:** serverdelen körs i Frankfurt (`fra1`), nära Sverige och nära den databas vi väljer i nästa etapp.
- **GitHub kör kontroller:** varje pull request typkontrolleras, byggs och testas (även i riktig webbläsare) automatiskt
  (`.github/workflows/ci.yml`). En grön bock betyder att den går att lansera.
