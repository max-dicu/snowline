'use strict';
// SNOWLINE: Sprachen + Sprachwahl im Startlicht-Look (Ampel zählt runter, Sprachen als Startplätze)
(function () {
  if (!window.LangKit) return;
  const data = `EXTREME WINTER RACING|EXTREME WINTER RACING|CURSE EXTREME DE IARNĂ|ЕКСТРЕМНИ ЗИМНИ СЪСТЕЗАНИЯ|EKSTREM KIŞ YARIŞI|ЭКСТРЕМАЛЬНЫЕ ЗИМНИЕ ГОНКИ
Freie Fahrt|Free Roam|Condus liber|Свободно каране|Serbest Sürüş|Свободная езда
Erkunde die Winterwelt – Rennen starten an den Fahnen|Explore the winter world – races start at the flags|Explorează lumea de iarnă – cursele încep la steaguri|Разгледай зимния свят – състезанията започват при флаговете|Kış dünyasını keşfet – yarışlar bayraklarda başlar|Исследуй зимний мир – гонки начинаются у флагов
Rennen|Races|Curse|Състезания|Yarışlar|Гонки
RENNEN|RACES|CURSE|СЪСТЕЗАНИЯ|YARIŞLAR|ГОНКИ
Rundkurs, Bergrennen, Drift …|Circuit, hill climb, drift …|Circuit, cursă de munte, drift …|Писта, планинско, дрифт …|Pist, tırmanış, drift …|Кольцо, горная гонка, дрифт …
Garage|Garage|Garaj|Гараж|Garaj|Гараж
GARAGE|GARAGE|GARAJ|ГАРАЖ|GARAJ|ГАРАЖ
Autos, Lack, Tuning|Cars, paint, tuning|Mașini, vopsea, tuning|Коли, боя, тунинг|Arabalar, boya, tuning|Машины, краска, тюнинг
Einstellungen|Settings|Setări|Настройки|Ayarlar|Настройки
EINSTELLUNGEN|SETTINGS|SETĂRI|НАСТРОЙКИ|AYARLAR|НАСТРОЙКИ
Grafik, Ton, Steuerung|Graphics, sound, controls|Grafică, sunet, control|Графика, звук, управление|Grafik, ses, kontroller|Графика, звук, управление
Eiskristalle|Ice crystals|Cristale de gheață|Ледени кристали|Buz kristalleri|Ледяные кристаллы
Zurück|Back|Înapoi|Назад|Geri|Назад
Fertig|Done|Gata|Готово|Tamam|Готово
PAUSE|PAUSE|PAUZĂ|ПАУЗА|DURAKLAT|ПАУЗА
Weiter|Continue|Continuă|Продължи|Devam|Продолжить
Neustart|Restart|Repornește|Рестарт|Yeniden başlat|Заново
Auf die Straße setzen (R)|Back on the road (R)|Înapoi pe drum (R)|Обратно на пътя (R)|Yola geri dön (R)|Вернуться на дорогу (R)
Hauptmenü|Main menu|Meniu principal|Главно меню|Ana menü|Главное меню
Nochmal|Again|Din nou|Отново|Tekrar|Ещё раз
Weiterfahren|Keep driving|Continuă să conduci|Продължи да караш|Sürmeye devam|Ехать дальше
Menü|Menu|Meniu|Меню|Menü|Меню
FREIE FAHRT|FREE ROAM|CONDUS LIBER|СВОБОДНО КАРАНЕ|SERBEST SÜRÜŞ|СВОБОДНАЯ ЕЗДА
Kaufen für|Buy for|Cumpără pentru|Купи за|Satın al:|Купить за
Auswählen|Select|Alege|Избери|Seç|Выбрать
gekauft|owned|cumpărat|купено|alındı|куплено
✔ ausgewählt|✔ selected|✔ ales|✔ избрано|✔ seçildi|✔ выбрано
🎨 Lack|🎨 Paint|🎨 Vopsea|🎨 Боя|🎨 Boya|🎨 Краска
⚙️ Felgen|⚙️ Rims|⚙️ Jante|⚙️ Джанти|⚙️ Jantlar|⚙️ Диски
🔧 Tuning|🔧 Tuning|🔧 Tuning|🔧 Тунинг|🔧 Tuning|🔧 Тюнинг
Karosserie|Body|Caroserie|Каросерия|Kaporta|Кузов
Akzente|Accents|Accente|Акценти|Detaylar|Акценты
Felgen-Stil|Rim style|Stil jante|Стил джанти|Jant stili|Стиль дисков
Felgen-Farbe|Rim colour|Culoare jante|Цвят джанти|Jant rengi|Цвет дисков
Spitze|Top speed|Viteză max.|Макс. скорост|Azami hız|Макс. скорость
Beschleunigung|Acceleration|Accelerație|Ускорение|Hızlanma|Разгон
Grip Straße|Road grip|Aderență drum|Сцепление път|Yol tutuşu|Сцепление (дорога)
Schnee|Snow|Zăpadă|Сняг|Kar|Снег
Eis|Ice|Gheață|Лед|Buz|Лёд
Grafik|Graphics|Grafică|Графика|Grafik|Графика
Schnell|Fast|Rapid|Бързо|Hızlı|Быстро
Schön|Pretty|Frumos|Красиво|Güzel|Красиво
Lautstärke|Volume|Volum|Сила на звука|Ses|Громкость
Musik|Music|Muzică|Музика|Müzik|Музыка
Kamera-Empfindlichkeit|Camera sensitivity|Sensibilitate cameră|Чувствителност на камерата|Kamera hassasiyeti|Чувствительность камеры
Steuerung|Controls|Control|Управление|Kontroller|Управление
Klar|Clear|Senin|Ясно|Açık|Ясно
Leichter Schneefall|Light snow|Ninsoare ușoară|Слаб снеговалеж|Hafif kar|Небольшой снег
Starker Schneefall|Heavy snow|Ninsoare puternică|Силен снеговалеж|Yoğun kar|Сильный снегопад
Schneesturm|Snowstorm|Viscol|Снежна буря|Kar fırtınası|Метель
Nebel|Fog|Ceață|Мъгла|Sis|Туман
Runde|Lap|Tur|Обиколка|Tur|Круг
Tor|Gate|Poartă|Порта|Kapı|Ворота
PLATZ|PLACE|LOC|МЯСТО|SIRA|МЕСТО
Zeit|Time|Timp|Време|Süre|Время
NEUE BESTZEIT|NEW BEST TIME|NOU RECORD|НОВО НАЙ-ДОБРО ВРЕМЕ|YENİ REKOR|НОВЫЙ РЕКОРД
Bestzeit|Best time|Cel mai bun timp|Най-добро време|En iyi süre|Лучшее время
Drift-Punkte|Drift points|Puncte drift|Дрифт точки|Drift puanı|Очки дрифта
Wetter:|Weather:|Vreme:|Време:|Hava:|Погода:
Zu wenig Münzen|Not enough coins|Prea puține monede|Твърде малко монети|Yetersiz altın|Мало монет
Zurück auf die Straße|Back on the road|Înapoi pe drum|Обратно на пътя|Yola geri|Обратно на дорогу
E: 🏁 Rennen starten –|E: 🏁 Start race –|E: 🏁 Începe cursa –|E: 🏁 Старт –|E: 🏁 Yarışı başlat –|E: 🏁 Старт гонки –
E: 🔧 Garage öffnen|E: 🔧 Open garage|E: 🔧 Deschide garajul|E: 🔧 Отвори гаража|E: 🔧 Garajı aç|E: 🔧 Открыть гараж
E: ⛽ Nitro auffüllen|E: ⛽ Refill nitro|E: ⛽ Reîncarcă nitro|E: ⛽ Зареди нитро|E: ⛽ Nitro doldur|E: ⛽ Заправить нитро
Freie Fahrt – erkunde die Berge! (C = Kamera, R = zurück auf die Straße)|Free roam – explore the mountains! (C = camera, R = back to road)|Condus liber – explorează munții! (C = cameră, R = înapoi pe drum)|Свободно каране – разгледай планините! (C = камера, R = обратно на пътя)|Serbest sürüş – dağları keşfet! (C = kamera, R = yola dön)|Свободная езда – исследуй горы! (C = камера, R = на дорогу)
Verfolger-Kamera|Chase camera|Cameră urmărire|Преследваща камера|Takip kamerası|Камера сзади
Motorhauben-Kamera|Hood camera|Cameră capotă|Камера на капака|Kaput kamerası|Камера на капоте
Cockpit-Kamera|Cockpit camera|Cameră cockpit|Камера в кабината|Kokpit kamerası|Камера из кабины
Rundkurs|Circuit|Circuit|Писта|Pist|Кольцо
Bergrennen|Hill climb|Cursă montană|Планинско състезание|Dağ yarışı|Горная гонка
Sprint|Sprint|Sprint|Спринт|Sprint|Спринт
Zeitfahren|Time trial|Contratimp|Бягане с часовник|Zamana karşı|На время
Drift|Drift|Drift|Дрифт|Drift|Дрифт
Rallye|Rally|Raliu|Рали|Ralli|Ралли
Sportwagen|Sports car|Mașină sport|Спортна кола|Spor araba|Спорткар
Tier|Animal|Animal|Животно|Hayvan|Животное
Spezial|Special|Special|Специално|Özel|Особое`;
  const msgs = [[/^Runde (\d+) \/ (\d+)$/, ['Lap $1 / $2', 'Tur $1 / $2', 'Обиколка $1 / $2', 'Tur $1 / $2', 'Круг $1 / $2']]];
  const css = `.lk-root{background:radial-gradient(ellipse at 50% 120%,#1a3a6a,#070b14 70%);font-family:Rajdhani,Inter,sans-serif;flex-direction:column;padding:16px;transition:opacity .45s;color:#eaf3ff}
.lk-root.lk-out{opacity:0}
.lk-root .lk-lights{display:flex;gap:14px;margin-bottom:18px;background:#111;padding:10px 16px;border-radius:14px;border:2px solid #333}
.lk-root .lk-lights i{width:34px;height:34px;border-radius:50%;background:#3a0a0a;box-shadow:inset 0 0 8px #000;transition:.2s}
.lk-root .lk-lights i.on{background:#ff3040;box-shadow:0 0 20px #ff3040}.lk-root .lk-lights i.go{background:#3aff6a;box-shadow:0 0 22px #3aff6a}
.lk-root .lk-t{font-size:clamp(40px,10vw,84px);font-weight:700;letter-spacing:.12em;line-height:1;background:linear-gradient(180deg,#fff,#9fd8ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.lk-root .lk-s{letter-spacing:.35em;color:#5ad1ff;margin:6px 0 18px;min-height:22px;font-size:16px;text-align:center}
.lk-root .lk-g{display:grid;grid-template-columns:repeat(3,minmax(0,210px));gap:10px}
.lk-root button{position:relative;font:700 20px Rajdhani,sans-serif;letter-spacing:.06em;color:#fff;background:rgba(10,16,30,.85);border:1px solid rgba(160,210,255,.25);border-radius:12px;padding:14px 10px 14px 46px;cursor:pointer;text-align:left;overflow:hidden}
.lk-root button::before{content:attr(data-p);position:absolute;left:0;top:0;bottom:0;width:36px;display:flex;align-items:center;justify-content:center;font-size:22px;background:repeating-conic-gradient(#fff 0 25%,#111 0 50%) 0 0/12px 12px;color:transparent}
.lk-root button span{position:relative}
.lk-root button:hover,.lk-root button:focus-visible{border-color:#5ad1ff;outline:none;transform:translateY(-2px)}
.lk-root button.lk-cur{border-color:#ffcf4a;box-shadow:0 0 0 1px #ffcf4a}
@media (max-width:640px){.lk-root .lk-g{grid-template-columns:repeat(2,minmax(0,1fr));width:100%}}
@media (max-height:460px){.lk-root .lk-lights{margin-bottom:8px}.lk-root .lk-t{font-size:36px}.lk-root button{padding:8px 8px 8px 44px;font-size:16px}}`;
  const HEAD = ['SPRACHE WÄHLEN', 'CHOOSE LANGUAGE', 'ALEGE LIMBA', 'ИЗБЕРИ ЕЗИК', 'DİL SEÇ', 'ВЫБЕРИ ЯЗЫК'];
  window.LANG = LangKit.create({
    key: 'snowline', data, msgs, css,
    render(root, LANGS, cur, choose) {
      root.insertAdjacentHTML('beforeend', '<div class="lk-lights"><i></i><i></i><i></i><i></i><i></i></div><div class="lk-t">SNOWLINE</div><div class="lk-s"></div><div class="lk-g"></div>');
      const g = root.querySelector('.lk-g'), s = root.querySelector('.lk-s'), li = [...root.querySelectorAll('.lk-lights i')];
      let k = 0, st = 0; s.textContent = HEAD[0]; const iv = setInterval(() => { if (!root.isConnected) return clearInterval(iv); st = (st + 1) % 7; li.forEach((l, i) => { l.className = st === 6 ? 'go' : i < st ? 'on' : ''; }); if (st === 0) { k = (k + 1) % HEAD.length; s.textContent = HEAD[k]; } }, 450);
      LANGS.forEach(([id, name, flag], i) => { const b = document.createElement('button'); if (id === cur) b.className = 'lk-cur'; b.dataset.p = String(i + 1); b.innerHTML = '<span>' + flag + ' ' + name + '</span>'; b.onclick = () => choose(id); g.appendChild(b); });
    },
    button() { const b = document.createElement('button'); b.textContent = '🌍'; b.title = 'Sprache'; b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:8px;z-index:30;font-size:18px;background:rgba(10,16,30,.8);border:1px solid rgba(160,210,255,.3);border-radius:10px;padding:5px 9px;cursor:pointer;color:#fff'; document.body.appendChild(b); return b; }
  });
})();
