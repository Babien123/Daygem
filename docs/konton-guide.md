# Slå på inloggning: e-postlänk och Google

Koden för riktiga konton är klar. Inloggning med e-post och Google slås på automatiskt när nycklarna nedan finns i Vercel. Tills dess ser spelarna "Saving with email or Google is coming soon" på profilen, och allt annat fungerar som vanligt.

Du behöver inte göra båda. Varje del fungerar för sig.

---

## Före allt: domänen

E-postlänkar kräver en egen domän (daygem.app). Utan domän kan Resend bara skicka till din egen e-post.

1. Köp **daygem.app** (till exempel direkt i Vercel: projektet daygem → **Settings → Domains → Add** → "Buy").
2. Koppla den till projektet. Lägg sedan till **NEXT_PUBLIC_SITE_URL** = `https://daygem.app` under **Settings → Environment Variables** (Production).

---

## Del 1: E-postlänk (Resend, gratis 100 mejl/dag)

1. Gå till **resend.com** och skapa ett gratiskonto.
2. **Domains → Add Domain** → skriv `daygem.app` och välj region **EU (Ireland)**.
3. Resend visar några DNS-rader (MX, TXT/SPF och DKIM).
   - Om domänen ligger i Vercel: Vercel → **Domains** → daygem.app → **DNS Records → Add**. Lägg in raderna precis som Resend visar.
   - Tryck **Verify** i Resend. Det kan ta från några minuter upp till ett par timmar.
4. **API Keys → Create API Key**. Välj behörigheten "Sending access" och kopiera nyckeln (börjar med `re_`).
5. Lägg in i Vercel → **Settings → Environment Variables** (Production):
   - `RESEND_API_KEY` = nyckeln
   - `MAIL_FROM` = `Daygem <login@daygem.app>` (valfritt, det är standard)
6. Gör en ny publicering (Deployments → ⋯ → **Redeploy**). Det behövs för att nya variabler ska börja gälla.

---

## Del 2: Google-inloggning (gratis)

1. Gå till **console.cloud.google.com** och logga in med ditt Google-konto.
2. Skapa ett projekt (överst: projektväljaren → **New Project** → "Daygem").
3. Öppna **Google Auth Platform** (sök "OAuth" i sökfältet) → **Get started**:
   - App name: `Daygem`, support email: din e-post
   - Audience: **External**
   - Contact: din e-post → **Create**
4. **Clients → Create client**:
   - Application type: **Web application**, name: `Daygem web`
   - **Authorized JavaScript origins**: `https://daygem.vercel.app` (och `https://daygem.app` när du har den)
   - **Authorized redirect URIs**: `https://daygem.vercel.app/api/auth/callback/google` (och `https://daygem.app/api/auth/callback/google`)
   - **Create**. Kopiera **Client ID** och **Client secret**.
5. **Audience → Publish app** ("In production"). Annars kan bara testanvändare logga in.
6. Lägg in i Vercel (Production):
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
7. Redeploy.

---

## Del 3: Kontaktadress för integritetssidan (rekommenderas)

Lägg till `NEXT_PUBLIC_CONTACT_EMAIL` = en adress där folk kan skriva om sina data, till exempel `privacy@daygem.app` eller en ny Gmail. Visas på /privacy. Redeploy.

---

## Testa

Gå till **Profile** på sajten → "Save your progress" → **Yes** (13 eller äldre) → välj Google eller skriv din e-post.
Efter inloggningen står det "Progress saved". Logga in på mobilen med samma konto, så ser du samma resultat där.

Om något strular: skicka en skärmbild till Claude, så tar jag det därifrån.
