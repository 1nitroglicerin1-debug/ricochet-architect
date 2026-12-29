export const biomes = {
  forest: {
    stone:{
      face:['#b99668','#8d6b43'], bevel:['#ffebae','#d6ab72','#80532f','#50341f'],
      fragile:['#fff1c8','#dfbd86','#915931','#62351d']
    },
    floorAlpha:.34, metal:['#ffe28a','#c98434','#6e3d19'], rim:'rgba(44,34,24,.56)',
    sky:['#26b5b6','#ffee9a','#acd940'], hills:['#91ce81','#459e72','#176059'],
    dark:'#102f39', leaf:['#075346','#108157','#53b631','#a1d937'],
    floor:['#93a37e','#889973'], wall:['#d7e6ac','#86aa87','#4d776e','#294e52'],
    frame:['#ffcf68','#ba682d','#64321e'], gun:['#ffed91','#efa531','#97471a'], beam:'#ffb421'
  },
  lava: {
    stone:{
      face:['#4a3b42','#2c2228'], bevel:['#c09a88','#806468','#392934','#211820'],
      fragile:['#ffe0b4','#d99778','#904b3b','#562831']
    },
    floorAlpha:.30, metal:['#ffb870','#b84e28','#5c1d18'], rim:'rgba(38,18,20,.62)',
    sky:['#a32a48','#ff8a32','#ffe665'], hills:['#cc5142','#853042','#472039'],
    dark:'#251931', leaf:['#7a2034','#cf3424','#ff7625','#ffce46'],
    floor:['#6d575b','#624d51'], wall:['#fb9c63','#a35a52','#653546','#42283c'],
    frame:['#ffc859','#b44326','#642238'], gun:['#ecffff','#74dcff','#2375b7'], beam:'#30ccff'
  },
  glacier: {
    stone:{
      face:['#d8f6ff','#6fc1e8','#347eb0'], bevel:['#ffffff','#99e6ff','#398ac4','#245380'],
      fragile:['#ffffff','#c4f6ff','#68afdc','#23588b']
    },
    floorAlpha:.32, metal:['#f2ffff','#8ec2e0','#3a658a'], rim:'rgba(20,46,74,.58)',
    sky:['#2267e6','#82f6fd','#fffdd1'], hills:['#c9ffff','#74bdea','#3870b0'],
    dark:'#1b365e', leaf:['#246898','#429bd0','#67d9f9','#e1ffff'],
    floor:['#76a6c7','#6a99ba'], wall:['#ecffff','#8edaf4','#5796cd','#375989'],
    frame:['#d0ffff','#609fcb','#295289'], gun:['#ffe46d','#ff6b25','#b32422'], beam:'#ff6922'
  },
  desert: {
    stone:{
      face:['#9e6237','#6e3c20'], bevel:['#ffd387','#c58749','#71371f','#4f271b'],
      fragile:['#fff1af','#e3ad69','#a35932','#662d1d']
    },
    floorAlpha:.36, metal:['#ffe28a','#c98434','#6e3d19'], rim:'rgba(44,34,24,.56)',
    sky:['#37c4e7','#ffdf89','#ffb43c'], hills:['#f5a441','#d7672e','#a64431'],
    dark:'#582137', leaf:['#983336','#d95336','#fa8b34','#ffd16b'],
    floor:['#be9a6e','#b08c61'], wall:['#ffdc84','#d89150','#aa5134','#763729'],
    frame:['#ffe789','#c67732','#853937'], gun:['#cdfffc','#27dec9','#087797'], beam:'#1dfbff'
  },
  sunken: {
    stone:{
      face:['#69afa5','#33787b','#255864'],bevel:['#b8f5d6','#6dbbb3','#25606c','#133949'],
      fragile:['#ffe9bd','#e69876','#a9564e','#642d39']
    },
    metal:['#ffe0a2','#cf9048','#733e27'],rim:'#153e4c',
    sky:['#126481','#75d9cf','#f4e595'],hills:['#72bfa6','#297179','#14475c'],
    dark:'#152d3c',leaf:['#144957','#288c83','#ea8056','#ffc467'],
    floor:['#94bcb0','#74a2a3'],wall:['#9cdabe','#58aeab','#345e68','#18383c'],
    frame:['#fed78e','#b47937','#743c23'],gun:['#ffeb99','#d79545','#613623'],beam:'#ffac37'
  },
  mushroom: {
    stone:{
      face:['#816390','#544669','#363352'],bevel:['#dfb5d8','#a77daf','#46345a','#282238'],
      fragile:['#ffebb0','#e8ac73','#af6546','#62313b']
    },
    metal:['#ffd790','#bf7752','#63353d'],rim:'#362239',
    sky:['#40224d','#89506f','#edb277'],hills:['#bb878a','#77375b','#352447'],
    dark:'#261d3c',leaf:['#453556','#7b4583','#c381d4','#ffcb86'],
    floor:['#b299a9','#968499'],wall:['#e4b7df','#a775a1','#664966','#36263f'],
    frame:['#ffdf87','#b27337','#532d25'],gun:['#ebff84','#93c85b','#295952'],beam:'#afff4d'
  },
  crystal: {
    stone:{
      face:['#aa79ee','#8141c7','#56278e'],bevel:['#fff1ff','#d7a2ff','#7036ad','#3a2265'],
      fragile:['#f5fcff','#bfddff','#7291dc','#453779']
    },
    metal:['#fff6ca','#e0a855','#87533f'],rim:'#49325d',
    sky:['#956bd6','#ffdbd3','#ffe29f'],hills:['#dcaddb','#8956a1','#593979'],
    dark:'#332445',leaf:['#513673','#9453af','#d896ed','#fff0ad'],
    floor:['#c0b4d2','#9d93b9'],wall:['#ffefff','#cca2e3','#8963bf','#412858'],
    frame:['#fff3c1','#c7893e','#784438'],gun:['#fffcad','#b56dff','#693395'],beam:'#ff712f'
  },
  clockwork: {
    stone:{
      face:['#947052','#70503a','#433232'],bevel:['#ffe5a0','#d49446','#80482b','#38212a'],
      fragile:['#ffd789','#cc9058','#894634','#512623']
    },
    metal:['#fff2bb','#d7963f','#673520'],rim:'#392326',
    sky:['#482c28','#ac6841','#ffcb6f'],hills:['#d48d4c','#885437','#57332b'],
    dark:'#2d2028',leaf:['#593931','#a76635','#d99443','#ffd770'],
    floor:['#bf9c78','#a58363'],wall:['#ffd07c','#bd8044','#6c4633','#38282a'],
    frame:['#ffe093','#b47235','#582622'],gun:['#ffe690','#cf743d','#73382b'],beam:'#59edff'
  }
}
