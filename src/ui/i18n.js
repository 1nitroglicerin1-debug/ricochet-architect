const words={
  title:['Рикошет-архитектор','Ricochet Architect','Seken Top Mimarı'],
  chapter:['Глава','Chapter','Bölüm'],level:['Уровень','Level','Seviye'],
  forest:['Лес','Forest','Orman'],lava:['Лава','Lava','Lav'],
  glacier:['Ледник','Glacier','Buzul'],desert:['Пустыня','Desert','Çöl'],
  sunken:['Руины','Sunken Ruins','Batık Harabeler'],mushroom:['Грибница','Mycelium','Mantarlar'],
  crystal:['Кристалл','Crystal','Kristal'],clockwork:['Башня часов','Clocktower','Saat Kulesi'],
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
