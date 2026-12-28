# Golf Stimulator 高爾夫模擬器

[開啟練習場](https://jeniebeez.github.io/Golf_Stimulator/) · [原始 MVP](mvp.md) · [功能規格](specs/001-airgolf/spec.md) · [驗收紀錄](specs/001-airgolf/verification.md)

這是以單鏡頭姿態估算揮桿的手機練習工具。飛行距離與方向為模擬值，適合比較揮桿節奏與力道。系統沒有量測實際球速、桿面或旋轉。

## 第一次使用

1. 用手機 Safari 或 Chrome 開啟網址。先選球桿與左／右打。可按「體驗示範」免相機試玩三種力道。
2. 實際練習前確認四周和上方淨空，無人、寵物、障礙物或實體球。空間不足請使用示範。手機直立放在假想球的飛行方向，距離約 2–2.5 公尺並避開球桿揮動範圍。讓全身入鏡，若人像側倒可用右上角旋轉鍵校正。
3. 按「開始練習」，同意安全提示與相機權限。直式預覽會填滿瀏覽器可視區，操作提示直接顯示在影像上。首次開啟需連網下載模型與推論程式。影像與姿態資料僅在裝置端運算。
4. 側身站好，右打左肩朝手機，左打右肩朝手機。全身對位後，依畫面上的紅色球桿調整握點，讓桿頭對準虛擬白球。紅桿是擺位參考，系統只追蹤人體關節。
5. 低頭看假想球，自然握桿靜止約 1.2 秒。聽到提示音或看到「請上桿」後抬手超過腰部，接著快速向下揮過原本握桿的高度。無須在頂點停住，也不必刻意左右移手。
6. 擊球後畫面淡入第三人稱動畫，虛擬球員揮桿擊球後顯示球路、碼數與方向。動畫依左右打設定播放，並未錄製你的動作。約 6.3 秒後自動回到對位畫面。左上箭頭可隨時結束練習並關閉相機。
7. 有需要時可從瀏覽器加入主畫面。首次成功載入相機與模型後，支援快取的瀏覽器可離線再開。清除網站資料後須重新連網。

若無法鎖定，請改善照明並調整位置，確認頭到腳都在畫面內、手腕沒有被衣物遮住。右上音量鍵控制提示音與語音，播報取決於裝置的語音支援。

## 開發與驗收

使用 Node.js 22.12 以上及 npm。相機需要 localhost 或 HTTPS。

```sh
npm ci
npm run dev
```

結束開發伺服器後依序執行下列指令。瀏覽器測試會自行開啟正式版預覽，預設使用 /usr/bin/brave-browser。可設定 CHROME 指向其他 Chromium 執行檔。

```sh
npm test
npm run build
npm run test:browser
```

可使用 POSE_IMAGE 傳入 [MediaPipe 範例 pose.jpg](https://storage.googleapis.com/mediapipe-assets/pose.jpg) 的本機路徑，檢查雙手分開的真人姿態。使用 BASE 指向已部署的網址時，測試會略過替換模型輸出的本機重播。所有自動化檢查均不啟用實體鏡頭。

main 分支透過 [GitHub Actions](.github/workflows/deploy.yml) 測試、建置並部署至 /Golf_Stimulator/。模型與 WASM 由同站送出，詳見 [第三方授權](public/NOTICE.txt)。

## 規格導向開發

依序參考 [憲章](.specify/memory/constitution.md)、[規格](specs/001-airgolf/spec.md)、[研究](specs/001-airgolf/research.md)、[計畫](specs/001-airgolf/plan.md)、[資料模型](specs/001-airgolf/data-model.md)、[契約](specs/001-airgolf/contracts/practice.md)、[任務清單](specs/001-airgolf/tasks.md) 和 [真機驗收步驟](specs/001-airgolf/quickstart.md)。
