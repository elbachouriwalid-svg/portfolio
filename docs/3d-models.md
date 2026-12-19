# Modèles 3D fabricants (optionnels)

Le décor 3D du site fonctionne **sans aucun fichier** : les 37 composants (robotique,
automates, sécurité machine, servo-entraînements, électronique, appareillage électrique,
réseaux, capteurs, pneumatique / hydraulique, mécanique, infrastructure — liste dans
`DESIGN.md`) sont générés de façon procédurale dans
`src/components/three/backdrop/models/` (0 Ko à télécharger).

Vous pouvez remplacer un modèle générique par un **fichier CAO officiel** d'un fabricant,
à condition que sa licence autorise l'affichage sur un site web.

## 1. Récupérer le fichier

Sources fabricants habituelles (compte gratuit généralement requis, licence à lire) :

| Composant | Où chercher |
|---|---|
| Robot ABB | Bibliothèque CAO ABB Robotics (fichiers STEP par référence IRB) |
| Siemens S7-1200 / S7-1500 / ET 200SP / SINAMICS | Siemens Industry Online Support → CAx Download Manager |
| Roulements SKF | SKF → fiche produit → modèles CAO |
| Vérins, terminaux de distributeurs, FRL Festo | Festo → configurateur produit → téléchargement CAO |
| Relais / contrôleurs de sécurité PILZ | PILZ → fiche produit → téléchargements → données CAO |
| Contacteurs, disjoncteurs, alimentations Schneider Electric | Schneider Electric → fiche produit → « CAD files » |
| Borniers, connecteurs M12, switches Phoenix Contact | Phoenix Contact → fiche produit → téléchargements → CAO |
| Capteurs IFM / SICK / Omron | fiche produit → onglet téléchargements (STEP) |
| Motoréducteurs SEW-Eurodrive, servos Lenze | portails CAO des fabricants (souvent via configurateur) |
| Axes linéaires, hydraulique Bosch Rexroth | Rexroth Store / configurateurs → CAO |
| E/S EtherCAT Beckhoff | Beckhoff → fiche produit → « CAD data » |
| Robots, pinces, changeurs d'outils | ABB Robotics, fabricants de préhenseurs (bibliothèques STEP) |
| Bibliothèques multi-fabricants | TraceParts, CADENAS PARTcommunity (vérifier la licence de chaque pièce) |

Les identifiants à utiliser dans `models.config.ts` (`robot`, `safetyRelays`, `valveTerminal`,
`servoAxis`, `controlPanel`, `ethSwitch`…) sont listés dans `compositions.ts` (type `ModelId`).
En développement, `http://localhost:3000/?backdrop=<id>` affiche un modèle seul pour vérifier
l'échelle et l'orientation d'un GLB.

Préférez les formats **STEP** (`.stp/.step`) ou directement **glTF/GLB** si proposé.

## 2. Convertir et optimiser

```bash
# STEP → GLB : FreeCAD, Blender (add-on STEP) ou CAD Assistant (Open Cascade)
# Puis compression (géométrie Meshopt + simplification) :
npx @gltf-transform/cli optimize robot-raw.glb robot.glb --compress meshopt --texture-compress webp
```

Objectif : **< 1,5 Mo par modèle** (idéalement < 800 Ko). Supprimez les pièces internes
invisibles (vis, cartes électroniques) avant export.

## 3. Brancher le modèle

1. Déposez le fichier ici, ex. `public/models/abb-irb-1200.glb`.
2. Dans `src/components/three/backdrop/models.config.ts` :

```ts
robot: {
  glb: "/models/abb-irb-1200.glb",
  label: "ABB IRB 1200 (modèle CAO officiel ABB)",
  fit: 3.4,                         // taille max en unités de scène
  rotation: [-Math.PI / 2, 0, 0],   // si le fichier est exporté en Z-up
},
```

Le GLB est chargé en différé ; le modèle procédural reste affiché pendant le chargement
et en cas d'erreur. Les décodeurs Draco et Meshopt sont activés.

> Règle : ne nommez un fabricant / une référence dans `label` que si le fichier est
> réellement ce produit. Les modèles procéduraux restent étiquetés « générique ».
