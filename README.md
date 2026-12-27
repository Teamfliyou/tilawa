# Tilawa

**https://tilawa-tan.vercel.app**

Écouter le Coran, avec la lumière qui suit chaque mot récité. Site web et application Android, un seul code.

- 13 récitateurs, avec un extrait et une photo quand il en existe une libre de droits
- 114 sourates, en arabe, phonétique, français et anglais
- Écoute hors ligne, six décors animés, ou votre propre photo ou vidéo
- Sur Android, trois widgets : lecteur, toutes les sourates, ma sourate (à partir de l'APK 1.1)
- Sans compte ni inscription : favoris, réglages et position restent sur l’appareil

## Lancer sur son ordinateur

Il faut [Node.js 24](https://nodejs.org).

```powershell
npm install
npm run build
npm start
```

Puis ouvrir http://localhost:8787. Pendant qu'on modifie le code, `npm run dev` recharge la page tout seul.

## Publier une mise à jour

```powershell
git add -A
git commit -m "Ce que j'ai changé"
git push
```

| | Ce qui se passe |
|---|---|
| Site | Vercel le republie en une ou deux minutes. Les visiteurs voient « Une nouvelle version est prête ». |
| Android | L'application télécharge la nouvelle version à son ouverture et l'installe au démarrage suivant, sans repasser par l'APK. |

Il faut recompiler l'APK seulement si on touche à `app/android/`, à `app/capacitor.config.json` ou à un module `@capacitor` ou `@capgo`.

## Voir les écoutes (`/admin`)

https://tilawa-tan.vercel.app/admin montre le temps écouté, les moyennes par jour et par écoute, les sourates et les récitateurs. Ce sont des totaux anonymes : aucun nom, aucune adresse IP, aucun identifiant d'appareil n'est enregistré, donc le nombre de personnes n'est pas connu. Une écoute compte après 10 secondes ; hors ligne, elle est envoyée au retour de la connexion.

À régler une fois dans Vercel, **Settings > Environment Variables**, puis republier :

| Variable | Valeur |
|---|---|
| `SUPABASE_SECRET_KEY` | Une clé secrète `sb_secret_...` du projet Supabase `tilawa` (**Settings > API Keys**) |
| `ADMIN_MOT_DE_PASSE` | Un mot de passe d'au moins 16 caractères, utilisé nulle part ailleurs |

Sans la première, rien n'est compté. Sans la seconde, la page reste fermée. Ne jamais les écrire dans le code : le dépôt est public.

## Compiler l'application Android

1. Installer [Android Studio](https://developer.android.com/studio) (il apporte Java 21) et, dans **SDK Manager**, la plateforme **Android API 37**.
2. Préparer les fichiers :

```powershell
npm install
npm run android
```

3. Dans Android Studio, ouvrir le dossier `app/android` et attendre la fin de « Gradle Sync ».
4. Essayer : brancher le téléphone, débogage USB activé, puis ▶.
5. Créer le fichier à installer : **Build > Generate Signed App Bundle or APK > APK**. Garder précieusement la clé de signature (`.jks`) et son mot de passe, hors de ce dossier : sans elle, plus de mise à jour possible de l'APK.

### Publier un nouvel APK

À chaque changement dans `app/android/`, GitHub compile un APK et essaie les widgets (onglet **Actions**, fichier `tilawa-essai`). Pour le publier :

1. Augmenter `versionCode` et `versionName` dans `app/android/app/build.gradle` avant la compilation.
2. Signer l'APK avec `apksigner` et **la même clé que les précédents** : `C:\Users\<nom>\.android\debug.keystore`. Garder une copie de ce fichier : sans lui, plus de mise à jour possible.
3. Le déposer sous le nom `tilawa.apk` dans une nouvelle version, sur la page **Releases** de GitHub.
4. Seulement ensuite, augmenter `APK_VERSION` dans `app/src/config.ts` et envoyer : les anciennes applications proposent alors de l'installer.

## Où est quoi

| Dossier | Contenu |
|---|---|
| `app/` | L'application (React, TypeScript, Vite) et `app/android/` |
| `serveur/` | Le serveur Node.js (Fastify) : minutage et traductions |
| `api/` | Le même serveur, version Vercel |
| `donnees/` | Le texte du Coran, à ne jamais modifier (`npm run verifier`) |
| `supabase/` | La base : totaux d'écoute anonymes (`ecoutes_jour`), et l'ancien compte, inutilisé |
| `design/` | La maquette d'origine |

| Donnée | Où elle est gardée |
|---|---|
| Code | GitHub |
| Audio | Chez QuranicAudio ; sur l'appareil si on le télécharge |
| Favoris, réglages, position | Sur l'appareil |
| Totaux d'écoute anonymes | Supabase, table `ecoutes_jour` |

## Ajouter une photo de récitateur

Déposer une image carrée `app/public/qaris/<cle>.webp`, puis remplir `photo` (auteur, licence, lien) dans `app/src/qaris.ts`. N'utiliser que des photos libres de droits.

## Crédits

Récitations et minutage : Quran Foundation (Quran.com) et QuranicAudio. Texte arabe et traductions : QuranEnc.com (Rachid Maach, Rowwad Translation Center). Photos : Wikimedia Commons, détail et licences dans la page « À propos ». Polices : Amiri et Instrument Sans (SIL OFL).
