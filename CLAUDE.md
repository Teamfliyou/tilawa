# Tilawa (nom provisoire)

Application pour écouter le Coran, sur navigateur (PC, tablette, téléphone) et sur Android. Interface en français.
L'application est construite. Voir `README.md` pour lancer, publier et compiler.

## Ce qu'il y a dans ce dossier

- `design/captures/` : captures de tous les écrans. Regarde-les en premier.
- `design/ecrans/Main.dc.html` : la maquette complète. C'est la référence exacte pour les couleurs, tailles, textes, icônes, décors animés (`draw`), halo lumineux (`glow`) et points de rupture (640 et 1024 px). Les autres `.dc.html` ouvrent ce même fichier à différents états. C'est un format de maquette : lis-le et réécris-le en composants, ne le copie pas tel quel.
- `donnees/coran-arabe.json` : les 114 sourates et 6236 versets, avec noms arabes et français. Ne modifie jamais ce texte, même un signe.
- `donnees/titres-provisoires.json` : phonétique, français et anglais de 7 sourates, écrits pour la maquette. À utiliser en développement seulement, jamais dans une version diffusée.

## Architecture

- `app/` : React, TypeScript et Vite. Un seul code pour le web et Android.
- `serveur/` : Node.js, TypeScript et Fastify. Il garde les identifiants de l'API et sert l'application web.
- `app/android/` : projet Android créé par Capacitor.

Node.js ne tourne pas dans le téléphone : l'application Android appelle le serveur par HTTPS.
Vérifie la compatibilité des versions avant d'installer. Au 27/12/2026, `@capacitor/cli` est en 9.2.1 (Node 24 ou plus) et `@capgo/native-audio` en 8.4.2, conçu pour Capacitor 8. Prends la même version majeure partout.

## Source de l'audio et du minutage : Quran Foundation

- Documentation : https://api-docs.quran.foundation
- Paquet : `@quranjs/api`, côté serveur uniquement (`@quranjs/api/server`).
- Variables d'environnement : `QF_CLIENT_ID` et `QF_CLIENT_SECRET`, dans `serveur/.env`, jamais dans `app/` ni dans Git.
- L'audio d'une sourate avec `segments=true` donne, pour chaque verset, des segments `[numéro du mot, début en ms, fin en ms]`. C'est ce qui pilote la lumière.
- Tous les qaris de la maquette ne sont peut-être pas disponibles, ou pas avec le minutage. Récupère la liste réelle au début et n'affiche que ceux qui existent. Sans minutage par mot, éclaire le verset entier.

### Règles de leurs conditions d'utilisation (à relire avant publication)
https://api-docs.quran.foundation/legal/developer-terms/

- Contenu de l'API : une semaine de cache au maximum. Une copie hors ligne passe par leur « Content Sync ».
- Audio hors ligne : permis si l'utilisateur demande lui-même le téléchargement, si les fichiers restent dans le stockage privé de l'application et s'ils sont supprimés à sa demande.
- Ne pas réhéberger l'audio sur notre serveur et ne rien préembarquer dans l'APK depuis leur API.
- Créditer Quran Foundation et le récitateur.
- Le minutage est aussi du contenu de l'API : vérifie comment le garder hors ligne avec Content Sync.

## Source des traductions : QuranEnc

- Liste : `GET https://quranenc.com/api/v1/translations/list/fr`
- Sourate : `GET https://quranenc.com/api/v1/translation/sura/{cle}/{numero}`
- Conditions : ne pas modifier le texte, citer l'éditeur et QuranEnc.com, afficher le numéro de version, rester à jour, pas de publicité inappropriée à côté.
- Il n'existe pas de minutage mot à mot pour les traductions. Garde l'avancée proportionnelle de la maquette.

## Fonctions attendues

1. Choix du qari avec un extrait audio, puis téléchargement ou écoute directe.
2. Téléchargement sourate par sourate : pause, reprise après coupure, espace libre vérifié, suppression possible.
3. Liste des 114 sourates : recherche, filtres, favoris, reprise au dernier verset.
4. Lecteur : lecture, verset précédent et suivant, répétition, vitesse, position.
5. Fond : six décors animés, vidéo ou photo de l'utilisateur, assombrissement.
6. Titres : arabe, phonétique, français, anglais, taille, position.
7. Lumière : mot à mot, verset, éteinte, quatre couleurs, halo.
8. Android : lecture écran verrouillé, commandes dans la notification, pause lors d'un appel.
9. Page « À propos » avec tous les crédits et licences.

Décision du 27/12/2026 : **pas de compte ni de connexion** (le compte facultatif Supabase a été retiré). Favoris, réglages et position restent sur l'appareil. L'usage d'une application religieuse est une donnée sensible.

Décision du 27/12/2026 : **statistiques anonymes seulement**, visibles sur `/admin` (site uniquement, mot de passe). Totaux par jour, sourate, qari et plateforme (`ecoutes_jour`). Ne jamais y ajouter de nom, d'adresse IP, d'identifiant d'appareil ou d'heure. Si ce qui est envoyé change, corriger aussi « Vie privée » dans `Plus.tsx`.

## État au 27/12/2026

- Fait : écrans, serveur, 13 qaris, 114 sourates, traductions, hors ligne, APK de test compilé (outils dans `D:\dev\android`), installé sur un téléphone, mise à jour automatique confirmée ; écran éteint, appel et mode avion pas encore vérifiés.
- L'audio passe par l'API publique de Quran.com, sans clé. Avant toute diffusion : demander les identifiants Quran Foundation et adapter `serveur/src/sources.ts`, seul fichier concerné. Vérifier aussi la règle « Content Sync » pour le minutage gardé hors ligne.
- Saad Al-Ghamdi et Maher Al-Muaiqly : pas de minutage mot à mot. Pas de photo libre trouvée pour Ash-Shatri, Ar-Rifai, At-Tunaiji et Al-Jalil. Leur minutage du verset 1 semble inclure la basmala.
- Mises à jour : un envoi sur `main` republie le site (Vercel) et le paquet `maj/tilawa.zip` que l'application Android installe toute seule. Recompiler seulement si `app/android/`, `app/capacitor.config.json` ou un module Capacitor change.
- Le dépôt est public : aucun secret dedans. Le projet Supabase `tilawa` garde les totaux d'écoute ; la table `etat_utilisateur` date de l'ancien compte et ne sert plus. `/admin` demande `SUPABASE_SECRET_KEY` et `ADMIN_MOT_DE_PASSE` dans Vercel (voir `README.md`).
- Widgets Android (version 1.1, `versionCode` 2) : publiés le 27/12/2026, essayés sur Android 15 virtuel (`WidgetsTest`), pas encore sur un vrai téléphone. Partie native dans `app/android/app/src/main/java/fr/teamfliyou/tilawa/widgets/`, partie web dans `app/src/widgets.ts`. Ils n'arrivent sur un téléphone qu'avec un nouvel APK, pas par la mise à jour automatique.

## Vérifications

- `npm run verifier` et `npm run typecheck` avant chaque envoi.
- 114 sourates et 6236 versets, texte identique à `donnees/coran-arabe.json`.
- La basmala est récitée au début de chaque sourate sauf la 9 ; dans la 1, elle est le verset 1.
- Le nombre de mots du texte doit correspondre aux numéros de mots du minutage. Si un verset ne correspond pas, éclaire le verset entier plutôt qu'un mauvais mot.
- Arabe affiché de droite à gauche avec la police Amiri Quran, embarquée dans l'application.
