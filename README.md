# Steak’s Anatomy

**Find your steak in the cow.** A 3D cow you can turn, open up and click, showing where 30 beef cuts sit in the body, why they differ, and what they are called in Europe.

**Live page: https://max-jesch.github.io/steaks-anatomy/**

![A cow with a see-through body and the T-bone marked in red on its back, next to a drawn T-bone steak](assets/preview.jpg)

- Pick a cut from the list or click the animal.
- Slide the knife along the back and watch the steak change from chuck eye to ribeye, strip, T-bone and porterhouse.
- Switch the whole cow from US cuts to 25 German cuts, from Fehlrippe to Ochsenschwanz.
- See on one ruler where the US, Germany, Austria, France and Britain cut the same back, and what your slice is called in each.
- Switch between boneless and bone-in, and between the cut alone, all muscles and the live cow.
- Every cut shows where it is, what the muscle does, how it looks on the plate, how to cook it, its names in Germany, Austria, France, Italy and Britain where a reliable one was found, and its tenderness where it was measured.

## How accurate is it?

The skeleton has the real counts: 13 pairs of ribs, 6 lumbar vertebrae, 18 tail vertebrae. The rib cuts start and end where the USDA specification puts them. The steak outlines were traced by eye from labelled Texas A&M teaching sections at four points along the back and blended in between. Muscles elsewhere are simplified, and thin cover muscles are left out so the cuts below stay visible.

The country borders on the ruler are the textbook ones. Real shops move them by a rib or two, and names change from region to region.

Found a mistake? Please open an issue.

## Build

The site is plain static files: `index.html` and `assets/`. No server code, no tracking, no requests to other sites.

To change text, cuts or behaviour, edit `src/page.html`, `src/cuts.js`, `src/europe.js` (German cuts and European names) or `src/app.js`, then:

```sh
cd src && python3 make.py
```

This also writes `debug.html`, a self-test build that is not committed.

To change only the drawn steak outlines, edit `src/keys.py`, then run `python3 keys.py && python3 make.py` in `src/` (needs `numpy` and `scipy`).

To rebuild the 3D shapes themselves (Python with `numpy<2`, `scipy`, `trimesh`, `scikit-image`, `pillow` and `fast-simplification==0.1.7`):

```sh
cd src && python3 volume.py models && python3 bones.py && python3 pack.py models && python3 make.py
```

## Sources and credits

- Steak sections: [Texas A&M Meat Science](https://meat.tamu.edu/meat-science/teaching/ansc-307-meats/)
- Cut limits: [USDA Institutional Meat Purchase Specifications, Series 100](https://www.ams.usda.gov/sites/default/files/media/IMPS100SeriesDraft2020.pdf)
- Tenderness: [ranking of 40 beef muscles](https://meat.tamu.edu/?p=4435), University of Nebraska and NCBA
- European names: [AMA cut database](https://www.fleisch-teilstuecke.at/de-at) (Austria, Germany, Britain, Italy, France), checked against the [AHDB Meat Purchasing Guide](https://projectblue.blob.core.windows.net/media/Default/Trade/MPG/Meat_Purchasing_Guide_2019.pdf), the [French agriculture ministry's cut list](https://info.agriculture.gouv.fr/boagri/document_administratif-d6f82b4e-054e-4a1a-95a7-789a1e46213c/telechargement) and the [USMEF nomenclature guide](https://northernbeef.com/wp-content/uploads/2026/02/1064.GUIDE_beef-cuts_ingles_09oct13.pdf)
- Borders along the back: Germany from the DLG rules as described on [German Wikipedia](https://de.wikipedia.org/wiki/Roastbeef), Austria from the [federal ministry](https://www.bmluk.gv.at/themen/lebensmittel/trad-lebensmittel/speisen/rostbraten.html), France from the ministry list and [butcher training notes](https://data.over-blog-kiwi.com/0/53/96/36/201308/ob_e10b17_technologie-avt-5-boeuf-1-11.pdf), Britain from AHDB
- Hide model: [Black Angus Cow by Mint](https://mint.gg/free-3d-models/black-angus-cow), CC0
- [three.js](https://threejs.org), MIT ([licence](assets/three-LICENSE.txt))
- [Sofia Sans](https://github.com/lettersoup/Sofia-Sans), SIL Open Font License ([licence](assets/SofiaSans-OFL.txt))
