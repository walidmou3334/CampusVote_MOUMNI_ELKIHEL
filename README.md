# CampusVote — TP 6 DBJS

Application de vote universitaire (Vue 3, Vite, Firebase Authentication, Cloud Firestore et Firebase Hosting).

## 1. Installation (Windows / PowerShell)

Prérequis : Node.js 22, npm, un compte Google et un projet Firebase.

Ouvrir le dossier CampusVote dans VS Code, puis dans le terminal :

```powershell
npm install
Copy-Item .env.example .env
```

## 2. Configuration Firebase

1. Ouvrir https://console.firebase.google.com/ et créer un projet (par exemple campusvote-tp6).
2. Paramètres du projet > Général > Vos applications > ajouter une application Web (`</>`). Copier les valeurs de `firebaseConfig` dans `.env` :

```dotenv
VITE_FIREBASE_API_KEY=valeur_apiKey
VITE_FIREBASE_AUTH_DOMAIN=valeur_authDomain
VITE_FIREBASE_PROJECT_ID=valeur_projectId
VITE_FIREBASE_STORAGE_BUCKET=valeur_storageBucket
VITE_FIREBASE_MESSAGING_SENDER_ID=valeur_messagingSenderId
VITE_FIREBASE_APP_ID=valeur_appId
VITE_UNIVERSITY_DOMAIN=uca.ma.ac
```

3. Authentication > Commencer > Mode de connexion > E-mail/Mot de passe > Activer.
4. Authentication > Paramètres > Domaines autorisés : ajouter `localhost` si nécessaire.
5. Firestore Database > Créer une base de données (base par défaut), choisir la région, démarrer en mode production.
6. Dans Firestore > Règles, copier intégralement `firestore.rules` et publier. Ne pas utiliser de règles publiques.

**Domaine universitaire :** l'énoncé ne précise pas le suffixe exact des adresses étudiantes. Le projet utilise `@um6p.ma` par défaut. Si le professeur demande par exemple `@uca.ac.ma`, modifier `VITE_UNIVERSITY_DOMAIN` dans `.env` ET le motif `um6p[.]ma` dans `firestore.rules` (en `uca[.]ac[.]ma`), puis republier les règles et reconstruire l'application. Le suffixe ne prouve pas à lui seul le statut d'étudiant; la vérification de la boîte mail est également exigée. Utiliser une adresse réelle à laquelle vous avez accès.

## 3. Ajouter les événements

### Option A — console Firebase (simple, recommandée pour le TP)

Firestore Database > Données > Démarrer une collection : `Events`. ID du document : `concert`. Créer les champs suivants :

| Champ | Type Firestore | Valeur d'exemple |
| --- | --- | --- |
| title | string | Concert de fin d’année |
| description | string | Une soirée musicale pour les étudiants. |
| img | string | /images/concert.svg |
| date | timestamp | 15 janvier 2027, 18 h |
| isFree | boolean | false |
| Price | number (entier) | 100 |
| yesVotes | number (entier) | 0 |
| noVotes | number (entier) | 0 |
| createdAt | timestamp | date actuelle |
| updatedAt | timestamp | date actuelle |
| category | string | Culture |
| theme | string | indigo |

Créer d'autres documents si souhaité, avec les couvertures `/images/hackathon.svg` et `/images/sport.svg`. Pour un événement gratuit : `isFree = true`, `Price = 0`.

La collection `Votes` est créée automatiquement dans chaque document `Events` lors du premier vote. Il ne faut pas créer les votes à la main.

### Option B — script de données d'exemple (facultatif)

Le script crée trois événements fictifs; il ne remet pas à zéro les événements existants. Générer une clé de compte de service dans les paramètres Firebase > Comptes de service, conserver la clé JSON **en dehors du projet** et ne jamais la publier. Puis :

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS = 'C:\chemin\service-account.json'
npm run seed -- ID_DU_PROJET
Remove-Item Env:GOOGLE_APPLICATION_CREDENTIALS
```

## 4. Lancer et utiliser

```powershell
npm run dev
```

Ouvrir http://localhost:5173 (ou le port annoncé par Vite). S'inscrire avec une adresse universitaire réelle, cliquer sur le lien reçu par e-mail, revenir sur CampusVote et cliquer sur « J'ai vérifié mon e-mail ». Se connecter ensuite avec cette adresse. Voter Yes ou No sur un événement. Les deux compteurs se mettent à jour via `onSnapshot`.

## 5. Déploiement Firebase Hosting (obligatoire dans l'énoncé)

```powershell
npm install -g firebase-tools
firebase login
firebase use --add
npm run build
firebase deploy --only hosting,firestore:rules
```

`firebase use --add` : sélectionner le même projet que celui de `.env` et choisir par exemple l'alias `default`. Le fichier `firebase.json` est déjà fourni (pas besoin de `firebase init`). Si besoin, utiliser explicitement `firebase deploy --project ID_DU_PROJET --only hosting,firestore:rules`.

La CLI affiche le véritable lien Hosting (généralement `https://ID_DU_PROJET.web.app`). Ouvrir ce lien, puis effectuer les tests ci-dessous. Vérifier que le domaine Hosting est autorisé dans Firebase Authentication si nécessaire.

## 6. Structure et fonctionnement

```
CampusVote/
  src/
    main.js                  # Démarrage Vue
    App.vue                  # Authentification, vérification, tableau de bord
    firebase.js              # Connexion Firebase + validation e-mail
    events.js                # Écoute temps réel et transaction de vote
    components/EventCard.vue # Carte, compteurs et boutons de vote
    style.css                # Interface responsive
  public/images/             # Illustrations locales
  scripts/seed.mjs           # Données d'exemple (facultatif)
  .env.example               # Paramètres à compléter
  firestore.rules            # Règles de sécurité
  firebase.json              # Hosting et règles Firestore
  vite.config.js
  package.json
  README.md
```

Modèle Firestore (adapté de l'exemple du TP) :

```
Events/{eventId}
  title, description, img, date, isFree, Price,
  yesVotes, noVotes, createdAt, updatedAt, category, theme
  Votes/{uid}
    eventId, userId, vote, createdAt
```

L'identifiant de chaque vote est l'UID de Firebase Authentication. Un étudiant ne peut créer qu'un document de vote par événement. La transaction lit l'événement et le vote, puis crée le vote et incrémente le compteur correspondant de manière atomique. Les règles vérifient les deux écritures ensemble et refusent la modification/suppression des votes et l'incrément isolé des compteurs. Les événements sont gérés par l'administrateur via la console Firebase, pas par les étudiants. Un vote individuel ne peut être lu que par son auteur.

## 7. Tests à effectuer

| Test | Résultat attendu |
| --- | --- |
| Adresse hors domaine | Inscription refusée par l'interface |
| Compte non vérifié | Accès aux événements bloqué |
| Adresse autorisée vérifiée | Accès au tableau de bord |
| Vote Yes | yesVotes augmente de 1, noVotes inchangé |
| Vote No avec un autre compte | noVotes augmente de 1, yesVotes inchangé |
| Recharger après le vote | Boutons désactivés, choix conservé |
| Même compte dans deux fenêtres | Un seul vote accepté, même en concurrence |
| Deux comptes dans deux navigateurs | Compteurs actualisés en temps réel |
| Modifier le compteur sans créer de vote (SDK) | Requête refusée par les règles |
| Écran mobile | Cartes et formulaires lisibles |
| Site Firebase Hosting | Inscription, connexion et vote fonctionnels |

État de validation à la livraison : syntaxe JavaScript contrôlée avec Node. Le réseau npm était inaccessible dans l'environnement de génération; le build Vite, les règles dans l'émulateur et les tests réels sur Firebase restent à effectuer. Aucun projet Firebase réel n'a été créé ou déployé.

## Application en ligne

L'application CampusVote est accessible sur Firebase Hosting :

[Accéder à CampusVote](https://campusvote-daf3a.web.app/)

## 8. Déploiement final

- Plateforme : Firebase Hosting
- Projet Firebase : campusvote-daf3a
- Domaine universitaire : @uca.ac.ma
- Application : https://campusvote-daf3a.web.app/

Projet réalisé dans le cadre du TP 6 DBJS.

ENSA Safi — Université Cadi Ayyad
Année universitaire 2026-2027