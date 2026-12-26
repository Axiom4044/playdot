# 字体说明

`wandian-display.woff2` 是站点的展示字体（CSS 中的 `--font-display` / `"Wandian Display"`），
来自开源字体 **得意黑 Smiley Sans**（作者 atelierAnchor，SIL Open Font License 1.1）。

- 原始项目：<https://github.com/atelier-anchor/smiley-sans>
- 许可全文：见同目录 `OFL.txt`（随字体一并分发）

## 为什么要改名为 Wandian Display

得意黑带有保留字体名（Reserved Font Name：`Smiley`、`得意黑`）。按照 OFL 1.1 的要求，
对字体做裁剪（子集化）属于“修改版本”，修改版本不能继续使用保留字体名。
因此本目录下的字体文件：

1. 只保留站点实际用到的字符（约 100 KB，原始完整字体约 1.1 MB）；
2. 内部名称已改为 `Wandian Display`，版权、作者与许可信息保持原样；
3. 仍按 OFL 1.1 分发，可用于个人与商业项目，但不得单独出售字体本身。

## 重新生成

站点新增文案后，如出现展示字体缺字（回退到系统字体），可重新裁剪：

```bash
pip install fonttools brotli
python3 scripts/subset-font.py --source /path/to/SmileySans-Oblique.ttf.woff2
```

脚本会扫描 `index.html`、`site.webmanifest` 与 `assets/js` 下的全部脚本，
自动收集字符、重命名字体并输出到本目录的 `wandian-display.woff2`。
