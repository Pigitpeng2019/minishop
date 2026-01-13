const Jimp = require('jimp');
const fs = require('fs');
(async () => {
  const outDir = 'miniprogram/images/tab';
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const items = [
    {name: 'home', color: 0x2f86ffff, letter: 'H'},
    {name: 'home-active', color: 0x0646b8ff, letter: 'H'},
    {name: 'category', color: 0x28c76fff, letter: 'C'},
    {name: 'category-active', color: 0x1aa05eff, letter: 'C'},
    {name: 'cart', color: 0xff8a1aff, letter: 'C'},
    {name: 'cart-active', color: 0xcc6d1500, letter: 'C'},
    {name: 'mine', color: 0xaa4bff00, letter: 'M'},
    {name: 'mine-active', color: 0x6f2dbbff, letter: 'M'}
  ];
  for (const it of items) {
    const img = new Jimp(128, 128, it.color);
    const font = await Jimp.loadFont(Jimp.FONT_SANS_64_WHITE);
    img.print(font, 32, 24, it.letter);
    const path = `${outDir}/${it.name}.png`;
    await img.writeAsync(path);
    console.log('Created', path);
  }
})();
