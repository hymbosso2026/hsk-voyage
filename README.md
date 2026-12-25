# HSK Voyage — Apprendre le chinois HSK 1–5

Application web pour apprendre le vocabulaire du chinois (HSK 1 → 5), entièrement en français (ou en anglais), sans serveur : tout fonctionne dans le navigateur.

## Fonctionnalités

- **Inscription obligatoire** : à la première inscription, une notification de bienvenue est envoyée ; ensuite, connexion par email + mot de passe.
- **Langue d'apprentissage au choix** : Français ou English — toute l'application suit automatiquement la langue sélectionnée.
- **Vocabulaire complet HSK 1–5** (3 633 mots, 3 033 uniques) extrait de listes officielles, réparti en **30 jours par niveau**.
- **Chaque jour** : liste des mots (caractères + pinyin + traduction + prononciation 🔊).
- **5 exercices** :
  1. Relier les caractères ↔ pinyin (flèches automatiques, 3 niveaux de difficulté).
  2. Relier les caractères ↔ traduction (3 niveaux).
  3. Paires mélangées (caractères + pinyin en désordre).
  4. Composer les mots chinois à partir des caractères.
  5. Texte à trous guidé par le pinyin.
- **2 jeux de mémoire** :
  - 🤖 **Le Robot** : le robot prononce un mot, vous avez 10 secondes pour cliquer le bon caractère (le jeu continue seul en cas de dépassement).
  - 🃏 **Cartes mémoire** : les mots ratés reviennent jusqu'à la maîtrise.
- **Page Découverte** : pays, villes, sportifs, musiciens ; IA explorateur qui cherche informations et images ; accès à tous les moteurs de recherche (Google, Bing, Baidu, DuckDuckGo, YouTube, Wikipédia).
- **Progression** : suivi niveau par niveau, jour par jour, badges et récompenses.

## Utilisation

Ouvrez simplement `index.html` dans un navigateur (ou utilisez le lien GitHub Pages). Les comptes et la progression sont stockés localement dans le navigateur (`localStorage`).

### Email de bienvenue (optionnel)

Dans **Paramètres**, renseignez vos identifiants EmailJS (Service ID, Template ID, Public Key) pour envoyer un email de bienvenue. Sans configuration, la notification s'affiche toujours dans l'application.

## Structure du projet

```
index.html   ← application (fichier unique, autonome)
src/         ← sources (styles.css, data.js, core.js, views.js, exercises.js, games.js, main.js)
build.py     ← script qui reconstruit index.html à partir de src/
```

Modifiez les sources dans `src/`, puis :

```bash
python build.py
```

## Note

La page **Découverte** interroge Wikipédia / Wikimedia Commons. Si ces services ne sont pas accessibles depuis votre réseau, l'application affiche un message de repli et propose les moteurs de recherche.
