# 技術選擇與限制

- [MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web) 使用 Lite 單人 VIDEO 模式。將執行檔、WASM 和模型由同站提供，避免外站存取攝影機內容。先試 GPU，失敗改 CPU。對每個新影格最多推論一次，飛行期間停算。實際幀率取決於裝置。
- 以原始像素計算距離避免直式比例誤差。正面視角無法可靠量出桿頭速度及桿面，速度增益和方向係數為模擬參數。純函式分離判定及球路，供合成測試重播。
- 採 MVP §3 允許的 Canvas 透視投影繪製三維軌跡。背景只在尺寸變化時重畫，動畫疊加軌跡，避免相機推論競爭 GPU。
- 確認安全或啟動示範的手勢啟用 Web Audio。預建短促撞擊聲，speechSynthesis 降級為畫面。鏡頭使用 HTTPS 或 localhost。
- [Vite 部署](https://vite.dev/guide/static-deploy.html#github-pages) 以 /Golf_Stimulator/ 為建置基底，GitHub Actions 上傳 dist。PWA 快取應用與推論資源，不快取影像。

## 核心審查後的校正假設

FR05 的高速反向穿越暫訂水平速度至少 1 m/s，避免慢速歸位得分。FR07 的髖偏移以 READY 時髖相對腳中心的初值扣除固定站姿差。此為待實測參數。以慢速穿越及固定偏站重播檢查。

## 瀏覽器驗收回饋

軟體 WebGL 在無頭瀏覽器中嚴重阻塞主執行緒，出現 1 FPS 和結束練習逾時。偵測不到硬體加速或僅有軟體渲染時改用 CPU。開始取樣時略過模型載入和首幀預熱。降低 CPU 影像拷貝成本的優先做法是調整理想相機解析度，保留直式比例。

## 目標線實測回饋

依 12 月 28 日手機與本機回報，雙肩與雙腕同時可見、水平往返及單幀重設假設不適用。球朝鏡頭的深度運動無法由畫面左右軸代替。改用相對預備手高與短時間垂直速度，不要求固定橫移。對攝影機回傳的橫向寬幅先裁邊，不盲目旋轉原本直立的人像。若像素確實側倒，使用者可校正方向。
