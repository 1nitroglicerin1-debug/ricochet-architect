const words={
  title:['Рикошет-архитектор','Ricochet Architect','Seken Top Mimarı'],
  chapter:['Глава','Chapter','Bölüm'],level:['Уровень','Level','Seviye'],
  forest:['Лес','Forest','Orman'],lava:['Лава','Lava','Lav'],
  glacier:['Ледник','Glacier','Buzul'],desert:['Пустыня','Desert','Çöl'],
  sunken:['Затонувший храм','Sunken Temple','Batık Tapınak'],
  mushroom:['Грибные пещеры','Mushroom Caves','Mantar Mağaraları'],
  crystal:['Хрустальная цитадель','Crystal Citadel','Kristal Hisar'],
  clockwork:['Часовая башня','Clock Tower','Saat Kulesi'],
  sunkenTab:['Храм','Temple','Tapınak'], mushroomTab:['Грибы','Caves','Mağara'],
  crystalTab:['Цитадель','Citadel','Hisar'],clockworkTab:['Башня','Tower','Kule'],
  gate:['По стрелкам ворот — +1 к удару','Follow the arrows for +1 power','Ok yönünde geç, +1 güç kazan'],
  bumper:['Актиния отбивает шар от центра','Anemones bounce balls radially','Anemon topu merkezden sektirir'],
  shield:['Бей в обход дуги щита','Hit the side without a shield','Kalkansız taraftan vur'],
  pad:['Платформа даёт +2 и одно пробитие','Pads give +2 and one piercing hit','Platform +2 güç ve bir deliş verir'],
  mine:['Мина стреляет в четыре стороны','Mines fire in four directions','Mayın dört yöne ateş eder'],
  volatile:['Споровик при гибели бьёт крестом','Spore beasts burst in a cross','Spor canavarı ölünce dört yöne patlar'],
  prism:['Призма разделяет шар надвое','A prism splits your ball in two','Prizma topu ikiye böler'],
  phase:['После выстрела барьеры меняются','Barriers switch after every shot','Her atıştan sonra engeller değişir'],
  splitter:['Эхо-моб разделяет шар при гибели','Echoes split the ball when defeated','Yankı ölünce topu ikiye böler'],
  relay:['После удара зеркало повернётся на 45°','Each hit turns the mirror 45°','Her vuruş aynayı 45° döndürür'],
  gear:['Шестерня меняет барьеры и зеркала','Gears switch barriers and turn mirrors','Dişli engelleri değiştirir, aynaları çevirir'],
  twins:['Убей обоих близнецов за выстрел','Defeat both twins in one shot','İki ikizi tek atışta yen'],
  balls:['Шары','Balls','Toplar'],fifo:['Призмы','Prisms','Prizmalar'],
  fire:['Выстрел','Fire','Ateş'],
  aimLeft:['Повернуть влево','Aim left','Sola çevir'],
  aimRight:['Повернуть вправо','Aim right','Sağa çevir'],
  pause:['Пауза','Pause','Duraklat'],resume:['Продолжить','Resume','Devam et'],
  undo:['Отмена','Undo','Geri al'],restart:['Рестарт','Restart','Yenile'],
  hint:['Подсказка','Hint','İpucu'],super:['Супер-шар','Super ball','Süper top'],
  sound:['Звук','Sound','Ses'],on:['Вкл','On','Açık'],off:['Выкл','Off','Kapalı'],
  map:['Карта уровней','Level map','Seviyeler'],back:['Назад','Back','Geri'],
  win:['Победа!','Victory!','Zafer!'],lose:['Шары закончились','Out of balls','Top kalmadı'],
  next:['Дальше','Next','İleri'],complete:['Все главы пройдены!','All chapters clear!','Tüm bölümler bitti!'],
  noHint:['Попробуйте отменить ход','Try undoing a shot','Bir atışı geri almayı dene'],
  noAd:['Видео недоступно','Video unavailable','Video kullanılamıyor'],
  ad:['За видео','Watch video','Video izle'],stars:['Звёзды','Stars','Yıldızlar'],
  endless:['Бесконечный','Endless','Sonsuz'],
  endlessLock:['Пройдите уровень 3','Clear level 3 to unlock','3. seviyeyi tamamla'],
  wave:['Волна','Wave','Dalga'], best:['Рекорд','Best','Rekor'],
  newRun:['Новый забег','New run','Yeni tur'],
  nextWave:['Следующая волна','Next wave','Sonraki dalga'],
  continueWave:['+1 шанс','+1 chance','+1 hak'],
  total:['Всего','Total','Toplam'],
  locked:['Закрыто','Locked','Kilitli']
}
export const languages=['ru','en','tr']
export function translate(lang) {
  const idx=languages.indexOf(lang)
  return {
    ...Object.fromEntries(Object.entries(words).map(([k,v])=>[k,v[idx<0?1:idx]])),
    mult:n=>'×'+n, boost:'+1', portal_a:'A', portal_b:'B'
  }
}
