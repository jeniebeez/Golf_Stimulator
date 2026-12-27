# 資料模型

| 資料 | 欄位與生命週期 |
| --- | --- |
| Session | 球桿 driver / iron / pw、慣用側 right / left、音訊、相機或示範。本次使用有效。 |
| Frame | 單調毫秒、原始寬高、頭肩腕髖踝的正規化 x/y 與可見度。處理後捨棄。 |
| Address | 鎖定手腕中心、像素身高、每像素公尺數、上桿方向。重新對位清除。 |
| Samples | 最多 1.5 秒手腕中心軌跡，擊球或重設清除。 |
| Swing | 下桿速度 m/s、最低點偏移與髖偏移按身高正規化、慣用側。 |
| Shot | 球速 m/s、起飛角與方向角、依時間排列的三維點（公尺）、落地飛行碼數和方向。離開結果後清除。 |

狀態依序為 SETUP → READY → BACKSWING → IMPACT → FLIGHT → SETUP。對位失效或超時返回 SETUP。IMPACT 已鎖定本次結果，FLIGHT 完成前不得再次觸發。
