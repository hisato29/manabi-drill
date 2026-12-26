# 3Dの作り方（そうび・ボス・ガチャ）

アプリが使うのは、リポジトリ直下の `game3d.js`（3Dの本体）と `3d/`（モデルと画像）だけです。このフォルダは、それを作り直すための元データです。

| フォルダ | 中身 |
|---|---|
| `blender/` | Blender（Python の `bpy`）で形・色・画像を作るスクリプト。`weapons.py` `shields.py` `heads.py` `bodies.py` `accs.py`＝そうび、`hero.py`＝主人公、`bosses.py`＝ボス、`props.py`＝闘技場・ガチャマシン・カプセル |
| `web/` | ブラウザで動かす側（three.js）。`battle.js`＝ボス戦、`fx.js`＝技の光、`gacha.js`＝ガチャの演出、`view.js`＝主人公の表示、`actors.js`＝ポーズと動き、`sound.js`＝効果音 |

## 作り直すとき

```sh
pip install bpy pillow                       # Blender 5 の Python 版
cd tools3d/blender
python build_gear.py OUT w01 s05             # そうび（番号を書かないと全部）→ OUT/raw/*.glb と OUT/icon/*.webp（4属性）
python build_boss.py OUT k1                  # ボス。k1〜k10 が gear.js の b1〜b10
python props.py OUT hero arena gacha capsule
cd ../web && npm install
node pack.mjs ../../3d/m OUT/raw/*.glb       # .glb を小さな .m3 にまとめる
cp OUT/icon/*.webp ../../3d/icon/
npm run build                                # src/ を直したとき → game3d.js
```

- 3Dが使えない端末や、ファイルが読めないときは、gear.js の平面の絵・画面にもどります。
- 「動きを減らす」設定の端末では、ガチャは短い演出になり、戦闘のゆれと光が弱くなります。
- 強さ・確率・ごほうびは gear.js と各ページが決めます。3Dは結果を見せるだけです。
- `shoot.mjs` は、決まったコマだけを撮る確認用の道具です（リポジトリを 8123 番ポートで配信して使う）。
