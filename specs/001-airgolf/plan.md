# 001 實作計畫

依據 [規格](spec.md) 與 [憲章](../../.specify/memory/constitution.md)。先完成可重播核心，再串接手機互動與公開部署。開發機 4 GB RAM，檢查依序執行。

1. 建立 Vite、React、TypeScript、Tailwind CSS 專案與測試。固定 npm 鎖檔。把原本的部署草稿移至 .github/workflows，建置和測試成功才能發布。
2. 依 [契約](contracts/practice.md) 先寫核心失敗測試，再實作 src/swing.ts、src/physics.ts。追蹤左右手、失去關鍵點、逾時、誤觸、速度與可重現性。
3. src/camera.ts 載入鏡頭和模型，src/App.tsx 保管階段、鏡頭生命週期、提示、錯誤復原及靜音。不要把每幀資料存進 React 狀態。src/audio.ts 管理短音與語音。
4. src/Range.tsx 使用相同資料投影練習場與球路。示範直接提供模擬輸入，其餘播放流程相同。加入安裝圖示、manifest 與快取。
5. 以單一瀏覽器依序驗收直橫畫面、權限、合成訊號、示範、重置及 PWA。推送 main 後查詢 Actions 與線上資源，記錄實測邊界。

## 憲章核對

FR01–03 覆蓋安全與隱私，FR04–07 覆蓋連續練習與可重播性，FR08 與主流程區隔。真機結果未取得前不宣稱 SC01–04 已通過。無後端、無遙測、無額外運動硬體依賴。
