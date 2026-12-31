# Suhaim — Écouter le Coran

PWA autonome en français, avec les noms des sourates en arabe. Les 18 fichiers MP3 transmis sont conservés sans modification (186,9 Mo, environ 3 h 08). Le catalogue utilise leur numérotation ; il ne prétend pas contenir les 114 sourates ni garantir que chaque fichier contient une sourate intégrale.

## Fonctionnalités

- Lecteur HTML5, enchaînement automatique, boucle de la liste par défaut, répétition d'une piste, lecture aléatoire, vitesse, avance/recul de 15 secondes et recherche dans la piste.
- Téléchargement individuel ou complet, progression, annulation et suppression des téléchargements. Hors connexion, la lecture continue ignore les pistes non téléchargées.
- Reprise de la dernière piste et de la position, préférences et favoris enregistrés localement. Un appui sur Lecture est nécessaire après réouverture.
- PWA installable, icônes incluses, interface responsive, aucun CDN ni dépendance externe. Le service worker met en cache l'interface et sert les plages d'octets des MP3 téléchargés (HTTP 206).
- Media Session API lorsque prise en charge : commandes système, écran verrouillé et Bluetooth selon le navigateur et l'OS.

## Essayer en local

Depuis le dossier `suhaim-pwa`, dans un terminal avec Python 3 :

```sh
python -m http.server 8000
```

Ouvrir http://localhost:8000/ dans Chrome, Edge ou Safari. Ne pas ouvrir `index.html` par double-clic : un service worker nécessite HTTPS ou localhost. Pour tester hors ligne, attendre la disponibilité du bouton de téléchargement, télécharger toutes les pistes, puis passer hors ligne dans les outils du navigateur et recharger l'application. Vérifier la lecture, les déplacements dans un MP3, le passage à la piste suivante et la reprise après fermeture.

## Publier sur le dépôt GitHub existant

Le dépôt public `https://github.com/IbraDevWeb/Abdul-Aziz-Suhaim` était vide lors de la vérification. Depuis le dossier extrait (celui contenant `index.html` et `.github`), avec Git installé et un compte GitHub autorisé :

```sh
git init -b main
git add .
git commit -m "Initialisation de la PWA Suhaim avec 18 récitations"
git remote add origin https://github.com/IbraDevWeb/Abdul-Aziz-Suhaim.git
git push -u origin main
```

Sur GitHub : Settings → Pages → Build and deployment → Source → **GitHub Actions**. Le workflow fourni `.github/workflows/pages.yml` déploie à chaque push sur `main`. Si le premier push a précédé l'activation de Pages, lancer le workflow depuis l'onglet Actions avec **Run workflow**. L'adresse attendue est `https://ibradevweb.github.io/Abdul-Aziz-Suhaim/` (elle ne fonctionne qu'après publication réussie). Le dépôt doit conserver les droits de publication de ces récitations ; vérifier les autorisations avant de rendre les MP3 publics.

Alternative sans workflow : sélectionner **Deploy from a branch**, `main`, `/(root)` dans Settings → Pages. Le fichier `.nojekyll` est inclus.

## Installer et écouter hors connexion

1. Ouvrir le site HTTPS dans le navigateur, puis cliquer sur Installer. Sur iOS, utiliser Safari → Partager → Sur l'écran d'accueil.
2. Ouvrir l'application installée, puis utiliser **Tout télécharger** (environ 187 Mo, Wi-Fi conseillé). Attendre 18/18. Sur iOS, les données du site et de l'application installée peuvent être distinctes : télécharger depuis l'application installée.
3. Couper la connexion, rouvrir l'application, appuyer sur Lecture. L'enchaînement est automatique dans l'ordre des pistes disponibles, avec boucle par défaut.
4. Ne pas effacer les données du site. Le navigateur peut supprimer le cache en cas de manque d'espace, et peut interrompre les téléchargements ou la lecture en arrière-plan selon le système. Garder l'application au premier plan pendant les téléchargements. La demande de stockage persistant est effectuée quand le navigateur le permet, mais n'est pas garantie. La PWA ne peut pas garantir la lecture en arrière-plan sur tous les appareils.

## Structure

- `index.html`, `styles.css`, `app.js` : interface et lecteur.
- `tracks.js`, `tracks.json` : catalogue (ID, noms, durée, taille, chemin). Les deux doivent rester synchronisés si des fichiers sont ajoutés.
- `audio/` : les fichiers originaux, chacun sous la limite GitHub de 100 Mo.
- `sw.js` : cache de l'interface et réponses audio HTTP Range.
- `manifest.webmanifest`, `icons/` : installation.
- `.github/workflows/pages.yml` : déploiement.
- `tests/offline.test.cjs` : tests unitaires du catalogue et du cache audio.

## Maintenance

Pour mettre à jour l'interface, modifier les fichiers et incrémenter `SHELL` dans `sw.js` (p. ex. `suhaim-shell-v2`). Le cache audio reste indépendant. Si vous remplacez des MP3 par des versions différentes, utiliser de nouveaux noms de fichier dans le catalogue et/ou gérer explicitement la migration du cache audio ; mettre également à jour la version correspondante dans `app.js` et `sw.js` si nécessaire. Pour ajouter des pistes, mettre à jour le catalogue avec des tailles exactes (en octets) et des durées en secondes. Les MP3 ne sont pas téléchargés automatiquement au démarrage.

## Tests

```sh
node --check app.js
node --check sw.js
node --test tests/offline.test.cjs
```

Les tests unitaires sont réalisables avec Node.js 22 sans installation npm. Ils valident notamment les 18 fichiers, les chemins du manifeste et la réponse de plages d'octets hors connexion avec un MP3 réel. Le test navigateur de bout en bout n'a pas pu être exécuté dans l'environnement de création (navigation locale bloquée par une politique Chromium). Tester sur le site publié, notamment sur iOS et Android, avant une diffusion large.
