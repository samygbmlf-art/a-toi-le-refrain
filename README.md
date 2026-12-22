# À TOI LE REFRAIN ! — guide d'utilisation

## Lancer le jeu

**Le plus simple (ordinateur).** Ouvrez `A-toi-le-refrain.html` dans Chrome, Edge ou Firefox. Tout est dans ce fichier, il fonctionne sans connexion.

**Version installable (téléphone, tablette, ordinateur, TV).** Le dossier `dist` est un site prêt à héberger. Une installation demande une adresse en https :

1. Déposez le dossier `dist` chez un hébergeur de sites statiques (Netlify, Cloudflare Pages, votre propre serveur…).
2. Ouvrez l'adresse obtenue.
   - Android, Chrome, Edge : menu du navigateur, puis « Installer ». Ou dans le jeu : Paramètres, Application.
   - iPhone, iPad : dans Safari, Partager, puis « Sur l'écran d'accueil ».
3. Après la première ouverture complète, le jeu marche hors connexion.

**Essai local.** Avec Node.js : `node serveur.mjs`, puis http://localhost:8080.

**Sur un téléviseur.** Branchez un ordinateur en HDMI ou diffusez l'onglet, puis touchez l'icône plein écran. Si une enceinte sans fil retarde le son, réglez « Décalage des paroles » dans les paramètres.

## Jouer

1. Choisissez un mode, un prénom et un avatar, puis « Lever de rideau ».
2. Choisissez une catégorie, une chanson, et « En scène ».
3. Chantez. La musique s'arrête : des mots manquent.
4. **Écrire** : un mot par case, la barre d'espace passe à la suivante. **Dicter** : le micro remplit les cases. **Chanter** : l'animateur regarde la réponse et valide chaque mot.
5. « Proposer ma réponse », puis « Valider définitivement ».

Au buzzer, touchez votre zone ou les touches 1 à 8 du clavier. Échap ouvre la pause. Une partie quittée se reprend depuis le menu, à la manche en cours.

## Jouer sur une playlist Deezer (« Chante la suite »)

1. Menu, « Jouer sur une playlist Deezer » (ou, dans Partie rapide, Solo, Multijoueur et Soirée : Chansons, « Playlist Deezer »).
2. Cherchez une playlist publique, ou collez son adresse complète (`https://www.deezer.com/.../playlist/123456`). Un lien court `link.deezer.com` doit d'abord être ouvert dans le navigateur.
3. L'extrait démarre puis se coupe. Le joueur chante la suite et touche « J'ai chanté, la réponse ! ». La musique reprend, l'animateur juge.

Une connexion est nécessaire, sans compte ni clé. Les extraits durent 30 secondes et sont lus en direct, sans copie. L'usage de l'API est soumis aux conditions de Deezer : https://developers.deezer.com/termsofuse

## Ajouter vos chansons

Bibliothèque musicale, « Ajouter une chanson » :

1. **Fichiers** : une piste MP3, WAV ou OGG, et des paroles LRC ou TXT (ou collées).
2. **Synchroniser** : inutile avec un LRC. Sinon, lancez la lecture et touchez « Marquer » au début de chaque vers. « Mot à mot » donne un calage plus fin.
3. **Coupures** : choisissez un niveau, touchez le premier mot à cacher, ajustez et testez. Ou laissez le jeu proposer.

Les chansons restent sur l'appareil. N'importez que des titres dont vous avez les droits.

## Bon à savoir

- iPhone : le bouton silencieux coupe le son du jeu.
- La dictée dépend du navigateur (absente de Firefox) et passe souvent par son service en ligne. Clavier et animateur fonctionnent toujours.
- Safari lit mal certains OGG : préférez le MP3.
- Effacer les données du navigateur efface scores et chansons importées.

## Musique et droits

Neuf titres sont des compositions originales, paroles comprises, créées pour l'application. Sept sont des airs anciens dont paroles et musique figurent comme relevant du domaine public (voir la fiche de chaque titre). Tous les enregistrements et bruitages sont synthétisés par les scripts de `tools/`, sans échantillon tiers. Polices : Anton et DM Sans, licence SIL OFL (`dist/fonts`).

## Pour les développeurs

`npm install`, `npm run build` (produit `dist` et `dist-autonome`), `npm test`. Les tests de parties complètes sont dans `tests/*.cjs` (Playwright, serveur lancé). `src/lib` contient la logique, `src/screens` les écrans, `tools/songs.py` les partitions, `tools/render.py` et `tools/sfx.py` le rendu audio (Python, numpy, scipy, ffmpeg).
