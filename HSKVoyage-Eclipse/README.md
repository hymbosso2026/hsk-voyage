# HSK Voyage — Projet Eclipse (serveur Java + base de données)

Ce dossier est un **projet Eclipse complet** : l'application web HSK Voyage y est
servie par un serveur Java avec une **vraie base de données** et la **vérification
par email réelle** (comme l'application e-commerce).

## Structure

```
HSKVoyage-Eclipse/
├── .project / .classpath   → projet Eclipse prêt à importer
├── src/Server.java         → serveur Java (ZÉRO dépendance, JDK 11+)
├── web/index.html          → l'application HSK Voyage complète
├── data/words.json         → base de données des 3 637 mots (HSK 1–5)
├── data/users.json         → base de données des comptes (créée au 1er lancement)
├── config.properties       → clés EmailJS (optionnel, pour les emails réels)
└── README.md
```

## 1. Ouvrir dans Eclipse

1. `File → Import → General → Existing Projects into Workspace`.
2. Sélectionnez ce dossier (`HSKVoyage-Eclipse`) → **Finish**.
3. Clique droit sur `src/Server.java` → **Run As → Java Application**.
4. Ouvrez votre navigateur sur **http://localhost:8080**

> Le projet cible Java 11 (compatible JDK 11, 17, 21).

## 2. Inscription avec vérification par email (comme l'application e-commerce)

Le flux est exactement celui de l'application e-commerce :

1. L'utilisateur s'inscrit (nom + email + mot de passe).
2. Le serveur envoie un **code de vérification à 6 chiffres dans son email** (EmailJS).
3. L'utilisateur saisit le code reçu dans son email.
4. Ensuite seulement, il se connecte avec **email + mot de passe**.

- **Sans `config.properties`** : mode démo — le code s'affiche à l'écran (aucun email envoyé).
- **Avec `config.properties`** : vrais emails via EmailJS. Créez le fichier :

```
emailjs.service = VOTRE_SERVICE_ID
emailjs.template = VOTRE_TEMPLATE_ID
emailjs.public = VOTRE_PUBLIC_KEY
```

(Les mêmes clés que votre application e-commerce fonctionnent.)

## 3. Sécurité

- Mots de passe **hachés SHA-256 + sel** (jamais en clair dans `data/users.json`).
- Code de vérification à 6 chiffres, **expire en 10 minutes**.
- **Verrouillage anti-bruteforce** : 5 échecs → blocage 60 s ; 10 échecs → 5 min.
- Validation stricte des entrées (email, nom, mot de passe).

## 4. API (base de données)

| Route | Rôle |
| --- | --- |
| `POST /api/register` | Inscription + envoi du code de vérification |
| `POST /api/verify` | Confirmation du code reçu par email |
| `POST /api/resend` | Renvoyer un nouveau code |
| `POST /api/login` | Connexion email + mot de passe |
| `POST /api/words` | Rechercher dans les 3 637 mots (`{q, level, limit}`) |
| `POST /api/stats` | Statistiques de la base (mots par niveau, comptes) |

## 5. Options de lancement

```
java Server                # port 8080, accessible sur cette machine
java Server --port 9000    # autre port
java Server --host 0.0.0.0 # accessible depuis le réseau local
```

## 6. Version en ligne (sans serveur)

La même application est publiée en ligne (fonctionne partout, sans Eclipse) :
dépôt GitHub `hymbosso2026/hsk-voyage` → https://hymbosso2026.github.io/hsk-voyage/
et un lien doubao.link distribué séparément. Dans ce mode, les comptes sont
stockés dans le navigateur (localStorage) et EmailJS se configure dans
⚙️ Paramètres → EmailJS de l'application.
