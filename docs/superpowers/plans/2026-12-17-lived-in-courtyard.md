# Lived-in courtyard and working interiors

> **For agentic workers:** Work on separate model and scene layers. Use test-driven development where there is behavior to check. Leave the user's working tree uncommitted.

**Goal:** Keep the oppressive scale of the Shaft while making its inhabited island feel repaired, used, and exposed to fallout from above.

**Architecture:** Keep both Sculta models and existing material and atlas conventions. Add one bounded animated mesh for courtyard wind litter, under the existing starter zone and reduced-motion loop. Reuse shared model, collision and support pivots instead of moving visuals alone.

- [x] Move salvage bench flush to the left portion of the front facade (facing the entrance). Move and rotate the bonsai without blocking the door-to-bridge view. Update tank designation and controls.
- [x] Rebuild garage props and prints: sorted fasteners, hanging tools, vise, photo clock, work jacket, spectrophotometer, and original shift poster. No exterior notice header.
- [x] Rebuild cabin table, electronics and soap from documented shapes/packaging. Add quiet clock flicker and halo with steady reduced motion.
- [x] Remove arch shift register, retain Восток-3 plate and add massive gate actuators. Shift and dress rear equipment under existing canopy.
- [x] Add sparse static litter, wind-dragged wrappers, tethered ribbons and short periodic fallout, all decorative. Test attachment invariants, ground contacts, and quiet periods.
- [x] Rebuild both GLBs, run tests and build, and check the muted local preview. No commit, push or deployment.

## Визуальные референсы

- [Carhartt J01 Duck Detroit](https://www.carhartt.com/en-eu/p/iconic-j01-duck-detroit-jacket/103828-BRNMREG): рабочая куртка из плотного хлопка, контрастный воротник, косые карманы и нагрудная нашивка.
- [Thermo Scientific GENESYS 20, лаборатория Chalmers](https://life-instruments.fsc.chalmers.se/WebForms/Equipment/EquipmentView.aspx?toolId=256): отсек кюветы отдельно от дисплея и клавиш; прибор не должен напоминать печь.
- [Генрих Хофман, портрет Христа](https://commons.wikimedia.org/wiki/File:Jesus_Christ_-_Hofmann.jpg): общественное достояние; уменьшенная репродукция под циферблатом.
- [Крем-мыло «Бархатные ручки», 240 мл](https://www.silky-hands.ru/product/mylo-dla-ruk/krem-mylo-intensivnoe-pitanie/): форма дозатора и рисунок лицевой этикетки.
- [«Электроника МС 6105.05»](https://oldcrap.org/2024/02/18/электроника-мс-6105-05/) и [«Юность-406Д»](https://rw6ase.narod.ru/index1/tw/tw_chb_mal/junost406.html): характер старых монитора и малогабаритного телевизора. В игре стилизации, не точная копия.

Проверка: 137 тестов, TypeScript, сборка Vite и diff --check прошли. В локальном превью проверены кадр двора с новыми позициями, порывы ветра, интерфейс и обновлённый интерьер. Планировка, этикетки и оборудование дополнительно проверены лучами по собранной геометрии. Изменения не публиковались.
