import re
import json

text = """
駐車場 ちゅうしゃじょう parking lot 横断 おうだん crossing
駐車 ちゅうしゃ parking 横断歩道 おうだんほどう pedestrian crossing
無休 むきゅう open every day 横 よこ side, width
無料 むりょう free of charge 押す おす to push
満車 まんしゃ full (parking lot) 押し入れ おしいれ closet
満員 まんいん full occupancy 押しボタン式 おしボタンしき push-button type
不満 ふまん dissatisfaction 入学式 にゅうがくしき entrance ceremony
方向 ほうこう direction 信号 しんごう traffic signal
向かう むかう to head toward 送信 そうしん transmission, sending
禁止 きんし prohibition 信じる しんじる to believe
関心 かんしん interest, concern 自信 じしん confidence
関する かんする to relate to 信号機 しんごうき traffic light
関係 かんけい relationship, connection 確認 かくにん confirmation
係 かかり person in charge 確かめる たしかめる to confirm
無断 むだん without permission 確かに たしかに certainly
断水 だんすい water outage 認識 にんしき recognition
断る ことわる to refuse 認める みとめる to acknowledge
飛行場 ひこうじょう airport
飛ぶ とぶ to fly
非常口 ひじょうぐち emergency exit 線 せん line
非常階段 ひじょうかいだん emergency staircase ○○線 ○○せん ○○ line
非常に ひじょうに extremely 各駅 かくえき every station
非常時 ひじょうじ emergency situation 方面 ほうめん direction, area
日常 にちじょう everyday life 画面 がめん screen
正常 せいじょう normal condition 普通 ふつう ordinary; local train
一階 いっかい first floor 各駅停車 かくえきていしゃ local train
階段 かいだん stairs 各国 かっこく each country
階 かい floor, story 各自 かくじ each person
箱 はこ box 次回 じかい next time
ゴミ箱 ごみばこ trash can 次男 じなん second son
危険 きけん danger 快速 かいそく rapid train
危ない あぶない dangerous 高速道路 こうそくどうろ expressway
危険物 きけんぶつ hazardous material 速度 そくど speed
捨てる すてる to throw away 速い はやい fast
過去 かこ past
通過 つうか passing through
地下鉄 ちかてつ subway
鉄 てつ iron
指定席 していせき reserved seat 停車 ていしゃ stop (vehicle)
指定 してい designation バス停 バスてい bus stop
指 ゆび finger 整理 せいり arrangement, organization
定休日 ていきゅうび regular holiday 整理券 せいりけん numbered ticket
安定 あんてい stability 馬券 ばけん horse-racing ticket
席 せき seat 乗車券 じょうしゃけん train/bus ticket
出席 しゅっせき attendance 現金 げんきん cash
欠席 けっせき absence 現れる あらわれる to appear
自由席 じゆうせき non-reserved seat 表現 ひょうげん expression
自由 じゆう freedom 両親 りょうしん parents
番号 ばんごう number 一両 いちりょう one train car
～番 ～ばん number ~ 取り替える とりかえる to replace
○番線 ○ばんせん platform number ○ 交換 こうかん exchange
窓口 まどぐち ticket window, service counter 両替 りょうがえ money exchange
窓 まど window 優先席 ゆうせんせき priority seat
両側 りょうがわ both sides 優しい やさしい kind, gentle
右側 みぎがわ right side 女優 じょゆう actress
路線 ろせん route, railway line 座席 ざせき seat
道路 どうろ road 正座 せいざ sitting formally on the floor
降車口 こうしゃぐち passenger exit
以降 いこう after, since
降りる おりる to get off
降る ふる to fall (rain, snow)
未来 みらい future 準備 じゅんび preparation
未定 みてい undecided 備える そなえる to prepare; to equip
週末 しゅうまつ weekend 営業 えいぎょう business; operation
年末 ねんまつ year-end 開閉 かいへい opening and closing
月末 げつまつ end of the month 閉まる しまる to close (intransitive)
若い わかい young 閉める しめる to close (transitive)
若者 わかもの young person 案内 あんない guidance; information
今晩 こんばん tonight 案 あん plan; proposal; idea
毎晩 まいばん every night 以内 いない within
島 しま island 国内 こくない domestic; within the country
血 ち blood 内側 うちがわ inside
献血 けんけつ blood donation 予定 よてい schedule; plan
灰皿 はいざら ashtray 予習 よしゅう preparation; pre-study
助ける たすける to help 予約 よやく reservation
助手 じょしゅ assistant 約～ やく～ approximately
禁煙 きんえん no smoking 観光 かんこう sightseeing
煙 けむり smoke 観客 かんきゃく spectator; audience
本当 ほんとう truth; real 動物園 どうぶつえん zoo
当たる あたる to hit; to be correct 空港 くうこう airport
当〇〇 とう〇〇 this; current 港 みなと port; harbor
当たり前 あたりまえ natural; obvious ○○港 ○○こう port
全部 ぜんぶ all; whole 遊園地 ゆうえんち amusement park
全席 ぜんせき all seats 遊ぶ あそぶ to play
安全 あんぜん safety 美術館 びじゅつかん art museum
客 きゃく customer; guest 美しい うつくしい beautiful
様子 ようす appearance; condition 美人 びじん beautiful woman
○○様 ○○さま honorific title 美術 びじゅつ fine arts
お客様 おきゃくさま customer 技術 ぎじゅつ technology; technique
理解 りかい understanding 手術 しゅじゅつ surgery; operation
解説 かいせつ explanation 神社 じんじゃ Shinto shrine
解答 かいとう answer 神様 かみさま god
分解 ぶんかい disassembly; analysis 神経質 しんけいしつ nervous; sensitive
協力 きょうりょく cooperation ○○寺 ○○じ temple
願う ねがう to wish; to request お寺 おてら temple
市役所 しやくしょ city hall 受信 じゅしん receive (signal)
役員 やくいん officer; executive 受ける うける to receive
役に立つ やくにたつ to be useful 受験 じゅけん taking an exam
郵便 ゆうびん mail 付ける つける to attach; to put on
郵便局 ゆうびんきょく post office 受付 うけつけ reception desk
薬局 やっきょく pharmacy 片付ける かたづける to tidy up
交番 こうばん police box 付く つく to stick to
交換 こうかん exchange 科学 かがく science
交通 こうつう traffic; transportation 内科 ないか internal medicine
差 さ difference 外科 げか surgery department
差し出す さしだす to hand in; submit 教科書 きょうかしょ textbook
差出人 さしだしにん sender 耳鼻科 じびか ENT department
交差点 こうさてん intersection 鼻 はな nose
～点 ～てん point; score 婦人 ふじん woman; lady
点数 てんすう score; marks 主婦 しゅふ housewife
歩道橋 ほどうきょう pedestrian bridge 産婦人科 さんふじんか obstetrics and gynecology
橋 はし bridge 形式 けいしき form; type
公園 こうえん park 整形外科 せいけいげか orthopedics
図形 ずけい figure; diagram
人形 にんぎょう doll
形 かたち shape; form
骨折 こっせつ bone fracture
骨 ほね bone
右折 うせつ right turn
左折 させつ left turn
折る おる to break; to fold
折れる おれる to break (intransitive)
折り紙 おりがみ origami
困る こまる to be in trouble 黄色 きいろ yellow
消防 しょうぼう fire fighting 黄色い きいろい yellow (adj.)
消す けす to extinguish; erase 絵画 かいが painting
消える きえる to go out; disappear 絵 え picture
消しゴム けしゴム eraser 絵本 えほん picture book
予防 よぼう prevention ～組 ～くみ group; class
防ぐ ふせぐ to prevent 組む くむ to form; team up
救急車 きゅうきゅうしゃ ambulance 番組 ばんぐみ TV program
救う すくう to save 組み立てる くみたてる to assemble
警官 けいかん police officer 約束 やくそく promise; appointment
警察 けいさつ police ～束 ～そく bundle; bunch
警察署 けいさつしょ police station 花束 はなたば bouquet
事故 じこ accident 授業 じゅぎょう class; lesson
故障 こしょう breakdown; failure 教授 きょうじゅ professor
故○○ こ○○ the late ~ 渡る わたる to cross
伝言 でんごん message 渡す わたす to hand over
伝える つたえる to convey; communicate 昔 むかし old times; long ago
お手伝い おてつだい help
必要 ひつよう necessary 費用 ひよう expense; cost
要る いる to need 旅費 りょひ travel expenses
重要 じゅうよう important 消費者 しょうひしゃ consumer
冷房 れいぼう air conditioning 会費 かいひ membership fee
冷たい つめたい cold 期限 きげん deadline; time limit
冷やす ひやす to cool 長期 ちょうき long term
冷える ひえる to become cold 短期 たんき short term
冷める さめる to cool down 定期券 ていきけん commuter pass
冷ます さます to cool something 期限 きげん time limit
冷蔵庫 れいぞうこ refrigerator 限る かぎる to limit
冷凍庫 れいとうこ freezer 限度 げんど limit
凍る こおる to freeze 限定 げんてい limited
金庫 きんこ safe ○○製 ○○せい made in ~
車庫 しゃこ garage 製品 せいひん product
召し上がる めしあがる to eat/drink (honorific) 製造 せいぞう manufacturing
保存する ほぞんする to preserve; store 造る つくる to make; produce
ご存じです ごぞんじです know (honorific) 賞 しょう prize; award
存じません ぞんじません do not know (humble) 賞金 しょうきん prize money
必死（な） ひっし desperate 賞味期限 しょうみきげん best-before date
必ず かならず certainly; without fail 賞品 しょうひん prize
方法 ほうほう method
文法 ぶんぽう grammar
温度 おんど temperature
温かい あたたかい warm
気温 きおん air temperature
常温 じょうおん room temperature
販売 はんばい sale 材料 ざいりょう ingredients; materials
自動販売機 じどうはんばいき vending machine 教材 きょうざい teaching material
飛行機 ひこうき airplane 卵 たまご egg
機械 きかい machine 卵焼き たまごやき Japanese omelet
機会 きかい opportunity 牛乳 ぎゅうにゅう milk
増加 ぞうか increase 粉 こな flour; powder
増える ふえる to increase 小麦粉 こむぎこ wheat flour
増やす ふやす to increase; add 袋 ふくろ bag
減少 げんしょう decrease ごみ袋 ごみぶくろ garbage bag
～らす ～らす reduce 紙袋 かみぶくろ paper bag
減る へる to decrease 手袋 てぶくろ gloves
減らす へらす to decrease; reduce 足袋 たび traditional Japanese socks
量 りょう quantity 混雑 こんざつ congestion; crowding
数量 すうりょう amount; quantity 混ぜる まぜる to mix
増量 ぞうりょう increased quantity 焼く やく to bake; grill
減量 げんりょう weight reduction 焼ける やける to be baked; burn
氷 こおり ice 表 ひょう table; chart
返事 へんじ reply 発表 はっぴょう announcement
返す かえす to return 表面 ひょうめん surface
返却 へんきゃく return (of an item) 代表 だいひょう representative
湯 ゆ hot water 表す あらわす to express
お湯 おゆ hot water 裏 うら reverse side; back
裏返す うらがえす to turn over
留学 りゅうがく study abroad 接続 せつぞく connection
保留 ほりゅう pending; suspension 面接 めんせつ interview
留守番 るすばん staying at home 続く つづく to continue
書留 かきとめ registered mail 続ける つづける to continue
守備 しゅび defense 表示 ひょうじ display; indication
守る まもる to protect 示す しめす to show
濃い こい strong; concentrated 指示 しじ instruction; direction
薄い うすい thin; weak; light 戻る もどる to return
部分 ぶぶん part 戻す もどす to return; put back
部長 ぶちょう department manager 完了 かんりょう completion
学部 がくぶ faculty 完全（な） かんぜん perfect; complete
部屋 へや room 了解 りょうかい understanding; agreement
数字 すうじ numeral 終了 しゅうりょう end; completion
数 かず number 登録 とうろく registration
数学 すうがく mathematics 登る のぼる to climb
数える かぞえる to count 登山 とざん mountain climbing
件名 けんめい subject (email) 記録 きろく record
用件 ようけん business; matter 録音 ろくおん sound recording
事件 じけん incident 録画 ろくが video recording
再入国 さいにゅうこく re-entry
再生 さいせい playback; regeneration
再ダイヤル さいダイヤル redial
再来週 さらいしゅう the week after next
教育 きょういく education 砂糖 さとう sugar
育てる そだてる to raise; bring up 砂 すな sand
育つ そだつ to grow 食塩 しょくえん table salt
種類 しゅるい kind; type 塩 しお salt
種 たね seed しょう油 しょうゆ soy sauce
書類 しょるい documents 灯油 とうゆ kerosene
分類 ぶんるい classification 石油 せきゆ petroleum; oil
人類 じんるい humankind 油 あぶら oil
教師 きょうし teacher 緑茶 りょくちゃ green tea
医師 いし doctor 緑（色） みどり（いろ） green
看護師 かんごし nurse 紅茶 こうちゃ black tea
夫妻 ふさい husband and wife 口紅 くちべに lipstick
妻 つま wife ～冊 ～さつ counter for books
馬 うま horse 冊数 さっすう number of copies
乗馬 じょうば horse riding ～個 ～こ counter for general
石けん せっけん soap 個人 こじん individual
石 いし stone 個数 こすう number of items
石油 せきゆ petroleum; oil 団体 だんたい group; organization
～枚 ～まい counter for flat
枚数 まいすう number of sheets
広告 こうこく advertisement 米国 べいこく United States of America
便利（な） べんり convenient 米 こめ rice
利用 りよう use; utilization 高級 こうきゅう high class; luxury
割る わる to divide; break 上級 じょうきゅう advanced level
割れる われる to crack; break 中級 ちゅうきゅう intermediate level
割合 わりあい ratio; percentage 残業 ざんぎょう overtime work
割引 わりびき discount 残る のこる to remain
～倍 ～ばい times; multiplier 残り のこり remainder
倍 ばい double; multiple 残す のこす to leave behind
値段 ねだん price 大型 おおがた large-sized
値上げ ねあげ price increase 新型 しんがた new model
値下げ ねさげ price reduction 小型 こがた small-sized
商品 しょうひん goods; merchandise 消費税 しょうひぜい consumption tax
商店 しょうてん shop; store 税金 ぜいきん tax
支店 してん branch office 込む こむ to be crowded
支社 ししゃ branch company 振り込む ふりこむ to transfer money
本店 ほんてん main branch 税込 ぜいこみ tax included
本社 ほんしゃ head office 価格 かかく price
払う はらう to pay 定価 ていか fixed price
支払い しはらい payment 合格 ごうかく pass an exam
格安 かくやす bargain price
申し込む もうしこむ to apply 届ける とどける to deliver
申告 しんこく declaration 届く とどく to arrive (mail)
申込書 もうしこみしょ application form 自宅 じたく one's home
申請 しんせい application 宅配 たくはい home delivery
申す もうす to say (humble) お宅 おたく your home
申し上げる もうしあげる to say (very humble) 配達 はいたつ delivery
記入 きにゅう entry; filling in 配送料 はいそうりょう shipping fee
日記 にっき diary 配る くばる to distribute
記号 きごう symbol 希望 きぼう hope; wish
記事 きじ article 失望 しつぼう disappointment
例 れい example 望む のぞむ to desire; hope for
例えば たとえば for example 入荷 にゅうか arrival of goods
年齢 ねんれい age 出荷 しゅっか shipment
高齢 こうれい old age 荷物 にもつ baggage; package
～歳 ～さい years old 手荷物 てにもつ hand luggage
二十歳 はたち twenty years old 交換 こうかん exchange
性別 せいべつ gender 乗り換え のりかえ transfer (trains)
性格 せいかく personality 代引き だいびき cash on delivery
女性 じょせい woman 金額 きんがく amount of money
男性 だんせい man 半額 はんがく half price
連休 れんきゅう consecutive holidays
連れていく つれていく to take someone
連れて来る つれてくる to bring someone
連絡 れんらく contact
不在 ふざい absence 細い ほそい thin; narrow
現在 げんざい present time 細かい こまかい detailed; fine
取る とる to take 戸 と door
受け取る うけとる to receive 戸だな とだな cupboard
受取人 うけとりにん recipient 雨戸 あまど sliding storm door
預金 よきん deposit; savings びわ湖 びわこ Lake Biwa
預ける あずける to entrust; deposit 湖 みずうみ lake
衣類 いるい clothing 風船 ふうせん balloon
衣服 いふく clothes 船 ふね boat; ship
参加 さんか participation 船長 せんちょう captain
参る まいる to go; come (humble) 船便 ふなびん surface mail
参考書 さんこうしょ reference book 角度 かくど angle
上達 じょうたつ improvement; progress 四角い しかくい square
友達 ともだち friend 三角形 さんかくけい triangle
速達 そくたつ express delivery 角 かど corner
通勤 つうきん commuting to work 夫妻 ふさい husband and wife
勤める つとめる to work for; be employed 夫婦 ふうふ married couple
携帯 けいたい mobile phone 夫 おっと husband
時間帯 じかんたい time slot 苦労 くろう hardship
帯 おび belt; sash 苦い にがい bitter
苦しい くるしい painful; difficult
苦手（な） にがて weak at; not good at
お礼 おれい thanks; gratitude 調子 ちょうし condition; state
伺う うかがう to visit; ask (humble) 調べる しらべる to investigate
遅刻 ちこく tardiness 強調 きょうちょう emphasis
遅い おそい slow; late 調査 ちょうさ investigation; survey
遅れる おくれる to be late 移動 いどう movement; transfer
失礼（な） しつれい rude; impolite 移る うつる to move; shift
失敗 しっぱい failure; mistake 移す うつす to move; transfer
失礼する しつれいする excuse oneself 困難（な） こんなん difficulty
汗 あせ sweat 難しい むずかしい difficult
汗をかく あせをかく to sweat 難問 なんもん difficult problem
残念（な） ざんねん regrettable; disappointing 簡単（な） かんたん easy; simple
記念 きねん commemoration 単語 たんご vocabulary
涙 なみだ tears 単位 たんい unit; credit
涙を流す なみだをながす to shed tears 感じる かんじる to feel
笑う わらう to laugh 感動 かんどう deep emotion
笑顔 えがお smiling face 感想 かんそう impression; thoughts
笑い わらい laughter 予想 よそう expectation; prediction
練習 れんしゅう practice 昨日 きのう yesterday
最近 さいきん recently 昨夜 さくや last night
最初 さいしょ beginning; first 昨年 さくねん last year
最後 さいご end; last ○○君 ○○くん suffix for boys/young men
最も もっとも most 君 きみ you
適当（な） てきとう suitable; appropriate 結構（な） けっこう splendid; fine
快適（な） かいてき comfortable 結局 けっきょく after all
選挙 せんきょ election 結ぶ むすぶ to tie; connect
選ぶ えらぶ to choose 結婚 けっこん marriage
選手 せんしゅ athlete; player 婚約 こんやく engagement
違う ちがう to differ 新婚旅行 しんこんりょこう honeymoon
間違い まちがい mistake 祝日 しゅくじつ holiday
間違う まちがう to make a mistake 祝う いわう to celebrate
間違える まちがえる to mistake お祝い おいわい celebration; congratulations
直線 ちょくせん straight line 曲 きょく musical piece
直接 ちょくせつ directly 曲がる まがる to bend; turn
直る なおる to be repaired 曲げる まげる to bend
直す なおす to repair 奥さん おくさん someone else's wife
復習 ふくしゅう review 奥 おく inner part; back
回復 かいふく recovery 寝る ねる to sleep
往復 おうふく round trip 昼寝 ひるね nap
辞書 じしょ dictionary 寝坊 ねぼう oversleeping
辞める やめる to quit
宿題 しゅくだい homework
宿 やど inn; lodging
下宿 げしゅく boarding house
頭痛 ずつう headache 身長 しんちょう height
腹痛 ふくつう stomachache 身分 みぶん social status
痛い いたい painful 独身 どくしん single; unmarried
熱 ねつ fever; heat 日本酒 にほんしゅ sake
熱い あつい hot お酒 おさけ alcohol
熱心（な） ねっしん enthusiastic 刺身 さしみ sashimi
虫 むし insect 料理酒 りょうりしゅ cooking sake
歯科 しか dentistry 酒屋 さかや liquor store
歯医者 はいしゃ dentist 呼吸 こきゅう breathing
歯 は tooth 吸う すう to inhale; smoke
虫歯 むしば cavity 食欲 しょくよく appetite
政治 せいじ politics 欲しい ほしい want
治る なおる to recover; be cured 意欲 いよく motivation
治療 ちりょう medical treatment 睡眠 すいみん sleep
治す なおす to cure 眠い ねむい sleepy
汚い きたない dirty 眠る ねむる to sleep
汚れる よごれる to become dirty 疲れる つかれる to get tired
並ぶ ならぶ to line up 息 いき breath
歯並び はならび arrangement of teeth 息子 むすこ son
並べる ならべる to arrange 息切れ いきぎれ shortness of breath
他の ほかの other 呼ぶ よぶ to call
その他 そのほか besides; others
厚い あつい thick 予報 よほう forecast
泣く なく to cry 報告 ほうこく report
鳴く なく to chirp; croak; bark 晴れる はれる to be sunny
最初 はじめ beginning 晴れ はれ fine weather
初級 しょきゅう beginner level 雲 くも cloud
初めて はじめて for the first time 吹く ふく to blow (wind)
宿泊 しゅくはく lodging 暖房 だんぼう heater; heating
泊まる とまる to stay overnight 暖かい あたたかい warm
泊める とめる to accommodate 雪 ゆき snow
紅葉 こうよう autumn leaves 地震 じしん earthquake
葉 は leaf 震度 しんど seismic intensity
言葉 ことば word; language 電波 でんぱ radio/electromagnetic wave
波 なみ wave
津波 つなみ tsunami
要求 ようきゅう demand; request 地球 ちきゅう the Earth
求人 きゅうじん help wanted; job opening 野球 やきゅう baseball
請求書 せいきゅうしょ bill; invoice 電球 でんきゅう light bulb
求める もとめる to request; demand 決して けっして by no means
募集 ぼしゅう recruitment 決める きめる to decide
職場 しょくば workplace 決定 けってい decision
職業 しょくぎょう occupation 決まる きまる to be decided
転職 てんしょく changing jobs 優勝 ゆうしょう championship; victory
職員 しょくいん employee; staff 勝つ かつ to win
美容院 びよういん beauty salon 決勝 けっしょう final match
内容 ないよう contents 1対2 いったいに score of 1 to 2
技術 ぎじゅつ technology; technique 反対 はんたい opposition
技術者 ぎじゅつしゃ technician 流れる ながれる to flow
一般 いっぱん general 流す ながす to let flow
一般に いっぱんに generally 勝負 しょうぶ match; contest
事務 じむ office work 負ける まける to lose
公務員 こうむいん civil servant 投手 とうしゅ pitcher
事務所 じむしょ office 投げる なげる to throw
税務署 ぜいむしょ tax office 結果 けっか result
第1課 だいいっか Lesson 1 果物 くだもの fruit
課長 かちょう section chief
戦後 せんご postwar 文化 ぶんか culture
戦争 せんそう war 化学 かがく chemistry
戦う たたかう to fight ○○化 ○○か -ization; change into
経験 けいけん experience 化粧 けしょう makeup
経営 けいえい management 比べる くらべる to compare
経済 けいざい economy 原料 げんりょう raw material
済む すむ to be finished 原因 げんいん cause
成長 せいちょう growth 国際（の） こくさい international
完成 かんせい completion 交際 こうさい association; dealings
貿易 ぼうえき trade 会議 かいぎ meeting
易しい やさしい easy; simple 議員 ぎいん assembly member
輸出 ゆしゅつ export 生活 せいかつ life; livelihood
輸入 ゆにゅう import 活動 かつどう activity
輸送 ゆそう transportation 大変（な） たいへん serious; difficult
相談 そうだん consultation 変化 へんか change
首相 しゅしょう prime minister 変わる かわる to change
相手 あいて opponent; partner 変える かえる to change something
政治 せいじ politics 死亡 しぼう death
政治家 せいじか politician 亡くなる なくなる to die
政府 せいふ government 多忙（な） たぼう very busy
都道府県 とどうふけん prefecture 忙しい いそがしい busy
改正 かいせい amendment; revision 忘年会 ぼうねんかい year-end party
改める あらためる to revise; reform 忘れる わすれる to forget
改札 かいさつ ticket gate 忘れ物 わすれもの lost item; forgotten thing
否定 ひてい negation; denial 文化祭 ぶんかさい school festival
否定的（な） ひていてき negative お祭り おまつり festival
目的 もくてき purpose 苦労 くろう hardship
国際的（な） こくさいてき international 労働者 ろうどうしゃ laborer
個人的（な） こじんてき personal 参加 さんか participation
実際に じっさいに actually; in practice 増加 ぞうか increase
実験 じっけん experiment 加える くわえる to add
実は じつは actually; to tell the truth 情報 じょうほう information
欠点 けってん weakness; shortcoming 表情 ひょうじょう facial expression
欠ける かける to be lacking 事情 じじょう circumstances
欠席 けっせき absence 感情 かんじょう emotion
専門 せんもん specialty 反対 はんたい opposition
専門家 せんもんか expert
"""

kanji_map = {}
kanji_order = []

lines = text.strip().split("\n")
for line in lines:
    line = line.strip()
    if not line:
        continue
    
    import re
    def is_mostly_japanese(s):
        return any(bool(re.search(r'[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff66-\uff9f]', c)) for c in s)
    
    tokens = line.split(" ")
    items = []
    
    current_item = []
    for i, t in enumerate(tokens):
        if i > 0 and is_mostly_japanese(t) and not is_mostly_japanese(tokens[i-1]):
            # Sometimes things like "week" might have japanese but mostly it catches borders properly
            if "(" in t and ")" not in t:
                pass # skip
            else:
                items.append(current_item)
                current_item = []
        current_item.append(t)
    if current_item:
        items.append(current_item)
        
    for item in items:
        if len(item) < 3:
            continue
            
        word = item[0]
        # if item[1] is also english text skip it? No, item[1] must be furigana.
        if not is_mostly_japanese(item[1]):
            continue
        furigana = item[1]
        meaning = " ".join(item[2:])
        
        # Determine the root kanji (which character)
        root = ""
        for c in word:
            if re.match(r'[\u4e00-\u9fff]', c):
                root = c
                break
        if not root and '〇' in word:
            root = '〇'
            
        if root:
            if root not in kanji_order:
                kanji_order.append(root)
                kanji_map[root] = []
            kanji_map[root].append({
                "kanji": word,
                "furigana": furigana,
                "meaning": meaning
            })

dataset = []
week = 1
id_counter = 1

for idx, k in enumerate(kanji_order):
    if idx > 0 and idx % 56 == 0 and week < 6:
        week += 1
        id_counter = 1
        
    dataset.append({
        "id": f"w{week}-{id_counter}",
        "kanji": k,
        "week": week,
        "words": kanji_map[k]
    })
    id_counter += 1

out = "import { KanjiCard } from './types';\n\nexport const KANJI_DATASET: KanjiCard[] = " + json.dumps(dataset, ensure_ascii=False, indent=2) + ";\n"
with open("src/data.ts", "w", encoding="utf-8") as f:
    f.write(out)

print("Created dataset with " + str(len(kanji_order)) + " kanji")
