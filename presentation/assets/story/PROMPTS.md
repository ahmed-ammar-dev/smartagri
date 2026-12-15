# Images de l'histoire de Salah (scène 2)

La présentation fonctionne déjà sans ces images : elle affiche un décor dessiné.
Avec des photos générées par IA, la scène d'ouverture devient beaucoup plus réaliste.

## Mode d'emploi

1. Ouvrez **une seule conversation** ChatGPT (génération d'images) et faites les 4 images dans cette même conversation, dans l'ordre : le personnage reste ainsi le même.
2. Pour chaque image, copiez le bloc **Personnage** + le bloc **Style** + le prompt de la scène.
3. Demandez le **format paysage 1536 × 1024**.
4. Si l'homme change d'une image à l'autre, ajoutez : *« Same man, same clothes and same hat as in the previous image. »*
   Vous pouvez aussi renvoyer l'image S4 en pièce jointe comme référence.
5. Enregistrez les fichiers dans ce dossier (`presentation/assets/story/`) sous ces noms :
   - `s1-parcelle.png`
   - `s2-branche.png`
   - `s3-carnet.png`
   - `s4-colere.png`

   Le nom doit commencer par `s1`, `s2`, `s3` ou `s4`. Les formats PNG, JPG et WebP sont acceptés.
6. Reconstruisez la présentation depuis la racine du projet :

   ```
   node presentation/build.cjs
   ```

   La console affiche une ligne « histoire : s1-parcelle.png → story/s1 » par image trouvée.

> Taille du fichier : sans le module `sharp`, les images sont intégrées telles quelles, et 4 PNG ajoutent environ 10 Mo.
> Pour les compresser automatiquement (WebP, 2200 px de large), installez `sharp` une fois :
> `npm install --no-save --prefix presentation sharp`, puis relancez la construction.

## Cadrage

La scène est affichée en 16:9 avec des bandes noires de cinéma en haut et en bas.
On voit donc surtout **la bande centrale** de l'image, environ 70 % de sa hauteur.
Gardez le sujet au centre et évitez les détails importants près des bords haut et bas.

- **S3** : les feuilles animées jaillissent du **centre** de l'écran, le carnet doit donc y être.
- **S4** : l'animation garde le centre dégagé, le visage de Salah doit donc y être.

---

## Personnage (à coller dans chaque prompt)

```
Character: Salah, a Tunisian olive farmer in his late fifties, lean build, sun-weathered olive-tanned skin with deep wrinkles, short grey stubble beard, thick grey eyebrows, dark brown eyes. He wears a wide-brimmed woven palm-leaf straw hat (Tunisian "mdhalla"), a faded olive-green cotton work jacket over a beige collarless shirt, dark brown work trousers and dusty worn leather boots.
```

## Style (à coller dans chaque prompt)

```
Style: photorealistic documentary photograph, full-frame camera, natural late-afternoon golden-hour light, warm but slightly desaturated colours, fine film grain, realistic skin and textures, shallow depth of field. Region of Sfax, Tunisia, end of August, dry heat and dust in the air. No text, no watermark, no logo, not an illustration, not CGI. Landscape format 1536x1024.
```

---

## S1 · `s1-parcelle` — la parcelle oubliée

```
Wide establishing shot, 28mm lens. A neglected olive grove near Sfax at the end of a very hot summer: rows of dead olive trees with bare grey branches and a few dry brown leaves still hanging, cracked dry red-brown soil, dry yellow weeds, a broken black drip-irrigation pipe lying on the ground. Salah stands in the middle distance, small in the frame, seen from behind and slightly from the side, arms hanging, staring at the dead trees. Low sun behind the trees, long shadows, dusty haze. Keep Salah and the horizon in the central horizontal band of the image.
```

## S2 · `s2-branche` — la branche morte

```
Close-up, 85mm lens. Salah's weathered, calloused hand gently holds a dead olive branch: dry curled brown leaves, a few shrivelled black olives, cracked grey bark. The sleeve of his faded olive-green jacket is visible. In the soft, blurred background: rows of dead olive trees in golden backlight with floating dust. Quiet, sad mood. Subject in the centre of the frame.
```

## S3 · `s3-carnet` — le carnet

```
Close-up from slightly above, 50mm lens. On a rough, worn wooden table under a simple farm shelter, Salah's weathered hands are opening an old, overstuffed brown leather notebook. The notebook is crammed with loose papers sticking out on every side: receipts, yellow sticky notes, folded invoices, calendar pages, a hand-drawn field map; its elastic band has just snapped. The notebook sits exactly in the centre of the frame. Warm side light, dust particles, shallow depth of field. Nothing is flying yet.
```

## S4 · `s4-colere` — la colère

```
Medium shot, front view, eye level, 50mm lens. Salah stands in his dead olive grove, angry and exasperated: furrowed brows, clenched jaw, one hand raised in frustration, the other holding the open overstuffed notebook. Dozens of loose papers, receipts and sticky notes fly around him in a gust of wind and lie scattered on the dry ground, with motion blur. His face is in the centre of the frame and the area around his face stays clear; most flying papers are near the edges. Same golden light, dust in the air.
```
