# 001 MVP 驗收紀錄

2026-12-28，台北時間。公開站 [AirGolf](https://jeniebeez.github.io/Golf_Stimulator/) 已通過線上瀏覽器檢查。受測程式部署於 [e50fd4f](https://github.com/jeniebeez/Golf_Stimulator/actions/runs/52137644910)。

## 執行與結果

| 條件 | 觀察結果 | 證據邊界 |
| --- | --- | --- |
| npm test | 10 項通過。左右打、跨幀觸發、遮擋、誤觸、逾時、慢速歸位、髖部基準及球路 | 合成關鍵點與純函式 |
| npm run build | TypeScript 與 Vite 正式版建置成功。GitHub Actions 完成安裝、測試、建置及部署 | 主分支的 GitHub Pages 子路徑 |
| SC01 | 2012 MacBook Air，Brave 無頭模式 CPU 推論，虛擬攝影機約 8 FPS，人物照片串流取樣約 5 FPS | 此環境低於 24 FPS，未代表手機。數字是介面秒級讀值，非持續效能基準 |
| SC02 | 本機以測試替身送出骨架資料，兩桿都能自動鎖定、進入飛行和重置。另用真實 MediaPipe 辨識雙手分開，顯示併攏提示 | 尚無真機 10 桿與 10 次非揮桿誤觸率 |
| SC03 | 七號鐵桿固定其他輸入為零，腕速 3、6.3、8 m/s 分別得到 33、113、156 碼。線上 Driver 示範三段為 45、140、188 碼 | 可重播的模擬結果，無真人力道校正 |
| SC04 | 判定當下先啟動預建 Web Audio 擊球聲，再計算球路 | 未量到外部聲畫延遲。語音依瀏覽器、音量及合成語音可用性而定 |
| SC05 | 首頁、三段免相機示範、自動重置、相機拒絕後重試、影像比例、裝置釋放、manifest、Service Worker 控制與離線再開模型通過。測試期間未觀察到網頁發出非 GET 請求 | 瀏覽器寬高 1280×800、320×640、375×667、390×844。未進行手機安裝實測 |

## 重播

測試可參考 [README](../../README.md)。可選的 [MediaPipe 人物測試圖](https://storage.googleapis.com/mediapipe-assets/pose.jpg) 由測試機本機讀取為虛擬攝影機畫面，未放進產品。線上測試不替換模型。全程使用測試輸入，不錄製使用者。

```sh
npm ci
npm test
npm run build
npm run test:browser
POSE_IMAGE=/tmp/airgolf-pose.jpg npm run test:browser
BASE=https://jeniebeez.github.io/Golf_Stimulator/ POSE_IMAGE=/tmp/airgolf-pose.jpg npm run test:browser
```

## 真機記錄表

按 [quickstart.md](quickstart.md) 驗證。每種裝置、左右打各自記錄。未實測欄位保留空白。

| 機型 / 系統 / 瀏覽器 | 慣用側 | 30 秒 FPS | 觸發 / 10 | 誤觸 / 10 | 輕揮 / 全揮碼數 | 音效差 ms | 安裝及重開 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| iOS Safari |  |  |  |  |  |  |  |
| Android Chrome |  |  |  |  |  |  |  |

## 2026-12-28 側身揮桿回歸

FR09–11 取代首次驗收的正面站姿假設。舊偵測器無法通過 5 個新增案例。修正後 16 項核心測試通過，包括左右打、單腕垂直上桿、遠側關節隱藏、頂點停留、手腕暫時離開、慢速放下與只有水平移動不計分。

本機正式版通過 320×640、375×667、390×844 的直式取景位置與尺寸檢查。實際模型以靜態人物照片測試，檢查取景滿版、旋轉 90 度、權限恢復與離線重開。另以合成骨架在旋轉後的影像上重播連續兩桿，每桿於高位停留並遮住手腕 650 ms，兩次均自動進入擊球及重置。合成資料只驗證狀態與介面，真實側身揮桿、不同前鏡頭方向與距離可讀性仍需實機確認。

補查 [9eaf92f](https://github.com/jeniebeez/Golf_Stimulator/actions/runs/52144325159) 的部署成功。本機與遠端 main、公開首頁的建置檔名相符。線上測試紀錄包含三段示範、權限重試、相片辨識、直式預覽、旋轉、離線重開與無上傳檢查，皆通過。使用者另回報實際揮桿可觸發擊球並顯示球路。尚無 SC01–04 的量化測試資料。
