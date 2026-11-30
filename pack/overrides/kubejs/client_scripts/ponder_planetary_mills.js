if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const names = {moon:['Moon','Луна'],mercury:['Mercury','Меркурий'],mars:['Mars','Марс'],venus:['Venus','Венера'],
      glacio:['Glacio','Гласио'],ceres:['Ceres','Церера'],europa:['Europa','Европа'],titan:['Titan','Титан']}
    const where = {moon:'на Луне',mercury:'на Меркурии',mars:'на Марсе',venus:'на Венере',
      glacio:'на Гласио',ceres:'на Церере',europa:'на Европе',titan:'на Титане'}
    const tiers = {384:'hv',1536:'ev',1792:'ev',7168:'iv',28672:'luv',114688:'zpm',458752:'uv'}
    const machines = {ore_washer:['ore washer','Рудопромывка'],chemical_bath:['chemical bath','Химванна'],
      centrifuge:['centrifuge','Центрифуга'],thermal_centrifuge:['thermal centrifuge','Термоцентрифуга'],
      sifter:['sifter','Грохот'],electromagnetic_separator:['electromagnetic separator','Электромагнитный сепаратор']}
    const fluids = {'gtceu:distilled_water':['distilled water','дистиллированной воды'],'gtceu:salt_water':['salt water','солёной воды'],
      'kubejs:ev_clean_rinse':['cleanroom rinse','чистой промывочной жидкости'],'kubejs:luv_optical_coolant':['optical coolant','оптического теплоносителя'],
      'kubejs:zpm_ceres_brine':['clarified Ceres brine','очищенного рассола Цереры'],
      'gtceu:sulfuric_acid':['sulfuric acid','серной кислоты'],'gtceu:hydrochloric_acid':['hydrochloric acid','соляной кислоты']}
    const minerals = {'ad_astra:raw_desh':['raw desh','сырого деша'],'gtceu:iron_dust':['iron dust','железной пыли'],
      'ad_astra:raw_ostrum':['raw ostrum','сырого острума'],'ad_astra:raw_calorite':['raw calorite','сырого калорита'],
      'ad_astra:ice_shard':['ice shards','осколка льда'],'gtceu:sapphire_gem':['sapphires','сапфира'],
      'gtceu:olivine_gem':['olivines','оливина'],'gtceu:cassiterite_sand_dust':['cassiterite sand','касситеритового песка']}
    // Recipe times in the generated planetary_mill recipes scale with the batch size: ticks = factor * site.count.
    const ticks = {crush:140,wash:160,split:180,leach:220,crystal:240,calcine:280}
    function reveal(scene,pos,id) {scene.world.setBlock(pos,id,false);scene.world.showSection(pos,Facing.DOWN)}
    function cue(scene,sound) {
      scene['addInstruction(java.util.function.Consumer)'](playing=>{
        const ui=Client.screen
        if(!Client.player || !ui || typeof ui.getActiveScene!=='function' || !playing.equals(ui.getActiveScene()))return
        const R=Java.loadClass('net.minecraftforge.registries.ForgeRegistries'),Id=Java.loadClass('net.minecraft.resources.ResourceLocation')
        const sfx=R.SOUND_EVENTS.getValue(new Id('kubejs','fieldwork.'+sound))
        if(sfx)Client.player.playSound(sfx,0.36,1)
      })
    }
    function caption(scene,pos,text,item,sound,time) {
      if (sound) cue(scene,sound)
      if (item) scene.showControls(60,pos,PonderPointing.DOWN).withItem(item)
      const shown=scene.text(time,text,pos).placeNearTarget()
      scene.idle(time+8)
      return shown
    }
    global.gtibdPlanetaryMills.forEach(site => {
      const k=form=>global.gsItemId('mill_' + site.id + '_' + form)
      const gt=name=>'gtceu:'+tiers[site.eu]+'_'+name
      const tier=tiers[site.eu].toUpperCase()
      const [en,ru]=names[site.id]
      const n=site.count
      const t=stage=>ticks[stage]*n
      const time=stage=>t(stage)/20+' s ('+t(stage)+' ticks)'
      const vremya=stage=>t(stage)/20+' с ('+t(stage)+' тиков)'
      const [washEn,washRu]=machines[site.wash]
      const [splitEn,splitRu]=machines[site.split]
      const [waterEn,waterRu]=fluids[site.water]
      const [acidEn,acidRu]=fluids[site.solvent]
      const [mineralEn,mineralRu]=minerals[site.mineral]
      const blocksRu=n<5?' блока':' блоков'
      event.create([global.gsItemId(site.ore),k('grit'),k('washed'),k('heavy'),k('crystal'),k('assay')])
        .scene('gtibd_mill_'+site.id,tr(en+': from vein to concentrate',ru+'. От жилы до концентрата'),scene=>{
          scene.showBasePlate()
          reveal(scene,[0,1,1],global.gsItemId(site.ore));reveal(scene,[0,1,2],gt('macerator'))
          caption(scene,[0.5,2,2.5],tr(en+', '+tier+' line, '+site.eu+' EU/t. Macerator: '+n+' ore blocks give 2 crushed ore in '+time('crush')+'.',
            ru+', линия '+tier+', '+site.eu+' EU/t. Дробитель: '+n+blocksRu+' породы дают 2 шт. дроблёной породы за '+vremya('crush')+'.'),k('grit'),'mill',110)
            .attachKeyFrame()
          reveal(scene,[1,1,2],gt(site.wash))
          caption(scene,[1.5,2,2.5],tr(washEn[0].toUpperCase()+washEn.slice(1)+': 2 crushed ore and '+250*n+' mB '+waterEn+' give 2 washed fractions. '+time('wash')+'.',
            washRu+': 2 шт. дроблёной породы и '+250*n+' мБ '+waterRu+' дают 2 шт. промытой фракции. '+vremya('wash')+'.'),k('washed'),'wash',110)
            .colored(PonderPalette.INPUT).attachKeyFrame()
          reveal(scene,[2,1,2],gt(site.split))
          caption(scene,[2.5,2,2.5],tr(splitEn[0].toUpperCase()+splitEn.slice(1)+': 2 washed fractions give 1 heavy concentrate and a by-product dust. '+time('split')+'.',
            splitRu+': 2 шт. промытой фракции дают 1 тяжёлый концентрат и попутную пыль. '+vremya('split')+'.'),k('heavy'),'mill',110)
            .attachKeyFrame()
          reveal(scene,[3,1,2],gt('chemical_reactor'))
          caption(scene,[3.5,2,2.5],tr('Chemical reactor: the concentrate, 2 '+mineralEn+' and '+125*n+' mB '+acidEn+' give 1000 mB pregnant liquor. '+time('leach')+'.',
            'Химреактор: концентрат, 2 шт. '+mineralRu+' и '+125*n+' мБ '+acidRu+' дают 1000 мБ продуктивного раствора. '+vremya('leach')+'.'),site.mineral,'wash',120)
            .colored(PonderPalette.INPUT).attachKeyFrame()
          caption(scene,[2,2,2.5],tr('These four steps work only on '+(site.id==='moon'?'the Moon':en)+'. Brought home, the ore or concentrate will not process.',
            'Эти четыре шага работают только '+where[site.id]+'. Дома порода и концентрат не переработаются.'),null,null,100)
            .colored(PonderPalette.RED).attachKeyFrame()
          reveal(scene,[4,1,2],gt('autoclave'))
          caption(scene,[4.5,2,2.5],tr('The liquor can be shipped. Autoclave, anywhere: 1 quartzite and 1000 mB liquor give the crystals. '+time('crystal')+'.',
            'Раствор можно вывезти. Автоклав в любом мире: 1 кварцит и 1000 мБ раствора дают кристаллизат. '+vremya('crystal')+'.'),k('crystal'),'ram',115)
            .attachKeyFrame()
          reveal(scene,[4,1,3],'gtceu:electric_blast_furnace')
          const assay=scene.world.createItemEntity([4.5,2.1,3.5],[0,0.05,0],Item.of(k('assay')))
          caption(scene,[4.5,2,3.5],tr('Blast furnace: '+site.heat+' K coils and '+125*n+' mB argon. The crystals become the calcined concentrate. '+time('calcine')+'.',
            'Электродомна: катушки на '+site.heat+' K и '+125*n+' мБ аргона. Кристаллизат станет прокалённым концентратом. '+vremya('calcine')+'.'),k('assay'),'mill',115)
            .colored(PonderPalette.OUTPUT).attachKeyFrame()
          scene.world.removeEntity(assay)
          caption(scene,[2,2,2.5],tr('Every step draws '+site.eu+' EU/t: a machine below '+tier+' will not start it.',
            'Каждый шаг берёт '+site.eu+' EU/t: станок ниже '+tier+' его не запустит.'),null,null,90)
            .colored(PonderPalette.RED)
        })
    })
  })
}
