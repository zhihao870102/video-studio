# 剪輯工作台

在瀏覽器裡剪旅遊紀錄和 Reels 的影片剪輯工具。影片在自己的裝置上處理，不會上傳。

**網址：** https://zhihao870102.github.io/video-studio/

## 功能

| 分類 | 內容 |
|---|---|
| 剪接 | 分割、修頭尾、拖曳換順序、復原。片段自動靠緊，字幕跟著片段走 |
| 畫面 | 直式／橫式／方形、填滿畫面、模糊背景、濾鏡、變速、定格、轉場 |
| 文字 | 標題樣式、字幕、匯入與匯出 SRT |
| 聲音 | 配樂、音量、淡入淡出 |
| 自動字幕 | 用 Whisper 在瀏覽器裡辨識，結果轉成台灣用字。第一次使用要下載模型 |
| 匯出 | MP4（H.264＋AAC），720p 或 1080p |
| 教學 | 介面導覽、操作說明、範例影片 |

作品存在瀏覽器裡，清除瀏覽資料會一起刪掉。建議使用最新版 Chrome 或 Edge。

## 開發

```
npm install
npm run dev        本機預覽
npm run check      型別檢查
npm run build      產生 dist/
npm run licenses   更新授權頁（增減套件後執行）
```

## 更新方式

推到 `main` 分支後，GitHub 會自動建置並更新網站，約需兩三分鐘。

## 檔案結構

```
src/pages/              首頁與剪輯頁
src/components/editor/  素材、預覽、屬性、時間軸、手機版
src/components/help/    導覽與教學
src/core/               專案、時間軸、播放的狀態管理
src/lib/timeline/       時間軸規則（magnet.ts 負責片段靠緊與字幕跟隨）
src/lib/captions/       字幕斷句、SRT、繁體轉換
src/services/           畫面繪製、匯出、語音辨識、儲存
public/samples/         範例影片與配樂（自行產生）
public/ort/             語音辨識核心
```

## 來源與授權

改作自 [Cutia](https://github.com/msgbyte/cutia)（MIT），Cutia 源自 OpenCut。本專案同樣以 MIT 授權公開，其他套件的授權見 `public/licenses/`。
