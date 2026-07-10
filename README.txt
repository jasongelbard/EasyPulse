EasyPulse - version web (export statique) - mise a jour du 10/07/2026
=======================================================================

Contenu de ce dossier
----------------------
- index.html   : la page a heberger, point d'entree du site
- app.js       : l'application compilee (issue de app.jsx), prete a l'emploi
- app.jsx      : le code source lisible/modifiable de l'application (si besoin de reprendre le developpement)
- data.json    : les donnees qui changent chaque jour (notifications, annonces Leboncoin, actualite telephonie)
- favicon.png  : icone de l'onglet du navigateur

Ce dossier contient TOUTES les fonctionnalites ajoutees le 10/07 (onglet Rotation produits,
onglet Achats prioritaires, cloche de notifications, ciblage du stock fournisseurs, etc.),
contrairement a la version precedente qui datait du 06/07.

Comment mettre le site en ligne
---------------------------------
Aucune etape de build n'est necessaire : il suffit d'heberger ces 5 fichiers tels quels
(comme un site web statique classique), TOUS DANS LE MEME DOSSIER (les chemins sont relatifs).

- Netlify / Vercel / Cloudflare Pages : glisser-deposer le dossier dans l'interface (plan gratuit disponible)
- GitHub Pages : deposer les fichiers dans un repo et activer Pages
- Un hebergeur mutualise classique (OVH, o2switch, etc.) : envoyer les fichiers par FTP a la racine du site

Point d'attention technique (CDN)
------------------------------------
index.html charge React, ReactDOM et Recharts depuis un CDN public (unpkg.com). Cela necessite
que le site final ait acces a internet. Ces adresses n'ont pas pu etre testees en conditions
reelles depuis cet environnement de travail (acces reseau restreint ici) ; si les graphiques ne
s'affichent pas une fois en ligne, verifier en priorite l'adresse du CDN Recharts.

NOUVEAU : comment les notifications se mettent a jour une fois le site en ligne
-----------------------------------------------------------------------------------
Le fichier app.js va chercher data.json a chaque chargement de page (avec cache desactive),
et l'utilise pour remplir la cloche de notifications, les annonces Leboncoin et l'actualite
telephonie. Si data.json est absent, inaccessible, ou que le site est ouvert en local sans
serveur, l'application demarre simplement avec des notifications vides (rien n'est invente).

Ce mecanisme a ete teste et verifie en local (rechargement avec un data.json modifie => la
cloche se met bien a jour), donc techniquement il fonctionne. Ce qui reste a mettre en place
pour que ce soit vraiment automatique une fois deploye sur internet : que quelque chose pousse
un nouveau data.json sur l'hebergement chaque matin. Deux facons de le faire :

1) Automatique (recommande) : le depot du site est sur GitHub, et la tache planifiee EasyCash
   pousse elle-meme le data.json du jour sur ce depot chaque matin a 8h (via un jeton d'acces
   que vous generez et fournissez une seule fois). L'hebergement (GitHub Pages / Netlify /
   Vercel connecte au depot) republie automatiquement en quelques secondes. C'est l'option
   en cours de mise en place.

2) Manuel : chaque matin, remplacer le fichier data.json sur votre hebergement par celui recu
   dans la conversation. Fonctionne sans configuration supplementaire, mais demande une action
   manuelle quotidienne.

Si vous preferez ne pas dependre d'un CDN externe pour React/Recharts, on peut aussi heberger
ces librairies directement dans le dossier du site : dites-le et on prepare cette version.
