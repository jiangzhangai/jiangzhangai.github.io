# 内容源（三篇打字文案 + 老庄）

这里只放**人改的源文件**。生成物不在这里。

## 三篇打字文案

| 篇目 | 中文 | 英文 |
|---|---|---|
| 华夏古道溯源 | `home_zh.txt` | `home_en.txt` |
| 先秦经典考证 | `kaozheng_zh.txt` | `kaozheng_en.txt` |
| 问道一：什么是道？ | `wendao_001_zh.txt` | `wendao_001_en.txt` |

## 老、庄

| 篇目 | 中文 | 英文 |
|---|---|---|
| 《老子》 | `lao_zh.txt` | `lao_en.txt` |
| 《庄子》 | `zhuang_zh.txt` | `zhuang_en.txt` |

## 格式

- UTF-8 纯文本，一行一段；
- 第一行是标题；
- 不用 Markdown 的 `#`、`##`；
- `home_zh.txt`、`kaozheng_zh.txt` 源文用简体，构建时自动转繁体；
- `wendao_001_zh.txt` 保留现有 `# / ## / ###` 行结构；
- 中英文文件行数必须对应（`wendao` 尤其）。

## 改完以后

```powershell
cd G:\OpenMythosData\Websites\work\playlist
python -I -B build_l5.py
cd G:\OpenMythosData\Websites\www-l5
npm run build
```

`build_l5.py` 只写：

```text
G:\OpenMythosData\Websites\www-l5\src\playlist-home.js
G:\OpenMythosData\Websites\www-l5\src\playlist-pieces.js
```

**不碰 `www` 线上。**

旧播放单、旧生成脚本、抓取/导入脚本、原始 JSON、旧稿，已移到：

```text
H:\Website_bak\legacy\playlist-work
```

不再放在这个目录里。
