if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event=>{
    const k=id=> global.gsItemId(id),gt=id=>'gtceu:'+id,a=id=>'ad_astra:'+id,ship=id=>global.gsRegistryId('gtibd_core:' + id)
    function block(scene,pos,state){scene.world.setBlock(pos,state,false);scene.world.showSection(pos,Facing.DOWN)}
    function cue(scene,name){
      scene['addInstruction(java.util.function.Consumer)'](playing=>{
        const ui=Client.screen
        if(!Client.player||!ui||typeof ui.getActiveScene!=='function'||!playing.equals(ui.getActiveScene()))return
        const sounds=Java.loadClass('net.minecraftforge.registries.ForgeRegistries').SOUND_EVENTS
        const Id=Java.loadClass('net.minecraft.resources.ResourceLocation'),s=sounds.getValue(new Id('kubejs','fieldwork.'+name))
        if(s)Client.player.playSound(s,0.38,1)
      })
    }
    function step(scene,row){
      const [x,z,state,item,note,sound,red]=row
      const pos=[x,1,z],point=[x+.5,1.8,z+.5]
      if(state){block(scene,pos,state);scene.idle(12)}
      if(item){scene.showControls(55,point,PonderPointing.DOWN).withItem(item);scene.world.createItemEntity([x+.5,2.3,z+.5],[0,.035,0],Item.of(item))}
      if(sound)cue(scene,sound)
      let text=scene.text(100,note,point)
      if(red)text=text.colored(PonderPalette.RED)
      text.placeNearTarget().attachKeyFrame();scene.idle(110)
    }
    function story(items,key,title,steps) {
      event.create(items).scene(key,title,scene=>{scene.showBasePlate();steps.forEach(row=>step(scene,row))})
    }
    story([k('luv_annealed_mount'),k('luv_venus_timing_prism'),k('luv_cryo_cartridge')],
      'gtibd_outer_optics',tr('From the Mercury mount to the prism','От меркурианской оправы до призмы'),[
        [0,2,gt('luv_forming_press'),k('luv_prism_blank'),tr('The press makes 2 mount blanks from 2 quartzite, a calorite plate and 2 Mercury cobblestone. 33 s at 12288 EU/t.',
          'Пресс даёт две заготовки оправы из 2 кварцитов, листа калорита и 2 меркурианских булыжников. 33 с при 12288 EU/t.'),'ram'],
        [1,2,gt('luv_arc_furnace'),k('luv_annealed_mount'),tr('On Mercury feed the arc furnace one blank and 250 mB oxygen. You get one annealed mount.',
          'На Меркурии подай в дуговую печь одну заготовку и 250 мБ кислорода. Получишь одну отожжённую оправу.'),'mill'],
        [2,2,gt('luv_laser_engraver'),k('luv_venus_timing_prism'),tr('On Venus keep the assembly line datum plate in the engraver. One mount gives 2 prisms.',
          'На Венере оставь базовую пластину сборочной линии в гравёре. Одна оправа даёт две призмы.'),'ram'],
        [2,2,null,null,tr('Away from Mercury and Venus these two machines will not start the recipe.',
          'Вне Меркурия и Венеры эти два станка рецепт не запустят.'),null,true],
        [4,2,gt('luv_assembler'),k('luv_cryo_cartridge'),tr('Mars supplies the filter cassette. It works in the cooling loop and in the crystal assembler.',
          'Марс поставляет фильтрующую кассету. Она работает в контуре охлаждения и в сборщике кристаллов.'),'wash']])
    story([k('luv_witness_blank'),k('luv_plasma_coupon'),k('luv_glacio_seed')],
      'gtibd_outer_plasma',tr('A closed test loop','Замкнутый контур испытаний'),[
        [0,2,gt('luv_mixer'),k('ev_filter_pleat'),tr('Mix a filter pleat and quartzite dust with 750 mB chilled coolant and 250 mB helium. Out: 1000 mB optical coolant.',
          'Смешай фильтр и кварцитовую пыль с 750 мБ холодного теплоносителя и 250 мБ гелия. Выйдет 1000 мБ оптического теплоносителя.'),'wash'],
        [1,2,gt('luv_forming_press'),k('luv_witness_blank'),tr('Keep the plate mold in the press. Load 2 rhodium-plated palladium plates and a neutron reflector.',
          'Оставь форму пластины в прессе. Загрузи 2 родированные пластины и нейтронный отражатель.'),'ram'],
        [2,2,gt('vacuum_freezer'),k('luv_plasma_coupon'),tr('Feed 500 mB helium plasma and 1000 mB optical coolant into the two hatches. Pull both coupons with an import bus.',
          'В два люка камеры подай 500 мБ гелиевой плазмы и 1000 мБ оптического теплоносителя. Шиной импорта забери обе пластины.'),'wash'],
        [4,2,gt('luv_chemical_reactor'),k('luv_cryo_cartridge'),tr('Each litre of warm coolant needs 250 mB helium to recover. The Mars cassette stays in the reactor.',
          'Для литра обратки нужно 250 мБ гелия. Марсианская кассета остаётся в реакторе.'),'wash'],
        [4,2,null,null,tr('Without the cassette in the reactor the warm coolant is not recovered and the loop runs dry.',
          'Без кассеты в реакторе обратка не восстанавливается, и контур пересыхает.'),null,true]])
    const routes=[
      ['surveyor',gt('luv_chemical_reactor'),k('survey_drive'),k('ceres_salt_lens'),k('luv_ceres_salt_concentrate'),gt('luv_chemical_reactor'),
        ['Build the drive on the LuV line. On the NASA workbench add a Tier IV rocket, nose cone, tanks, fins, 2 Glacio seeds and a Venus prism.',
          'Собери двигатель на линии LuV. На верстак NASA установи ракету Tier IV, обтекатель, баки, стабилизаторы, две затравки Гласио и призму Венеры.'],
        ['Choose Ceres. Survey propellant comes from an LuV reactor that keeps the Mars cassette.',
          'Выбери Цереру. Геодезическое топливо готовит реактор LuV, в нём остаётся кассета с Марса.'],
        ['On Ceres the reactor keeps a sapphire and leaches Ceres concentrate in 400 mB distilled water. Take the 2 salt concentrates to Glacio.',
          'В реакторе на Церере оставь сапфир и выщелочи концентрат Цереры в 400 мБ дистиллята. Два солевых концентрата вези на Гласио.']],
      ['courier',gt('zpm_mixer'),k('courier_drive'),k('europa_rift_core'),k('europa_phase_ceramic'),gt('zpm_forming_press'),
        ['Make the drive on the ZPM line. On the NASA workbench join it with a Tier V rocket, hull parts, 2 Glacio crystals and Ceres concentrate.',
          'Сделай привод на линии ZPM. На верстаке NASA соедини его с ракетой Tier V, корпусными деталями, двумя кристаллами Гласио и концентратом Цереры.'],
        ['The Tier VI rocket takes Europa Transfer Medium. The mixer gets 1000 mB survey propellant, the concentrate and 250 mB helium plasma.',
          'Ракета Tier VI принимает перелётную среду «Европа». В смеситель идут 1000 мБ геодезического топлива, концентрат и 250 мБ гелиевой плазмы.'],
        ['On Europa the press joins a membrane, 2 olivine, a Glacio lamella and 2 europium plates into 2 ceramics.',
          'На Европе пресс соединяет мембрану, 2 оливина, пластинку с Гласио и 2 листа европия в две керамики.']],
      ['freighter',gt('uv_chemical_reactor'),k('freighter_drive'),k('titan_seam_core'),k('titan_load_standard'),gt('uv_assembler'),
        ['Build the freighter drive on the UV line. On the NASA workbench add a Tier VI rocket, the drive, tanks, fins, nose cone, Europa ceramic and phase interlock.',
          'На линии UV изготовь грузовой привод. На верстак NASA поставь ракету Tier VI, привод, баки, стабилизаторы, обтекатель, керамику Европы и фазовую блокировку.'],
        ['The flight matrix is made on UV from transfer medium and 750 mB shield gas. Keep the Europa ceramic in the reactor.',
          'Топливная матрица делается на UV из перелётной среды и 750 мБ защитного газа. Оставь керамику Европы в реакторе.'],
        ['On Titan: Titan concentrate, 4 cassiterite sand dust, Europa ceramic, 2 tritanium plates and an interlock with 750 mB matrix give 2 load standards.',
          'На Титане: концентрат Титана, 4 пыли касситеритового песка, керамика Европы, 2 листа тритания и блокировка с 750 мБ матрицы дают два эталона.']]]
    const places={surveyor:['Ceres','Цереру'],courier:['Europa','Европу'],freighter:['Titan','Титан']}
    routes.forEach(route=>{
      var id=route[0],plant=route[1],drive=route[2],ore=route[3],result=route[4],work=route[5],captions=route.slice(6)
      story([ship(id),drive,ore,result],'gtibd_route_'+id,tr('Flight to '+places[id][0],'Рейс на '+places[id][1]),[
        [0,1,a('nasa_workbench'),drive,tr(captions[0][0],captions[0][1]),'ram'],[1,3,plant,ship(id),tr(captions[1][0],captions[1][1]),'wash'],
        [1,3,null,null,tr('The tank holds 3000 mB and one launch burns all of it. Bring another 3000 mB for the way back.',
          'Бак вмещает 3000 мБ, и один старт сжигает их целиком. Возьми ещё 3000 мБ на обратный путь.'),null,true],
        [2,1,ore,ore,tr('After landing set up power and unload the machine. The cores lie between Y 20 and 62.',
          'После посадки разверни питание и выгрузи станок. Керны залегают между Y 20 и 62.'),'mill'],
        [4,2,work,result,tr(captions[2][0],captions[2][1]),'ram']])
    })
    story([k('glacio_reference_crystal'),gt('zpm_machine_hull')],'gtibd_outer_hull',tr('Crystal, data orb and the ZPM hull','Кристалл, сфера и корпус ZPM'),[
      [0,2,gt('luv_assembler'),k('glacio_reference_crystal'),tr('On Glacio join seed, prism, plasma coupon, salt, naquadah and ice with 750 mB optical coolant. Keep the cassette in the machine.',
        'На Гласио соедини затравку, призму, плазменную пластину, соль, накваду и лёд с 750 мБ оптического теплоносителя. Кассету оставь в станке.'),'wash'],
      [1,2,gt('object_holder'),gt('data_orb'),tr('At the research station put the crystal and an empty orb into the holder. Connect an HPCA giving 12 CWU/t.',
        'На исследовательской станции положи кристалл и пустую сферу в держатель. Подключи HPCA на 12 CWU/t.'),'mill'],
      [1,2,null,null,tr('Cap the station overclock at LuV and give it a 32768 EU/t line. The research needs 28672 EU/t.',
        'Ограничь разгон станции уровнем LuV и выдели ей линию 32768 EU/t. Исследование берёт 28672 EU/t.')],
      [2,2,gt('advanced_data_access_hatch'),gt('data_orb'),tr('Insert the written orb into the data hatch. Two more crystals go into the casing and the hull itself.',
        'Вставь записанную сферу в люк данных. Ещё два кристалла уйдут в оболочку и сам корпус.'),'ram'],
      [3,2,'expatternprovider:ingredient_buffer',gt('luv_input_hatch'),tr('The ME pattern sends three fluids separately: 3000 mB lubricant, 1728 mB solder and 1250 mB optical coolant.',
        'Шаблон ME подаёт три жидкости раздельно. Нужны 3000 мБ смазки, 1728 мБ припоя и 1250 мБ оптического теплоносителя.'),'wash'],
      [4,2,gt('ulv_output_bus'),gt('zpm_machine_hull'),tr('Lay the 9 items from the line input to the output. The crystal is 8th, the plasma coupon 9th. Return the hull to ME.',
        'Разложи девять предметов от входа линии к выходу. Кристалл занимает восьмое место, плазменная пластина девятое. Готовый корпус верни в ME.'),'ram'],
      [4,2,null,null,tr('Items in the wrong order stop the assembly line. Check it before you place the request.',
        'Предметы не по порядку остановят сборочную линию. Проверь порядок до запуска заказа.'),null,true]])
  })
}
