# Steakatomy

**Find your steak in the cow.** A 3D cow you can turn, open up and click, showing where 30 beef cuts sit in the body and why they differ.

**Live page: https://max-jesch.github.io/steakatomy/**

![A cow with a see-through body and the ribeye marked in red on its back](assets/preview.jpg)

- Pick a cut from the list or click the animal.
- Slide the knife along the back and watch the steak change from chuck eye to ribeye, strip, T-bone and porterhouse.
- Switch between raw and seared, boneless and bone-in, and between the cut alone, all muscles and the live cow.
- Every cut shows where it is, what the muscle does, how it looks on the plate, how to cook it, its German name, and its tenderness where it was measured.

## How accurate is it?

The skeleton has the real counts: 13 pairs of ribs, 6 lumbar vertebrae, 18 tail vertebrae. The rib cuts start and end where the USDA specification puts them. The steak outlines were traced by eye from labelled Texas A&M teaching sections at four points along the back and blended in between. Muscles elsewhere are simplified, and thin cover muscles are left out so the cuts below stay visible.

Found a mistake? Please open an issue.

## Build

The site is plain static files: `index.html` and `assets/`. No server code, no tracking, no requests to other sites.

To change text, cuts or behaviour, edit `src/page.html`, `src/cuts.js` or `src/app.js`, then:

```sh
cd src && python3 make.py
```

This also writes `debug.html`, a self-test build that is not committed.

To rebuild the 3D shapes themselves (Python with `numpy<2`, `scipy`, `trimesh`, `scikit-image`, `pillow` and `fast-simplification==0.1.7`):

```sh
cd src && python3 volume.py models && python3 bones.py && python3 pack.py models && python3 make.py
```

## Sources and credits

- Steak sections: [Texas A&M Meat Science](https://meat.tamu.edu/meat-science/teaching/ansc-307-meats/)
- Cut limits: [USDA Institutional Meat Purchase Specifications, Series 100](https://www.ams.usda.gov/sites/default/files/media/IMPS100SeriesDraft2020.pdf)
- Tenderness: [ranking of 40 beef muscles](https://meat.tamu.edu/?p=4435), University of Nebraska and NCBA
- Hide model: [Black Angus Cow by Mint](https://mint.gg/free-3d-models/black-angus-cow), CC0
- [three.js](https://threejs.org), MIT ([licence](assets/three-LICENSE.txt))
- [Sofia Sans](https://github.com/lettersoup/Sofia-Sans), SIL Open Font License ([licence](assets/SofiaSans-OFL.txt))
