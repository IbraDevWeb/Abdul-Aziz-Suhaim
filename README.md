# Tilâwa — Écouter le Coran

PWA en français avec les noms des sourates en arabe, conçue pour l'iPhone et aussi accessible sur ordinateur. Le dépôt et son URL restent inchangés.

## Deux bibliothèques

- **Abdul Aziz Suhaim** : les 18 MP3 originaux (186 926 393 octets), sans modification. Le catalogue ne garantit pas que chacun contient une sourate intégrale.
- **Maher Al-Mu‘aiqly** : les 114 sourates, récitation Hafs, à écouter en ligne via la bibliothèque audio [MP3Quran](https://apiquran.mp3quran.net/fr/maher). Les fichiers sont hébergés par MP3Quran, pas copiés dans ce dépôt. Les tailles annoncées (1 306 054 271 octets au total) proviennent de son [index CDN](https://cdn.mp3quran.net/audio/legacy/server12.mp3quran.net/maher/128/) du 28 septembre 2026. La [documentation pour développeurs](https://apiquran.mp3quran.net/fr/api) est disponible auprès de MP3Quran. Les durées de lecture sont découvertes par le lecteur à l'ouverture des fichiers.

Les deux catalogues ont leurs favoris et leurs téléchargements distincts. Changer de bibliothèque ne coupe pas la récitation en cours. Les contrôles précédent/suivant, la boucle et le mode aléatoire suivent le récitant en cours d'écoute. Les favoris, la position de lecture et les audios téléchargés de l'ancienne version sont conservés (mêmes clés de stockage et chemins audio).

## Fonctionnalités

- Lecteur HTML5 : enchaînement automatique, boucle, répétition, mode aléatoire, vitesse, déplacement dans la piste et avance/recul de 15 secondes.
- Recherche par numéro ou nom de sourate (arabe et translittération), filtres favoris et hors ligne.
- Deux palettes visuelles et cartes de sélection des récitations ; mini-lecteur fixe sur mobile lorsqu'on défile au-delà du lecteur complet.
- Téléchargement individuel ou complet, progression et annulation. Suppression du cache par récitant.
- Reprise de la dernière piste, position et préférences. Un appui sur Lecture est nécessaire après réouverture.
- PWA autonome installable sans dépendances JavaScript externes ; interface mise en cache par le service worker. Les fichiers téléchargés sont servis avec des réponses de plages d'octets HTTP 206.
- Media Session API lorsque prise en charge : commandes système, écran verrouillé et Bluetooth selon le navigateur et l'OS.

## Installer sur iPhone et écouter sans connexion

1. Ouvrir [le site GitHub Pages](https://ibradevweb.github.io/Abdul-Aziz-Suhaim/) dans Safari → Partager → Sur l'écran d'accueil.
2. Ouvrir l'application installée, sélectionner le récitant et télécharger les pistes souhaitées. Les téléchargements peuvent prendre du temps : utiliser le Wi-Fi et garder l'application au premier plan.
3. Vérifier le nombre de pistes disponibles dans le filtre **Hors ligne**, puis couper la connexion et rouvrir l'application.

Pour Al-Mu‘aiqly, le téléchargement direct dépend de la disponibilité du serveur MP3Quran et de ses en-têtes CORS (autorisation de lecture inter-origines). Si le serveur bloque cette opération, utiliser **Importer des MP3** avec les fichiers de la récitation pour lesquels vous disposez de l'autorisation nécessaire. Ils doivent avoir un nom numérique de 001.mp3 à 114.mp3 (ex. 018.mp3 pour Al-Kahf). L'import reste local à l'appareil : il ne téléverse aucun fichier vers GitHub. Vérifier que les fichiers importés correspondent effectivement au récitant et à la sourate, l'application ne pouvant pas reconnaître la voix.

iOS peut isoler les données de Safari de celles de la PWA installée, supprimer le cache en cas de manque d'espace, et interrompre les téléchargements ou la lecture en arrière-plan. Le stockage persistant et la lecture en arrière-plan ne sont pas garantis.

## Développement

Depuis le dépôt :

```sh
python -m http.server 8000
```

Ouvrir http://localhost:8000/ (HTTPS ou localhost est nécessaire pour le service worker). Le déploiement GitHub Pages peut utiliser la branche `main`, dossier `/(root)` ; le fichier `.nojekyll` est conservé.

- `tracks.js`, `tracks.json` : catalogue local original.
- `reciters.js` : catalogue unifié, identifiants distincts et URLs des streams Al-Mu‘aiqly.
- `index.html`, `styles.css`, `app.js` : interface et lecteur.
- `sw.js` : cache de l'interface et réponses audio HTTP Range.
- `manifest.webmanifest`, `icons/` : installation.
- `audio/` : audios Suhaim originaux.
- `tests/` : tests du catalogue, de l'état du lecteur et du cache.

Incrémenter `SHELL` dans `sw.js` après toute modification de l'interface ; conserver le cache audio indépendant. Ne pas changer les IDs ni les chemins audio sans migration de l'état local.

## Tests

```sh
node --check app.js
node --check sw.js
node --check reciters.js
node --test tests/*.test.*
```

Les tests unitaires ne nécessitent aucune dépendance npm. Les tests de lecteur utilisent un DOM et des audios simulés pour vérifier les transitions entre récitateurs, les favoris, le stockage séparé et la file de lecture. Tester aussi sur un véritable iPhone : installation depuis Safari, écoute en ligne, téléchargement (selon CORS), import, lecture hors ligne, mini-lecteur et reprise après fermeture.
