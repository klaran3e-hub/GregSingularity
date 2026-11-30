// Quest book expansion: Nether and End chapter, UHV chapter, factory challenges, extra supply
// contracts and longer steam, railway, GTXFA and post-UV chapters.
//   node tools/quest-expansion.mjs            patch chapters and lang files, then validate
//   node tools/quest-expansion.mjs --check    validate only, write nothing
//   node tools/quest-expansion.mjs --assign   add ids for new quest slugs to the IDS table below
// The script is idempotent: quest blocks it owns are removed and written again on every run,
// new chapter files are rewritten, lang keys are overwritten in place.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash, randomBytes } from 'node:crypto'
import { gunzipSync } from 'node:zlib'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const selfPath = fileURLToPath(import.meta.url)
const chaptersDir = join(root, 'pack/overrides/config/ftbquests/quests/chapters')
const langDir = join(root, 'addons/gtibd-core/resources/assets/gregsingularity_quests/lang')
const graphPath = join(root, '.dev/jei-tooltip-fix/conduits-server/gs-hotfix5-recipe-graph.jsonl.gz')
const TOKEN = 'gtceu:gregsingularity_factory_token'
const SHOP_COUNTER = '4D615F0A712CEC5D'
const MAIN = '49C57C767912BC15', SIDE = '468EF37A10F16FBE'
const args = new Set(process.argv.slice(2))

// IDS-BEGIN
const IDS = {
  'chapter.nether_end': '489B3FC9C5C17976',
  'chapter.uhv': '417548C299C66EC5',
  'chapter.challenges': '450E5975CF9A6152',
  'ne.portal_frame': '40479AB1F93865A8',
  'ne.enter': '496E4B5B3028F537',
  'ne.netherrack': '447B5BC11306ED2A',
  'ne.quartz': '46DD7254C8FA2224',
  'ne.glowstone_dust': '48DFF4E451561DFC',
  'ne.soul_sand': '4759F1C2DE092598',
  'ne.fortress': '411CA0D10A7709CD',
  'ne.blaze_rods': '4E808FFDF5F25EE0',
  'ne.nether_wart': '428EF2B028432A05',
  'ne.wither_skull': '4E4410FE2B9F663A',
  'ne.bastion': '49DA114EF40A0D5D',
  'ne.ancient_debris': '469D915B3361136A',
  'ne.ghast_tear': '4B8156076CFCAAC4',
  'ne.blaze_powder': '42F12A8A181279FD',
  'ne.magma_cream': '413A6ED489510843',
  'ne.magma_block': '4E4F3A66B7A66BE0',
  'ne.nether_bricks': '47ACA4E079A62103',
  'ne.red_bricks': '4EE192B948A2EF15',
  'ne.polished_basalt': '43E81E0584E4BA23',
  'ne.smooth_basalt': '4727C16A6F374198',
  'ne.glowstone': '40B0C8B1AD1E2C90',
  'ne.quartz_block': '43B3DCFAD3535D4F',
  'ne.soul_torch': '474D3FB89569B4AD',
  'ne.soul_lantern': '44CA20E84B74401D',
  'ne.brewing': '420BAD9E2FAB67CD',
  'ne.netherite_armor': '4EFCFD971F2C67F3',
  'ne.respawn_anchor': '41789F1244EE5AC7',
  'ne.lodestone': '41C6F04CD2F9DE67',
  'ne.collector_luv': '44886709C60A39B3',
  'ne.collector_zpm': '401DC8A9315EFA72',
  'ne.collector_uv': '4ACE517C25B90BAC',
  'en.stronghold': '43DBA8041210D8E7',
  'en.enter': '44311F4700B1A33D',
  'en.dragon': '4E18A0429C5CB84C',
  'en.end_city': '4A7027034758D4E2',
  'en.shulker': '4A66E67B0C45C774',
  'en.elytra': '4DDB0176818CB4C5',
  'en.dragon_breath': '444F7186351870A7',
  'en.atmosphere': '49773AC995B81F81',
  'en.shield_gas': '44CF4B7C8EC71571',
  'en.purpur_pillar': '4CAC8DCB007693A4',
  'uhv.casing': '4AE48D893C4DABB8',
  'uhv.europium_cable': '4562C5DB9FC1CE78',
  'uhv.hull': '49225D720620D770',
  'uhv.buses': '49A08B14918F0380',
  'uhv.hatches': '435FD476C5E1F644',
  'uhv.tritanium_frame': '4B58A69A3796355A',
  'uhv.mainframe': '4BA84516E164818D',
  'uhv.uhpic_wafer': '42095894700C0DDA',
  'uhv.uhpic_chip': '442FABD959F7E283',
  'uhv.rtan_ingot': '484F06B878DD166E',
  'uhv.rtan_wire': '45EF22F2B55269F8',
  'uhv.sodium_potassium': '4C265532E4D1B82C',
  'uhv.energy_hatch': '41A649E76DDC1728',
  'uhv.dynamo': '402E6345B4812699',
  'uhv.euro_quad': '46DCFB99C3E4F30F',
  'uhv.hatch_4a': '4CC5D4129F4826E4',
  'uhv.buffer': '46D275227025DADF',
  'uhv.charger': '4760878548D946EE',
  'uhv.energy_cluster': '4F54FD49ACE6BB3B',
  'uhv.ultimate_battery': '4435D4DFE26AAF8C',
  'uhv.quantum_chest': '4925769D2DE5F764',
  'uhv.quantum_tank': '4F2F9787DB37C01C',
  'uhv.hermetic': '46E1DAEDA94C6CF2',
  'uhv.first_machine': '4EF9CE851B6E5F4B',
  'ch.bronze': '41708FEDE4B6FF85',
  'ch.steel': '49A7AA513DDC9780',
  'ch.lv_circuits': '46238C1E800282E5',
  'ch.lv_unattended': '402AC0D6DCE8029D',
  'ch.aluminium': '4185604E14F5D1AB',
  'ch.mv_circuits': '4BAD1802524D8EE4',
  'ch.lubricant': '4B6D31C22EA824B6',
  'ch.me_autocraft': '481310023207BF54',
  'ch.stainless': '48F03081DD632A29',
  'ch.hv_circuits': '444D7793E47B9BB5',
  'ch.titanium': '4A29DF3215AD004F',
  'ch.nano': '467B545026A9ED07',
  'ch.tungstensteel': '45155A1035873474',
  'ch.quantum': '49E42A786AD959A8',
  'ch.crystal': '4036EA7260848401',
  'ch.wetware': '48CA13BD06F190A2',
  'ch.neutronium': '4E87E0921DAC2CD0',
  'ch.power_day': '4613DE7595C66C5B',
  'st.wood_valve': '444977C6EDC95A46',
  'st.wood_tank': '4CD2127B3BA54B33',
  'st.brick_casing': '452F42DDDA87F0F9',
  'st.pipe_casing': '44FB7B63D469943B',
  'st.bronze_frame': '40191CC5008C3D05',
  'st.bronze_gear': '4D6DC70D9BE9DFE1',
  'st.small_gear': '4BAD940D71266039',
  'st.gearbox': '4C56DFB98ED862D8',
  'st.bronze_crate': '467FFFE42C7F3500',
  'st.wood_crate': '4F4EE159D4D07B71',
  'st.coke_block': '454EC81A0B766395',
  'st.steel_stock': '4CCD346861D2213A',
  'st.fuel_feed': '49C9BB47A094A2C7',
  'st.dry_boiler': '4EA6D1458D6D6F1C',
  'st.steel_firebox': '49468E1EEA32FDC2',
  'st.hp_boiler': '4400BD24F5E9C90F',
  'st.hp_macerator': '485F817DB0B70AE3',
  'st.hp_hammer': '4CDD22BD27A3F82C',
  'st.hp_furnace': '43F6CE2A12F5A32E',
  'st.hp_pressing': '47A1BA4A279A06BC',
  'st.hp_alloy': '46DAB55063840987',
  'st.rock_crusher': '480F11E0954F0A6F',
  'st.hp_rock_crusher': '441979A2D72D8E71',
  'st.liquid_boiler': '40B9805D8A7CC0DC',
  'st.hp_liquid_boiler': '4B784F425CCCDE99',
  'st.solar_boiler': '41880FA711DA19F3',
  'st.steam_miner': '4B671474D22F2C2C',
  'st.machine_casing': '4528A80C81B07F42',
  'st.steam_buses': '4D8B3EEECF2F622B',
  'st.steam_hatch': '459F604ACB05FC3A',
  'st.steam_grinder': '4316B939E7029BE9',
  'st.steam_oven': '4B890DAAE8305534',
  'st.bronze_valve': '48FD41C05D0DFA3B',
  'st.bronze_tank': '44C010E62EDE95C6',
  'rw.powered_rail': '4D3FA12F677A3CAA',
  'rw.activator_rail': '438379237BBD1C8E',
  'rw.minecart': '4F08F0DDF29D0DCB',
  'rw.hopper_cart': '4DCB92D7E0888CDD',
  'rw.furnace_cart': '42CE517687CC7D0B',
  'rw.loading': '43F02175C28B021E',
  'rw.speed': '40882AE67A07FFA1',
  'rw.five_runs': '4B8B1F76052AE628',
  'rw.received_crates': '4259E19CA93C83F9',
  'rw.fasteners': '43C008033A8744D6',
  'rw.spare_axles': '4107731AC90734AC',
  'rw.relays': '4DCF275829C4CB08',
  'rw.crates': '4C5CAFC68DCF6CF6',
  'rw.detectors': '4FA94841498F3AB6',
  'rw.reseal': '44AC556C0FEF64D9',
  'rw.mainline': '49260F4D0DF66739',
  'gx.analyzer': '4ECB098CD34D7604',
  'gx.scoop': '4AA42FF1611C0F0A',
  'gx.pruner': '48945DB0F90A741A',
  'gx.blank_module': '4960DC1208E5FB0A',
  'gx.ev_apiary': '42897ECA46994F06',
  'gx.iv_apiary': '4FAA5A57393B99C5',
  'gx.luv_apiary': '4B0468FF8840E577',
  'gx.zpm_apiary': '4E1A4A6BB02D5B9B',
  'gx.uv_apiary': '49B18001EA68F1DF',
  'gx.tin_comb': '49F7D70C7CD6B276',
  'gx.gold_comb': '4A3D59801DBB160F',
  'gx.rubber_comb': '4FAC322F8793AD2A',
  'gx.lubricant_comb': '44B7DDD3D7E4BEAA',
  'gx.stainless_comb': '45D1039691205437',
  'gx.platinum_comb': '4DC44EF02F225FF7',
  'gx.ptfe_comb': '4395DA1352CA2C66',
  'gx.silicone_comb': '4C39369F2FDB29C5',
  'po.phase_interlock': '44F68FC9710765C2',
  'po.wetware_computers': '4344D64BD434DDCE',
  'po.uv_sensors': '4782DF93323FF270',
  'po.p2p': '48BD6C7135E01E0C',
  'po.uv_hatches_16a': '42C16C97114CFA6D',
  'po.silicone': '479E43049FF6BF5E',
  'po.diesel': '445F40C1635D0100',
  'po.warm_return': '426FE6E3527E7A6C',
  'po.neutronium_melt': '4D9AF3C6D5E5F875',
  'pr.electrolyte': '49AE3E097AFA92C9',
  'pr.spent': '4A6DDD8D69D6BEAA',
  'pr.permeate': '465105930D3DA20B',
  'pr.brine': '4D7D1F104355C609',
  'pr.depleted_brine': '4D0BE360F0A20FF3',
  'pr.recovered_acid': '49E83E4666B67E05',
  'pr.recovered_electrolyte': '498CE7CE3C957706',
  'pr.ex_providers': '441FD85555933B4F',
  'pr.fluid_regulators': '494A22530CC3DDC9',
  'pr.closed_loop': '494F608026C7C33A',
  'pd.engineering': '4C1FEAA31A0F24DB',
  'pd.kanthal': '4C98B4506819633E',
  'pd.tritanium': '479A50986633E38F',
  'pd.pumps': '4994A2752D5A700E',
  'pd.switches': '422FA49B1D4A0855',
  'pd.lapotronic': '40DA129D2063E280',
  'pd.second_certificate': '43CAA631BECE64BC',
  'pd.three_sites': '447D76314BC7CF3C',
  'contract.start.flint': '48C6FE61C6F95F7A',
  'contract.start.wheat': '4ED6F9C286B2F8C2',
  'contract.start.copper': '41C87B9A6C124E68',
  'contract.steam.resin': '4D76A3FF463D3835',
  'contract.steam.coke': '412623654887BA5A',
  'contract.steam.steel': '4CD0F3DE32352B2C',
  'contract.lv.resistor': '4260A154EC4B685B',
  'contract.lv.fine_copper': '41FAD1D0D2C44151',
  'contract.lv.treated_wood': '49AC3DDC9BA0B94E',
  'contract.mv.compressed_iron': '40ED93070ABDC61F',
  'contract.mv.copper_cable': '4E2DE3E196288705',
  'contract.mv.stainless': '4F5198D5B5781766',
  'contract.hv_foundry.gold_cable': '4B5BB1DD766A7421',
  'contract.hv_foundry.chorus': '45A7C0F27C6E282B',
  'contract.hv_foundry.micro_assembly': '485EFF87C4E5B5B5',
  'contract.ev_power.titanium': '4EE2CBFFCB03FE17',
  'contract.ev_power.aluminium_wire': '4DA5606B2A0977A1',
  'contract.ev_power.plascrete': '4A7B6A8C49C54E21',
  'contract.iv_power.tungsten': '4CA452CDF3D71856',
  'contract.iv_power.platinum': '460AC340649F2296',
  'contract.iv_power.tungsten_cable': '4AAE274A3424CA64',
  'contract.luv_power.hssg': '49DCD867B61580FD',
  'contract.luv_power.niobium_cable': '46F8F68EC66F37F3',
  'contract.luv_power.molybdenum': '42830EC785F3BD9B',
  'contract.zpm_power.europium': '4BD55F7BCF0EABE0',
  'contract.zpm_power.vanadium_gallium': '4B445C36350EE16B',
  'contract.zpm_power.americium': '40AB7AE66D31F68B',
  'contract.uv_power.tritanium': '416F3DDF5922030F',
  'contract.uv_power.ybco_wire': '4A69245E243AD81F',
  'contract.uv_power.americium_plate': '4AD3C0C4D20F60D5',
  'contract.post_uv_operations.neutronium_ingot': '42E4CDC9D624AD0C',
  'contract.post_uv_operations.naquadah': '488D33379A2A2C52',
  'contract.post_uv_operations.quantum_link': '4670D8B8566BBB9D',
  'contract.uhv_frontier.europium_cable': '41122904ABC53306'
}
// IDS-END

// ---------------------------------------------------------------------------------------------
// Content. Task shorthand: 'mod:item*count', 'dim:<dimension>', 'struct:<structure>',
// 'fluid:<fluid>*amount', 'check'. Dependencies: 16-hex ids of existing quests or '@slug'.
// q(slug, ruTitle, enTitle, tasks, deps, ruText, enText, options)
// options: req (not optional), base (token base), pay (fixed reward), repeat (seconds), consume
// ---------------------------------------------------------------------------------------------
const q = (slug, ru, en, tasks, deps, ruText, enText, o = {}) => ({ slug, ru, en, tasks: [].concat(tasks), deps, ruText, enText, o })

const newChapters = [
  { slug: 'chapter.nether_end', filename: 'nether_end', group: MAIN, icon: 'gtceu:gregsingularity_nether_transit_seal',
    ru: 'Нижний мир и Энд', en: 'The Nether and the End' },
  { slug: 'chapter.uhv', filename: 'uhv_frontier', group: MAIN, icon: 'gtceu:uhv_machine_hull',
    ru: 'Рубеж UHV', en: 'The UHV frontier' },
  { slug: 'chapter.challenges', filename: 'factory_challenges', group: SIDE, icon: 'gtceu:steel_block',
    ru: 'Испытания завода', en: 'Factory challenges' }
]
const chapterOrder = ['start', 'masonry', 'steam', 'lv', 'mv', 'me_network', 'nether_end', 'hv_foundry', 'ev_power',
  'iv_power', 'luv_power', 'zpm_power', 'uv_power', 'final_operation', 'post_uv_operations', 'post_uv_reclamation',
  'post_uv_distribution', 'uhv_frontier', 'woodworking', 'drawers', 'forestry', 'gregcrops', 'railway', 'gtxfa',
  'factory_challenges', 'factory_shop']

// ---- 1. Nether and End --------------------------------------------------------------------
const MV_SEAL = '43AFB808F798CD31', MV_ASSEMBLER = '481EFC0EEFC2DEF6', HV_ASSEMBLER = '42E99CE4711A8261'
const netherEnd = [
  q('ne.portal_frame', 'Рама портала', 'Portal frame', ['minecraft:obsidian*10', 'minecraft:flint_and_steel'], [MV_SEAL],
    'Обсидиан добывают алмазной киркой или получают, заливая лаву водой. На раму 4×5 без углов уходит десять блоков. Огниво здесь собирают из кремня, железной пластины, шарнира и обвязки.',
    'Mine obsidian with a diamond pickaxe or make it by pouring water over lava. A 4×5 frame without corners takes ten blocks. Here the flint and steel is made from flint, an iron plate, a hinge and a tool binding.', { req: true, base: 8 }),
  q('ne.enter', 'Первый шаг в Нижний мир', 'First step into the Nether', 'dim:minecraft:the_nether', ['@ne.portal_frame', MV_SEAL],
    'Держи печать перехода в инвентаре, без неё портал тебя не пропустит. Сразу запиши координаты обоих порталов: обратный портал часто появляется не там, где ждёшь.',
    'Keep the transit seal in your inventory, or the portal will not let you through. Write down the coordinates of both portals right away: the return portal often appears somewhere unexpected.', { req: true, base: 8 }),
  q('ne.netherrack', 'Адский камень про запас', 'A netherrack reserve', 'minecraft:netherrack*64', ['@ne.enter'],
    'Адский камень идёт на сырец незерского кирпича: смеситель берёт четыре блока на партию вместе с раствором, крошкой и шамотом.',
    'Netherrack feeds the nether brick blanks: the mixer takes four blocks per batch together with mortar, grit and fireclay.', { base: 8 }),
  q('ne.quartz', 'Кварц Нижнего мира', 'Nether quartz', 'minecraft:quartz*16', ['@ne.enter'],
    'Кварцевая руда встречается в адском камне почти везде. Кристаллы пригодятся для кварцевых блоков и электроники.',
    'Quartz ore is scattered through netherrack almost everywhere. The crystals go into quartz blocks and electronics.', { base: 8 }),
  q('ne.glowstone_dust', 'Светокаменная пыль', 'Glowstone dust', 'minecraft:glowstone_dust*16', ['@ne.enter'],
    'Светокамень свисает гроздьями с потолка пещер. Разбитый блок рассыпается в пыль, а собрать блок обратно можно только в сборщике.',
    'Glowstone hangs in clusters from cave ceilings. A broken block turns into dust, and only an assembler can pack it back into a block.', { base: 8 }),
  q('ne.soul_sand', 'Песок душ', 'Soul sand', 'minecraft:soul_sand*16', ['@ne.enter'],
    'По песку душ идёшь медленно, поэтому сразу клади поверх настил. На нём растёт адский нарост.',
    'Soul sand slows you down, so lay a walkway over it. Nether wart grows on it.', { base: 8 }),
  q('ne.fortress', 'Крепость Нижнего мира', 'Nether fortress', 'struct:minecraft:fortress', ['@ne.enter'],
    'Ищи постройки из тёмного кирпича. Крепости тянутся цепочкой вдоль одной оси, поэтому иди прямо, а не кругами. Внутри ифриты и скелеты-иссушители, бери броню и еду.',
    'Look for dark brick buildings. Fortresses stretch in chains along one axis, so walk in a straight line instead of circling. Blazes and wither skeletons live inside, so bring armour and food.', { req: true, base: 8 }),
  q('ne.blaze_rods', 'Стержни ифрита', 'Blaze rods', 'minecraft:blaze_rod*6', ['@ne.fortress'],
    'Ифриты появляются у своих спаунеров в крепости. Стержни уходят на порошок ифрита, варочную стойку и стержни Энда.',
    'Blazes spawn around their spawners inside the fortress. The rods go into blaze powder, the brewing stand and end rods.', { req: true, base: 8 }),
  q('ne.nether_wart', 'Адский нарост', 'Nether wart', 'minecraft:nether_wart*8', ['@ne.fortress'],
    'Нарост растёт на песке душ у лестниц крепости. Посади его на базе: он нужен для красного кирпича и зелий.',
    'Wart grows on soul sand next to fortress staircases. Plant some at home: you need it for red bricks and potions.', { base: 8 }),
  q('ne.wither_skull', 'Череп скелета-иссушителя', 'Wither skeleton skull', 'minecraft:wither_skeleton_skull', ['@ne.fortress'],
    'Редкий трофей со скелетов-иссушителей. Меч с добычей заметно повышает шанс выпадения.',
    'A rare drop from wither skeletons. A sword with Looting raises the chance noticeably.', { base: 8 }),
  q('ne.bastion', 'Руины бастиона', 'Bastion remnant', 'struct:minecraft:bastion_remnant', ['@ne.enter'],
    'Бастионы охраняют пиглины. Надень хотя бы один золотой предмет брони и не открывай сундуки у них на глазах.',
    'Piglins guard bastions. Wear at least one piece of gold armour and do not open chests while they are watching.', { base: 8 }),
  q('ne.ancient_debris', 'Древние обломки', 'Ancient debris', 'minecraft:ancient_debris*4', ['@ne.enter'],
    'Обломки лежат глубоко, на высоте 8-22, и не горят в лаве. Термальная центрифуга HV превращает их в незеритовый лом.',
    'Debris sits deep, at heights 8 to 22, and does not burn in lava. The HV thermal centrifuge turns it into netherite scrap.', { base: 8 }),
  q('ne.ghast_tear', 'Слёзы гаста', 'Ghast tears', 'minecraft:ghast_tear*2', ['@ne.enter'],
    'Гаст роняет слезу при гибели. Сбивай его над твёрдой землёй, иначе добыча упадёт в лаву. Слёзы нужны для кристалла Энда.',
    'A ghast drops a tear when it dies. Bring it down over solid ground or the drop falls into lava. Tears go into the end crystal.', { base: 8 }),
  q('ne.blaze_powder', 'Порошок ифрита', 'Blaze powder', 'minecraft:blaze_powder*8', ['@ne.blaze_rods', MV_ASSEMBLER],
    'Ручной размол отключён. Сборщик мелет два стержня с огнеупорным вкладышем, двумя сетками и уплотнением на 250 мБ дистиллята и выдаёт два порошка.',
    'Hand grinding is disabled. The assembler mills two rods with a refractory liner, two strainer meshes and a seal on 250 mB of distilled water and returns two powder.', { req: true, base: 8 }),
  q('ne.magma_cream', 'Магмовый крем', 'Magma cream', 'minecraft:magma_cream*4', ['@ne.blaze_powder', '4D5546CBC26CE3AD'],
    'Смеситель соединяет порошок ифрита, слизь и базальтовую крошку на 250 мБ смазки.',
    'The mixer combines blaze powder, a slimeball and basalt grit on 250 mB of lubricant.', { base: 8 }),
  q('ne.magma_block', 'Блоки магмы', 'Magma blocks', 'minecraft:magma_block*4', ['@ne.magma_cream'],
    'Четыре порции крема дают два блока. Блок магмы под водой тянет пузырьковый столб вниз: так делают быстрый спуск.',
    'Four magma cream make two blocks. A magma block under water pulls a bubble column down, which makes a quick way down.', { base: 8 }),
  q('ne.nether_bricks', 'Кладка из незерского кирпича', 'Nether brick masonry', 'minecraft:nether_bricks*8', ['4663CFAD31238D28'],
    'Обожжённый кирпич собирают в блоки только в сборщике: четыре кирпича, раствор, вкладыш, уплотнение и 300 мБ дистиллята дают два блока.',
    'Fired bricks become blocks only in the assembler: four bricks, mortar, a liner, a seal and 300 mB of distilled water make two blocks.', { base: 8 }),
  q('ne.red_bricks', 'Красный незерский кирпич', 'Red nether bricks', 'minecraft:red_nether_bricks*4', ['@ne.nether_bricks', '@ne.nether_wart'],
    'К двум блокам кирпича добавь четыре нароста, раствор, вкладыш и уплотнение. Красная кладка хорошо выделяет печные участки.',
    'Add four nether wart, mortar, a liner and a seal to two brick blocks. Red masonry marks furnace areas nicely.', { base: 8 }),
  q('ne.polished_basalt', 'Полированный базальт', 'Polished basalt', 'minecraft:polished_basalt*8', ['4A31155422E4216D'],
    'Сборщик шлифует четыре блока базальта абразивной пастой и крошкой на 300 мБ смазки.',
    'The assembler polishes four basalt blocks with abrasive paste and grit on 300 mB of lubricant.', { base: 8 }),
  q('ne.smooth_basalt', 'Гладкий базальт', 'Smooth basalt', 'minecraft:smooth_basalt*8', ['@ne.polished_basalt'],
    'Обожги полированный базальт в печи. Гладкие блоки годятся для пола полевой станции.',
    'Fire polished basalt in a furnace. Smooth blocks make a good floor for a field station.', { base: 8 }),
  q('ne.glowstone', 'Светокамень в блоках', 'Glowstone blocks', 'minecraft:glowstone*4', ['@ne.glowstone_dust', MV_ASSEMBLER],
    'Шесть порций пыли, вкладыш, два стекла и два уплотнения дают один блок. Светокамень освещает станцию без факелов.',
    'Six dust, a liner, two glass panes and two seals make one block. Glowstone lights a station without torches.', { base: 8 }),
  q('ne.quartz_block', 'Кварцевые блоки', 'Quartz blocks', 'minecraft:quartz_block*4', ['@ne.quartz', MV_ASSEMBLER],
    'Шесть кристаллов прессуются с абразивной пастой и раствором. Обожжённый блок становится гладким кварцем.',
    'Six crystals are pressed with abrasive paste and mortar. A fired block turns into smooth quartz.', { base: 8 }),
  q('ne.soul_torch', 'Факелы душ', 'Soul torches', 'minecraft:soul_torch*8', ['@ne.enter', MV_ASSEMBLER],
    'Нужна почва душ из долины душ: сборщик берёт две палки, две почвы, два древесных угля, крошку и раствор и выдаёт два факела.',
    'You need soul soil from a soul sand valley: the assembler takes two sticks, two soul soil, two charcoal, grit and mortar and returns two torches.', { base: 8 }),
  q('ne.soul_lantern', 'Фонари душ', 'Soul lanterns', 'minecraft:soul_lantern*2', ['@ne.soul_torch'],
    'Фонарь собирают на верстаке из факела душ, стекла, заклёпок, листа нержавейки и вкладыша.',
    'The lantern is crafted from a soul torch, glass panes, rivets, a stainless steel plate and a liner.', { base: 8 }),
  q('ne.brewing', 'Варочная стойка', 'Brewing stand', 'minecraft:brewing_stand', ['@ne.blaze_rods', MV_ASSEMBLER],
    'Сборщик ставит стойку из стержня ифрита, листов нержавейки, стеклянных трубок, уплотнений и бронзовой трубы. Зелье огнестойкости сильно облегчает работу у лавы.',
    'The assembler builds the stand from a blaze rod, stainless steel plates, glass tubes, seals and a bronze pipe. A fire resistance potion makes work near lava much easier.', { base: 8 }),
  q('ne.netherite_armor', 'Незеритовый нагрудник', 'Netherite chestplate', 'minecraft:netherite_chestplate', ['48799B9670405915'],
    'На кузнечном столе соедини алмазный нагрудник, шаблон улучшения и незеритовую вставку. Незеритовая броня не горит в лаве.',
    'At the smithing table combine a diamond chestplate, an upgrade template and a netherite upgrade charge. Netherite armour does not burn in lava.', { base: 10 }),
  q('ne.respawn_anchor', 'Якорь возрождения', 'Respawn anchor', 'minecraft:respawn_anchor', ['4E5A6C2B09825088', '@ne.glowstone', HV_ASSEMBLER],
    'Сборщик HV собирает якорь из плачущего обсидиана, светокамня, дугогасителя и схемы HV. Заряженный якорь держит точку возрождения в Нижнем мире.',
    'The HV assembler builds the anchor from crying obsidian, glowstone, an arc shield and an HV circuit. A charged anchor keeps your spawn point in the Nether.', { base: 10 }),
  q('ne.lodestone', 'Магнетит', 'Lodestone', 'minecraft:lodestone', ['473EB814EAC6AD53', '440E8E81A8CE044C', HV_ASSEMBLER],
    'Магнетит требует незеритовый слиток и сигнальное реле. Компас, привязанный к нему, показывает путь к порталу даже из другого измерения.',
    'The lodestone needs a netherite ingot and a signal relay. A compass bound to it points the way back even from another dimension.', { base: 10 }),
  q('ne.collector_luv', 'Коллектор Нижнего мира LuV', 'LuV Nether collector', 'gtse:luv_nether_collector', ['42D30129F8AAF7DC', '46246E20CC8ECB99'],
    'Следующая ступень сборщика газов Нижнего мира. Рецепт и список продуктов смотри в JEI, коллектор работает только в Нижнем мире.',
    'The next step of the Nether gas collector. Check JEI for the recipe and outputs; the collector only works in the Nether.', { base: 16 }),
  q('ne.collector_zpm', 'Коллектор Нижнего мира ZPM', 'ZPM Nether collector', 'gtse:zpm_nether_collector', ['@ne.collector_luv', '453BEE93E4E1DC53'],
    'Коллектор ZPM быстрее и тянет больше энергии. Поставь отдельную линию питания до площадки в Нижнем мире.',
    'The ZPM collector is faster and draws more power. Run a dedicated power line to the Nether site.', { base: 18 }),
  q('ne.collector_uv', 'Коллектор Нижнего мира UV', 'UV Nether collector', 'gtse:uv_nether_collector', ['@ne.collector_zpm', '4901380DFC8E746C'],
    'Последний коллектор перед эпохой UHV. Выведи его продукцию в сеть ME через квантовый узел, чтобы не возить газы вручную.',
    'The last collector before the UHV era. Send its output into the ME network through a quantum link instead of hauling gases by hand.', { base: 18 }),
  q('en.stronghold', 'Подземная крепость', 'Stronghold', 'struct:minecraft:stronghold', ['4C160A6823FE5AF0'],
    'Брось око Эндера и иди за ним. Око иногда разбивается, поэтому держи запас. Комната с порталом находится глубоко внутри крепости.',
    'Throw an eye of ender and follow it. Eyes sometimes shatter, so carry spares. The portal room lies deep inside the stronghold.', { req: true, base: 10 }),
  q('en.enter', 'Переход в Энд', 'Into the End', 'dim:minecraft:the_end', ['@en.stronghold', '4D7DA36B68C2978A'],
    'Вставь очи в рамку и прыгни в портал, держа промышленный допуск в инвентаре. Без допуска переход отменится. Возьми блоки для мостов и тыкву от взглядов эндерменов.',
    'Fill the frame with eyes and jump in with the industrial permit in your inventory. Without the permit the jump is cancelled. Bring blocks for bridges and a pumpkin against endermen.', { req: true, base: 10 }),
  q('en.dragon', 'Победа над драконом', 'The dragon is down', 'check', ['@en.enter'],
    'Разбей кристаллы на обсидиановых столбах, иначе дракон будет лечиться, затем добей его. Отметь задание, когда появится портал на внешние острова.',
    'Break the crystals on the obsidian pillars, or the dragon keeps healing, then finish it off. Tick this quest once the gateway to the outer islands appears.', { req: true, base: 10 }),
  q('en.end_city', 'Город Края', 'End city', 'struct:minecraft:end_city', ['@en.dragon'],
    'Брось жемчуг в межпространственный портал и иди к внешним островам. Города стоят на дальних островах, их охраняют шалкеры.',
    'Throw a pearl into the gateway and head for the outer islands. Cities stand on the far islands and shulkers guard them.', { base: 10 }),
  q('en.shulker', 'Панцири шалкеров', 'Shulker shells', 'minecraft:shulker_shell*4', ['@en.end_city'],
    'Шалкеры прячутся в стенах города. Панцири идут на шалкеровые ящики для выездных складов.',
    'Shulkers hide in the city walls. The shells go into shulker boxes for field storage.', { base: 10 }),
  q('en.elytra', 'Элитры', 'Elytra', 'minecraft:elytra', ['@en.end_city'],
    'Элитры висят в рамке на корабле Края рядом с некоторыми городами. С ними перелёт между островами занимает минуты.',
    'Elytra hang in an item frame aboard the end ship near some cities. With them, flying between islands takes minutes.', { base: 10 }),
  q('en.dragon_breath', 'Дыхание дракона', "Dragon's breath", 'minecraft:dragon_breath*4', ['@en.dragon'],
    'Набери облако дыхания в пустые бутылки, пока дракон атакует. Бутылки нужны для оседающих зелий.',
    'Catch the breath cloud in empty bottles while the dragon attacks. You need the bottles for lingering potions.', { base: 10 }),
  q('en.atmosphere', 'Проба атмосферы Энда', 'End atmosphere sample', 'fluid:kubejs:end_atmosphere*1200', ['45C7FFC31951E37F', '@en.enter'],
    'Газосборник HV с заправленной кассетой работает только в Энде. Один цикл даёт 1200 мБ атмосферы. Принеси пробу в ячейке или бочке.',
    'The HV gas collector with a charged cassette only works in the End. One cycle gives 1200 mB of atmosphere. Bring the sample in a cell or a drum.', { req: true, base: 10 }),
  q('en.shield_gas', 'Запас защитного газа', 'Shield gas reserve', 'fluid:kubejs:vacuum_shield_gas*4000', ['@en.atmosphere', '4CA60CD39F173263'],
    'Центрифуга делит 1200 мБ атмосферы на 800 мБ защитного газа и 400 мБ аргона. Этот газ берут почти все рецепты Энда, поэтому держи запас на пять циклов.',
    'The centrifuge splits 1200 mB of atmosphere into 800 mB of shield gas and 400 mB of argon. Almost every End recipe uses this gas, so keep five cycles in stock.', { base: 10 }),
  q('en.purpur_pillar', 'Пурпурные колонны', 'Purpur pillars', 'minecraft:purpur_pillar*4', ['4AF95301B33E7AC3'],
    'Колонны формуются в сборщике из трёх пурпурных блоков с вакуумной плиткой, прокладками, крепежом и рамой на смазке.',
    'Pillars are formed in the assembler from three purpur blocks with vacuum tiles, gaskets, rail fasteners and a frame on lubricant.', { base: 12 })
]

// ---- 2. UHV frontier -------------------------------------------------------------------------
const uhv = [
  q('uhv.casing', 'Корпус машины UHV', 'UHV machine casing', 'gtceu:uhv_machine_casing', ['4510292E9BD7DD32', '4179AC4C8C3CCB3A'],
    'Восемь нейтрониевых листов в сборщике дают один корпус. Нейтроний выходит только из кольца Mk III, поэтому держи его в постоянной работе.',
    'Eight neutronium plates in an assembler make one casing. Neutronium only comes from the Mk III ring, so keep it running at all times.', { req: true }),
  q('uhv.europium_cable', 'Европиевый кабель', 'Europium cable', 'gtceu:europium_single_cable*8', ['4C2FC9A3DA5CA973', '4516AE2C2E7E4DCE'],
    'Европиевый провод покрывают резиной в сборщике. Такой кабель держит напряжение UHV, 2 097 152 EU/t на ампер.',
    'Europium wire is coated with rubber in the assembler. The cable carries UHV voltage, 2,097,152 EU/t per amp.', { req: true }),
  q('uhv.hull', 'Оболочка машины UHV', 'UHV machine hull', 'gtceu:uhv_machine_hull', ['@uhv.casing', '@uhv.europium_cable'],
    'Сборщик обвязывает корпус двумя кабелями и заливает 288 мБ полибензимидазола. Оболочка лежит в основе всех узлов UHV.',
    'The assembler wraps the casing with two cables and 288 mB of polybenzimidazole. Every UHV part starts from this hull.', { req: true }),
  q('uhv.buses', 'Предметные шины UHV', 'UHV item buses', ['gtceu:uhv_input_bus', 'gtceu:uhv_output_bus'], ['@uhv.hull'],
    'Шины проще всего собрать на верстаке из оболочки и суперсундука MV. Они понадобятся многоблокам, которые перейдут на питание UHV.',
    'The easiest buses come from the crafting grid: a hull and an MV super chest. Multiblocks moving to UHV power will need them.'),
  q('uhv.hatches', 'Жидкостные люки UHV', 'UHV fluid hatches', ['gtceu:uhv_input_hatch', 'gtceu:uhv_output_hatch'], ['@uhv.hull'],
    'Люки UHV вмещают больше жидкости, чем люки UV. Рецепт смотри в JEI.',
    'UHV hatches hold more fluid than UV ones. Check JEI for the recipe.'),
  q('uhv.tritanium_frame', 'Тритановые рамы', 'Tritanium frames', 'gtceu:tritanium_frame*2', ['4376C65E9E3405F6', '4516AE2C2E7E4DCE'],
    'Рамы из тритания держат мейнфрейм Wetware. Каждый мейнфрейм забирает две рамы.',
    'Tritanium frames carry the wetware mainframe. Each mainframe takes two frames.', { req: true }),
  q('uhv.mainframe', 'Мейнфрейм Wetware', 'Wetware mainframe', 'gtceu:wetware_processor_mainframe', ['@uhv.tritanium_frame', '4F2B4853CEB587CE'],
    'Схема уровня UHV собирается на сборочной линии: две рамы, два компьютера Wetware, продвинутые SMD-детали, фольга ПБИ и память. Рецепт идёт на 300 000 EU/t.',
    'The UHV-tier circuit is built on the assembly line: two frames, two wetware computers, advanced SMD parts, PBI foil and RAM. The recipe runs at 300,000 EU/t.', { req: true }),
  q('uhv.uhpic_wafer', 'Пластины UHPIC', 'UHPIC wafers', 'gtceu:uhpic_wafer*2', ['4901380DFC8E746C', '4516AE2C2E7E4DCE'],
    'Химический реактор легирует пластину HPIC восемью порциями фосфида индия-галлия и 576 мБ наквада.',
    'A chemical reactor dopes an HPIC wafer with eight indium gallium phosphide dust and 576 mB of naquadah.', { req: true }),
  q('uhv.uhpic_chip', 'Чипы UHPIC', 'UHPIC chips', 'gtceu:uhpic_chip*4', ['@uhv.uhpic_wafer'],
    'Резак делит пластину на два чипа. С дистиллированной водой рез быстрее, чем с обычной, а со смазкой быстрее всего.',
    'The cutter splits a wafer into two chips. Distilled water cuts faster than plain water, and lubricant is the fastest.', { req: true }),
  q('uhv.rtan_ingot', 'Сверхпроводник RTAN', 'RTAN superconductor', 'gtceu:ruthenium_trinium_americium_neutronate_ingot*4', ['46081DC0A0269044', '4D7636099EBCEBE8', '4516AE2C2E7E4DCE'],
    'Сплав рутения, триния, америция и нейтрония плавят в доменном сплавителе на 122 880 EU/t. Горячий слиток охлаждают в вакуумной морозилке жидким гелием.',
    'The ruthenium, trinium, americium and neutronium alloy melts in the alloy blast smelter at 122,880 EU/t. Cool the hot ingot with liquid helium in a vacuum freezer.', { req: true }),
  q('uhv.rtan_wire', 'Двойной провод RTAN', 'RTAN double wire', 'gtceu:ruthenium_trinium_americium_neutronate_double_wire*4', ['@uhv.rtan_ingot'],
    'Протяни слитки в провод и скрути двойные жилы. Каждая энергошина UHV берёт две.',
    'Draw the ingots into wire and twist double wires. Each UHV energy hatch takes two.', { req: true }),
  q('uhv.sodium_potassium', 'Натрий-калиевый теплоноситель', 'Sodium-potassium coolant', 'fluid:gtceu:sodium_potassium*12000', ['4901380DFC8E746C', '4516AE2C2E7E4DCE'],
    'Сплав натрия и калия готовят в смесителе. Одна энергошина UHV забирает 12 000 мБ, принеси всё в одной ёмкости.',
    'Sodium and potassium are mixed into the alloy in a mixer. One UHV energy hatch uses 12,000 mB, so bring it all in one container.', { req: true }),
  q('uhv.energy_hatch', 'Энергошина UHV', 'UHV energy hatch', 'gtceu:uhv_energy_input_hatch', ['@uhv.hull', '@uhv.mainframe', '@uhv.uhpic_chip', '@uhv.rtan_wire', '@uhv.sodium_potassium'],
    'Рецепт на сборочной линии требует 1 966 080 EU/t, это уже уровень UHV. Подключи линию через многоамперные энергошины UV на 16 А: их суммарной мощности хватает на рецепт следующего уровня.',
    'The assembly line recipe needs 1,966,080 EU/t, which is UHV tier. Feed the line through 16A UV energy hatches: their combined power is enough for a recipe one tier up.', { req: true }),
  q('uhv.dynamo', 'Динамо-шина UHV', 'UHV dynamo hatch', 'gtceu:uhv_energy_output_hatch', ['@uhv.energy_hatch'],
    'Динамо-шина собирается по тому же рецепту, что и энергошина, только с европиевыми пружинами. Ставь её на генераторы, которые должны отдавать ток UHV.',
    'The dynamo hatch uses the same recipe as the energy hatch, with europium springs instead of cable. Put it on generators that should output UHV power.'),
  q('uhv.euro_quad', 'Четверной европиевый провод', 'Quadruple europium wire', 'gtceu:europium_quadruple_wire*16', ['@uhv.europium_cable'],
    'Четверные жилы нужны для буферов, зарядников и шин на 4 А. Отложи запас заранее.',
    'Quadruple wire goes into buffers, chargers and 4A hatches. Put some aside ahead of time.'),
  q('uhv.hatch_4a', 'Энергошина UHV на 4 А', '4A UHV energy hatch', 'gtceu:uhv_energy_input_hatch_4a', ['@uhv.energy_hatch', '@uhv.euro_quad'],
    'Сборщик добавляет к обычной энергошине два четверных провода и два нейтрониевых листа. Шина на 4 А позволяет многоблоку брать рецепты уровнем выше.',
    'The assembler adds two quadruple wires and two neutronium plates to a regular hatch. A 4A hatch lets a multiblock run recipes one tier higher.'),
  q('uhv.buffer', 'Аккумуляторный буфер UHV', 'UHV battery buffer', 'gtceu:uhv_battery_buffer_4x', ['@uhv.hull', '@uhv.euro_quad'],
    'Буфер на четыре аккумулятора сглаживает провалы питания у энергошин UHV.',
    'A four-slot buffer smooths out power dips at the UHV energy hatches.'),
  q('uhv.charger', 'Зарядник UHV', 'UHV charger', 'gtceu:uhv_charger_4x', ['@uhv.buffer'],
    'Зарядник UHV заряжает инструменты и аккумуляторы любого уровня, включая абсолютный аккумулятор.',
    'The UHV charger tops up tools and batteries of any tier, including the ultimate battery.'),
  q('uhv.energy_cluster', 'Энергетические кластеры', 'Energy clusters', 'gtceu:energy_cluster*4', ['4606B1FE80456B80', '4516AE2C2E7E4DCE'],
    'Кластеры собирают на сборочной линии из энергетических модулей. Для абсолютного аккумулятора нужно 16 штук, начни с четырёх.',
    'Clusters are built on the assembly line from energy modules. The ultimate battery needs 16; start with four.', { req: true }),
  q('uhv.ultimate_battery', 'Абсолютный аккумулятор', 'Ultimate battery', 'gtceu:max_battery', ['@uhv.mainframe', '@uhv.energy_cluster', '@uhv.uhpic_wafer', '42C4313CCF7D49AA'],
    'Сборочная линия расходует 16 двойных листов дармштадтия, четыре мейнфрейма, 16 кластеров, четыре генератора поля UV, 128 пластин UHPIC и продвинутые SMD-детали.',
    'The assembly line consumes 16 double darmstadtium plates, four mainframes, 16 clusters, four UV field generators, 128 UHPIC wafers and advanced SMD parts.', { req: true }),
  q('uhv.quantum_chest', 'Квантовый сундук UHV', 'UHV quantum chest', 'gtceu:uhv_quantum_chest', ['@uhv.hull', '@uhv.mainframe'],
    'Квантовый сундук UHV хранит огромный запас одного предмета. Удобно для нейтрония и руды с внешних площадок.',
    'The UHV quantum chest stores a huge amount of a single item. Handy for neutronium and ore from remote sites.'),
  q('uhv.quantum_tank', 'Квантовый бак UHV', 'UHV quantum tank', 'gtceu:uhv_quantum_tank', ['@uhv.quantum_chest'],
    'Бак той же ступени для одной жидкости. Подойдёт для гелия и теплоносителей.',
    'A tank of the same tier for a single fluid. Good for helium and coolants.'),
  q('uhv.hermetic', 'Герметичный корпус UHV', 'UHV hermetic casing', 'gtceu:uhv_hermetic_casing', ['@uhv.casing'],
    'Нейтрониевые листы вокруг большой дюраниевой трубы. Корпус нужен для квантовых баков старших ступеней.',
    'Neutronium plates around a large duranium pipe. The casing goes into high-tier quantum tanks.'),
  q('uhv.first_machine', 'Многоблок на шине UHV', 'A multiblock on UHV power', 'check', ['@uhv.energy_hatch', '@uhv.buffer'],
    'Поставь энергошину UHV на многоблок, например на сборочную линию, и запитай её от буфера UHV. Отметь задание, когда машина начнёт рецепт без многоамперных шин UV.',
    'Fit a UHV energy hatch to a multiblock, for example the assembly line, and power it from a UHV buffer. Tick this quest when the machine starts a recipe without the multi-amp UV hatches.', { req: true })
]

// ---- 3. Factory challenges -------------------------------------------------------------------
const challenge = (slug, ru, en, task, dep, pay, ruText, enText) => q(slug, ru, en, task, [dep], ruText, enText, { pay })
const challenges = [
  challenge('ch.bronze', 'Бронзовый резерв', 'Bronze reserve', 'gtceu:bronze_block*256', '466EAC305CCCFB8C', 3,
    '256 блоков бронзы, это 2304 слитка. Наладь поток меди и олова так, чтобы склад рос без ручной плавки.',
    '256 bronze blocks, which is 2,304 ingots. Set up a copper and tin flow so the stock grows without hand smelting.'),
  challenge('ch.steel', 'Склад на 10 000 слитков стали', 'A 10,000 ingot steel stockpile', 'gtceu:steel_block*1112', '447264D8CEBC96B0', 6,
    '1112 блоков стали, это 10 008 слитков, и все они должны быть в инвентаре одновременно: 18 стаков. Без нескольких электрических домен с автоматической подачей угля и кислорода цель займёт недели.',
    '1,112 steel blocks, which is 10,008 ingots, all in your inventory at once: 18 stacks. Without several electric blast furnaces with automatic coal and oxygen feed this takes weeks.'),
  challenge('ch.lv_circuits', 'Тираж схем LV', 'An LV circuit run', 'gtceu:basic_electronic_circuit*256', '44D80DFD13198B25', 5,
    'Собери 256 схем LV. Посчитай узкое место: обычно это резисторы или платы.',
    'Gather 256 LV circuits. Find your bottleneck first: it is usually resistors or boards.'),
  q('ch.lv_unattended', 'Смена без оператора', 'A shift without an operator', 'check', ['@ch.lv_circuits'],
    'Собери линию, которая сама делает схемы LV от плат до пайки. Отметь задание, когда она отработает 30 минут подряд, а ты ни разу не подложишь сырьё вручную.',
    'Build a line that makes LV circuits on its own, from boards to soldering. Tick this quest once it runs for 30 minutes straight without you feeding it by hand.', { pay: 5 }),
  challenge('ch.aluminium', 'Алюминиевый склад', 'Aluminium stockpile', 'gtceu:aluminium_block*256', '4B622C2218B38406', 6,
    '256 блоков алюминия, это 2304 слитка. Каждая болванка проходит через домну и охлаждение, так что держи обе стадии загруженными.',
    '256 aluminium blocks, which is 2,304 ingots. Every ingot passes through the blast furnace and the cooling step, so keep both stages busy.'),
  challenge('ch.mv_circuits', 'Тираж схем MV', 'An MV circuit run', 'gtceu:good_electronic_circuit*256', '4303A0AC3F43FE45', 6,
    '256 схем MV. Хороший повод вынести платы, диоды и пайку на отдельные станки.',
    '256 MV circuits. A good reason to give boards, diodes and soldering their own machines.'),
  challenge('ch.lubricant', 'Цистерна смазки', 'A lubricant tanker', 'fluid:gtceu:lubricant*64000', '4833917F67B76DD6', 6,
    'Принеси 64 000 мБ смазки в ёмкостях. Смазку берут резаки, сборщики и многие рецепты завода, запас никогда не лишний.',
    'Bring 64,000 mB of lubricant in containers. Cutters, assemblers and many factory recipes use it, so a reserve always helps.'),
  q('ch.me_autocraft', 'Автокрафт одной командой', 'Autocrafting in one order', 'check', ['4738AF5459EBADE5', '48CCA83C2E554367'],
    'Закажи в терминале ME 64 схемы MV одним заказом и не вмешивайся. Отметь задание, когда партия целиком придёт в сеть: значит, все шаблоны и поставщики настроены верно.',
    'Order 64 MV circuits in the ME terminal in one go and do not intervene. Tick this quest once the whole batch arrives: that means every pattern and provider is set up correctly.', { pay: 6 }),
  challenge('ch.stainless', 'Нержавеющий резерв', 'Stainless steel reserve', 'gtceu:stainless_steel_block*256', '44167261FEBDFC99', 8,
    '256 блоков нержавейки. Хром, никель и марганец придётся добывать в промышленных объёмах.',
    '256 stainless steel blocks. Chrome, nickel and manganese will have to come in at industrial volume.'),
  challenge('ch.hv_circuits', 'Тираж схем HV', 'An HV circuit run', 'gtceu:advanced_integrated_circuit*128', '4DE113F0F32CD880', 8,
    '128 схем HV. Для такого тиража уже нужна чистая комната или хотя бы отдельная линия микросхем.',
    '128 HV circuits. A run this big already needs a cleanroom, or at least a dedicated chip line.'),
  challenge('ch.titanium', 'Титановый склад', 'Titanium stockpile', 'gtceu:titanium_block*128', '477F03487DCAB625', 10,
    '128 блоков титана, это 1152 слитка. Каждая партия проходит вакуумную морозилку, поставь две.',
    '128 titanium blocks, which is 1,152 ingots. Every batch goes through the vacuum freezer, so build two.'),
  challenge('ch.nano', 'Тираж нанопроцессоров', 'A nanoprocessor run', 'gtceu:nano_processor*64', '479F6CE80CFFD460', 10,
    '64 нанопроцессора. Проверь, хватает ли углеродных нанотрубок и SMD-деталей на весь тираж.',
    '64 nanoprocessors. Check that carbon nanotubes and SMD parts last the whole run.'),
  challenge('ch.tungstensteel', 'Склад вольфрамовой стали', 'Tungstensteel stockpile', 'gtceu:tungsten_steel_block*64', '4C4F332D5A35474D', 12,
    '64 блока вольфрамовой стали. Вольфрам после закалки идёт медленно, поэтому автоматизируй выщелачивание.',
    '64 tungstensteel blocks. Tungsten after quenching is slow, so automate the leaching.'),
  challenge('ch.quantum', 'Тираж квантовых процессоров', 'A quantum processor run', 'gtceu:quantum_processor*64', '4224978F74A8FEF9', 12,
    '64 квантовых процессора. Узкое место обычно в квантовых звёздах и QBit-чипах.',
    '64 quantum processors. The bottleneck is usually quantum stars and QBit chips.'),
  challenge('ch.crystal', 'Тираж кристаллических процессоров', 'A crystal processor run', 'gtceu:crystal_processor*32', '46246E20CC8ECB99', 14,
    '32 кристаллических процессора. Держи автоклавы с кристаллами под постоянной загрузкой.',
    '32 crystal processors. Keep the crystal autoclaves loaded at all times.'),
  challenge('ch.wetware', 'Тираж процессоров Wetware', 'A wetware processor run', 'gtceu:wetware_processor*32', '4073F21350281B05', 16,
    '32 процессора Wetware. Стерильная среда и стволовые клетки должны поступать без перерывов.',
    '32 wetware processors. Sterile medium and stem cells must flow without gaps.'),
  challenge('ch.neutronium', 'Нейтрониевый склад', 'Neutronium stockpile', 'gtceu:neutronium_block*64', '4D7636099EBCEBE8', 18,
    '64 блока нейтрония, это 576 слитков. Кольцо Mk III должно работать без остановок много часов.',
    '64 neutronium blocks, which is 576 ingots. The Mk III ring has to run for many hours without stopping.'),
  q('ch.power_day', 'Сутки без отключений', 'A day without blackouts', 'check', ['4901380DFC8E746C'],
    'Оставь завод под нагрузкой на один игровой день. Если за это время ни одна машина не встала из-за нехватки энергии, отметь задание.',
    'Leave the factory under load for one in-game day. If no machine stalled for lack of power in that time, tick this quest.', { pay: 12 })
]

// ---- 4. Supply contracts ---------------------------------------------------------------------
// [chapter, slugTail, item, count, pay, ruName, enName, extra deps]
const contractRows = [
  ['start', 'flint', 'minecraft:flint', 32, 3, 'кремень', 'flint'],
  ['start', 'wheat', 'minecraft:wheat', 48, 3, 'пшеница', 'wheat'],
  ['start', 'copper', 'minecraft:copper_ingot', 24, 4, 'медные слитки', 'copper ingots'],
  ['steam', 'resin', 'gtceu:sticky_resin', 16, 5, 'липкая смола', 'sticky resin'],
  ['steam', 'coke', 'gtceu:coke_gem', 32, 5, 'кокс', 'coke'],
  ['steam', 'steel', 'gtceu:steel_ingot', 16, 6, 'сталь', 'steel'],
  ['lv', 'resistor', 'gtceu:resistor', 32, 7, 'резисторы', 'resistors'],
  ['lv', 'fine_copper', 'gtceu:fine_copper_wire', 64, 7, 'тонкий медный провод', 'fine copper wire'],
  ['lv', 'treated_wood', 'gtceu:treated_wood_planks', 48, 7, 'пропитанные доски', 'treated planks'],
  ['mv', 'compressed_iron', 'pneumaticcraft:ingot_iron_compressed', 32, 9, 'прессованное железо', 'compressed iron'],
  ['mv', 'copper_cable', 'gtceu:copper_double_cable', 16, 9, 'двойной медный кабель', 'double copper cable'],
  ['mv', 'stainless', 'gtceu:stainless_steel_ingot', 16, 10, 'нержавеющая сталь', 'stainless steel'],
  ['hv_foundry', 'gold_cable', 'gtceu:gold_double_cable', 16, 12, 'двойной золотой кабель', 'double gold cable'],
  ['hv_foundry', 'chorus', 'minecraft:popped_chorus_fruit', 32, 12, 'сушёный хорус', 'popped chorus fruit'],
  ['hv_foundry', 'micro_assembly', 'gtceu:micro_processor_assembly', 4, 14, 'узлы микропроцессоров', 'microprocessor assemblies'],
  ['ev_power', 'titanium', 'gtceu:titanium_ingot', 32, 15, 'титан', 'titanium'],
  ['ev_power', 'aluminium_wire', 'gtceu:aluminium_double_wire', 32, 15, 'двойной алюминиевый провод', 'double aluminium wire'],
  ['ev_power', 'plascrete', 'gtceu:plascrete', 32, 15, 'пластикрит', 'plascrete'],
  ['iv_power', 'tungsten', 'gtceu:tungsten_plate', 16, 18, 'вольфрамовые листы', 'tungsten plates'],
  ['iv_power', 'platinum', 'gtceu:platinum_plate', 16, 18, 'платиновые листы', 'platinum plates'],
  ['iv_power', 'tungsten_cable', 'gtceu:tungsten_single_cable', 32, 18, 'вольфрамовый кабель', 'tungsten cable'],
  ['luv_power', 'hssg', 'gtceu:hssg_plate', 16, 21, 'листы HSS-G', 'HSS-G plates'],
  ['luv_power', 'niobium_cable', 'gtceu:niobium_titanium_single_cable', 32, 21, 'ниобий-титановый кабель', 'niobium-titanium cable'],
  ['luv_power', 'molybdenum', 'gtceu:molybdenum_dust', 32, 21, 'молибденовая пыль', 'molybdenum dust'],
  ['zpm_power', 'europium', 'gtceu:europium_plate', 8, 24, 'европиевые листы', 'europium plates'],
  ['zpm_power', 'vanadium_gallium', 'gtceu:vanadium_gallium_single_wire', 32, 24, 'ванадий-галлиевый провод', 'vanadium-gallium wire'],
  ['zpm_power', 'americium', 'gtceu:americium_ingot', 8, 25, 'америций', 'americium'],
  ['uv_power', 'tritanium', 'gtceu:tritanium_plate', 16, 27, 'тритановые листы', 'tritanium plates'],
  ['uv_power', 'ybco_wire', 'gtceu:yttrium_barium_cuprate_single_wire', 32, 27, 'купратный провод', 'cuprate wire'],
  ['uv_power', 'americium_plate', 'gtceu:americium_plate', 8, 27, 'америциевые листы', 'americium plates'],
  ['post_uv_operations', 'neutronium_ingot', 'gtceu:neutronium_ingot', 16, 30, 'нейтрониевые слитки', 'neutronium ingots'],
  ['post_uv_operations', 'naquadah', 'gtceu:enriched_naquadah_dust', 16, 30, 'обогащённый наквадах', 'enriched naquadah'],
  ['post_uv_operations', 'quantum_link', 'ae2:quantum_link', 4, 32, 'квантовые узлы', 'quantum links'],
  ['uhv_frontier', 'europium_cable', 'gtceu:europium_single_cable', 32, 33, 'европиевый кабель', 'europium cable', ['@uhv.hull', SHOP_COUNTER]]
]
const contracts = contractRows.map(([chapter, tail, item, count, pay, ruName, enName, deps]) => ({
  chapter,
  quest: q('contract.' + chapter + '.' + tail, 'Заказ снабжения: ' + ruName, 'Supply order: ' + enName,
    item + '*' + count, deps ?? 'CONTRACT',
    'Сдай партию через книгу заданий. Заказчик забирает материалы и платит ' + pay + ' жет. Повторный заказ откроется через 5 минут.',
    'Hand in the batch through the quest book. The client takes the materials and pays ' + pay + ' tokens. The order comes back after 5 minutes.',
    { pay, repeat: 300, consume: true, team: true })
}))

// ---- 5a. Steam ------------------------------------------------------------------------------
const LV_ASM = '4FCC63C022147426', LV_CIRCUIT = '457A8FB6C61306B0', STEEL_PLATES = '4D7A8F4C50733F4A', STEEL_FRAME = '42FC2F9C0CA18C8C'
const steam = [
  q('st.wood_valve', 'Клапаны деревянного бака', 'Wooden tank valves', 'gtceu:wooden_tank_valve*2', ['444055F8AB6BDA34', '4950A05DC49E2608'],
    'Клапан собирают на верстаке из досок, столярной вязки, двух бронзовых труб и герметичного стыка. Через клапан бак принимает и отдаёт воду.',
    'Craft the valve from planks, a wooden joint, two bronze pipes and a sealed joint. The tank takes and gives water through the valve.'),
  q('st.wood_tank', 'Многоблочный деревянный бак', 'Wooden multiblock tank', 'gtceu:wooden_multiblock_tank', ['@st.wood_valve'],
    'Контроллер бака делают из бочки, двух клапанов и вязки. Бак 3×3×3 хранит запас воды на всю котельную, форму проверь в JEI.',
    'The tank controller is made from a drum, two valves and joints. A 3×3×3 tank holds water for the whole boiler room; check the shape in JEI.'),
  q('st.brick_casing', 'Кирпичный паровой корпус', 'Bronze brick casing', 'gtceu:bronze_brick_casing*4', ['489F63BB524E3929'],
    'Бронзовый корпус в обкладке из кирпича и бронзовых пластин даёт два кирпичных корпуса. Из них потом делают корпуса паровых многоблоков.',
    'A bronze casing wrapped in bricks and bronze plates makes two brick casings. They later become steam multiblock casings.'),
  q('st.pipe_casing', 'Трубный корпус', 'Bronze pipe casing', 'gtceu:bronze_pipe_casing*4', ['489F63BB524E3929', '49CE3A195951A7A9'],
    'Бронзовый корпус, пластины, две трубы и две штампованные заготовки дают два трубных корпуса. Они нужны паровой дробилке и паровой печи.',
    'A bronze casing, plates, two pipes and two stamped blanks make two pipe casings. The steam grinder and steam oven need them.'),
  q('st.bronze_frame', 'Бронзовые рамы', 'Bronze frames', 'gtceu:bronze_frame*4', ['489F63BB524E3929'],
    'Восемь бронзовых прутков и ключ дают две рамы. Рамы держат шестерни в коробке передач.',
    'Eight bronze rods and a wrench make two frames. Frames hold the gears inside a gearbox.'),
  q('st.bronze_gear', 'Бронзовые шестерни', 'Bronze gears', 'gtceu:bronze_gear*2', ['44E8E284B41365EF'],
    'Шестерню собирают ключом из четырёх прутков и четырёх пластин. Пластины быстрее всего гнать через паровой молот.',
    'A gear is crafted with a wrench from four rods and four plates. The steam forge hammer is the fastest source of plates.'),
  q('st.small_gear', 'Малые бронзовые шестерни', 'Small bronze gears', 'gtceu:small_bronze_gear*4', ['@st.bronze_gear'],
    'Малую шестерню вырезают из прутка и пластины молотом и кусачками. Они уходят на первые моторы и насосы.',
    'A small gear is cut from a rod and a plate with a hammer and wire cutters. They go into the first motors and pumps.'),
  q('st.gearbox', 'Бронзовая коробка передач', 'Bronze gearbox casing', 'gtceu:bronze_gearbox*2', ['@st.bronze_frame', '@st.bronze_gear'],
    'Четыре пластины, две шестерни и рама дают два корпуса коробки передач. Ими облицовывают тяжёлые многоблоки.',
    'Four plates, two gears and a frame make two gearbox casings. They line heavy multiblocks.'),
  q('st.bronze_crate', 'Бронзовый ящик', 'Bronze crate', 'gtceu:bronze_crate', ['489F63BB524E3929'],
    'Ящик из длинных бронзовых прутков и пластин хранит больше, чем сундук, и сохраняет содержимое при разборке.',
    'A crate of long bronze rods and plates holds more than a chest and keeps its contents when broken.'),
  q('st.wood_crate', 'Деревянный ящик', 'Wooden crate', 'gtceu:wood_crate', ['444055F8AB6BDA34'],
    'Доски и четыре железных винта, собранные пилой, дают ящик для руды у паровой линии.',
    'Planks and four iron screws put together with a saw make a crate for ore next to the steam line.'),
  q('st.coke_block', 'Блоки кокса', 'Coke blocks', 'gtceu:coke_block*4', ['4362DEF98D611195'],
    'Девять кусков кокса упаковываются в блок. Блоки компактно хранят топливо для котлов и домны.',
    'Nine pieces of coke pack into a block. Blocks store fuel for boilers and the blast furnace compactly.'),
  q('st.steel_stock', 'Запас первой стали', 'First steel stock', 'gtceu:steel_ingot*16', ['42D1A0C15E16EC1D'],
    'Шестнадцать слитков из домны на коксе. Сталь понадобится на рамы, листы и первые станки LV.',
    'Sixteen ingots from the coke blast furnace. You will need the steel for frames, plates and the first LV machines.'),
  q('st.fuel_feed', 'Топливо без рук', 'Hands-free fuel', 'check', ['466EAC305CCCFB8C'],
    'Подведи к котлу подачу топлива: сундук с углём над котлом и воронка, или предметная труба от склада. Отметь задание, когда котёл час работает без ручной загрузки.',
    'Feed the boiler automatically: a chest of coal and a hopper above it, or an item pipe from storage. Tick this quest once the boiler runs for an hour without hand loading.'),
  q('st.dry_boiler', 'Правило сухого котла', 'The dry boiler rule', 'check', ['466EAC305CCCFB8C', '44111D64293C0FEA'],
    'Котёл GregTech взрывается, если подать воду в раскалённый пустой котёл. Сначала налей воду, потом разжигай. Если вода кончилась, дай котлу остыть. Прочитай и отметь задание.',
    'A GregTech boiler explodes if water hits it while it is hot and empty. Fill it with water first, then light it. If the water ran out, let it cool down. Read this and tick the quest.'),
  q('st.steel_firebox', 'Стальная топка', 'Steel firebox casing', 'gtceu:steel_firebox_casing*2', ['4FC4C7F5CC813B3A', LV_ASM, STEEL_PLATES],
    'Сборщик LV обшивает бронзовую топку четырьмя стальными листами, рамой, футеровкой и заклёпками. Из одной топки выходит две стальные.',
    'The LV assembler clads a bronze firebox with four steel plates, a frame, linings and rivets. One firebox becomes two steel ones.'),
  q('st.hp_boiler', 'Котёл высокого давления', 'High pressure boiler', 'gtceu:hp_steam_solid_boiler', ['@st.steel_firebox', STEEL_FRAME],
    'Котёл высокого давления делают из котла низкого давления, стальной топки, листов и рамы. Пара он даёт заметно больше.',
    'The high pressure boiler is built from a low pressure boiler, a steel firebox, plates and a frame. It produces noticeably more steam.'),
  q('st.hp_macerator', 'Дробилка высокого давления', 'High pressure macerator', 'gtceu:hp_steam_macerator', ['@st.hp_boiler', '4EF35DA6AEE11365'],
    'Старая дробилка, бегун, стальные листы и рама. Машины высокого давления работают быстрее, но пара берут вдвое больше.',
    'The old macerator, a grinding runner, steel plates and a frame. High pressure machines are faster but use twice the steam.'),
  q('st.hp_hammer', 'Молот высокого давления', 'High pressure forge hammer', 'gtceu:hp_steam_forge_hammer', ['@st.hp_boiler', '44E8E284B41365EF'],
    'Паровой молот с ковочной подкладкой и стальной обшивкой. Подходит для серийной ковки пластин.',
    'A steam hammer with a forging saddle and steel cladding. Good for serial plate forging.'),
  q('st.hp_furnace', 'Печь высокого давления', 'High pressure furnace', 'gtceu:hp_steam_furnace', ['@st.hp_boiler', '4CCC011C50940C3E'],
    'Паровая печь, обожжённая футеровка, стальные листы и рама. Её потом встраивают в паровую печь-многоблок.',
    'A steam furnace, a fired lining, steel plates and a frame. It later goes into the steam oven multiblock.'),
  q('st.hp_pressing', 'Компрессор и экстрактор высокого давления', 'High pressure compressor and extractor', ['gtceu:hp_steam_compressor', 'gtceu:hp_steam_extractor'], ['@st.hp_boiler', '45BDF33A1B33E59F', '4D80CF78A8709C72'],
    'Компрессору нужна ковочная подкладка, экстрактору цилиндр ручного насоса. Остальная обвязка у обоих одинаковая.',
    'The compressor needs a forging saddle, the extractor a hand pump barrel. The rest of the cladding is the same for both.'),
  q('st.hp_alloy', 'Сплавная печь высокого давления', 'High pressure alloy smelter', 'gtceu:hp_steam_alloy_smelter', ['@st.hp_boiler', '40B38C87F17348FB'],
    'Сплавная печь с обожжённым тиглем и стальной обшивкой. Бронза и красный сплав пойдут быстрее.',
    'An alloy smelter with a fired crucible and steel cladding. Bronze and red alloy will come faster.'),
  q('st.rock_crusher', 'Паровой камнедробитель', 'Steam rock crusher', 'gtceu:lp_steam_rock_crusher', ['4EF35DA6AEE11365', '44E8E284B41365EF', LV_ASM, LV_CIRCUIT],
    'Сборщик LV объединяет паровой молот и дробилку с втулками, пластинами и схемой. Дробитель делает камень из воды и лавы рядом с ним.',
    'The LV assembler joins a steam hammer and a macerator with bushings, plates and a circuit. The crusher makes stone from water and lava placed next to it.'),
  q('st.hp_rock_crusher', 'Камнедробитель высокого давления', 'High pressure rock crusher', 'gtceu:hp_steam_rock_crusher', ['@st.rock_crusher', '@st.hp_boiler'],
    'Камнедробитель с железной киркой и стальной обшивкой выдаёт камень быстрее.',
    'The rock crusher with an iron pickaxe and steel cladding makes stone faster.'),
  q('st.liquid_boiler', 'Жидкотопливный котёл', 'Liquid fuel boiler', 'gtceu:lp_steam_liquid_boiler', ['466EAC305CCCFB8C', '43EB83B93075B898', LV_ASM, LV_CIRCUIT, '46894CF1BA803E52'],
    'Котёл на жидком топливе собирают из твердотопливного котла, бронзовой бочки, цилиндра насоса и схемы. Креозот из коксовой печи годится в топливо.',
    'The liquid boiler is built from a solid boiler, a bronze drum, a pump barrel and a circuit. Creosote from the coke oven works as fuel.'),
  q('st.hp_liquid_boiler', 'Жидкотопливный котёл высокого давления', 'High pressure liquid boiler', 'gtceu:hp_steam_liquid_boiler', ['@st.liquid_boiler', '@st.hp_boiler', '44514C253BD1B916'],
    'Старшему жидкотопливному котлу нужен электрический насос LV вместо ручного цилиндра.',
    'The bigger liquid boiler needs an LV electric pump instead of the hand pump barrel.'),
  q('st.solar_boiler', 'Солнечный котёл', 'Solar boiler', 'gtceu:lp_steam_solar_boiler', ['466EAC305CCCFB8C', '42CA8D93FB0AC26C', LV_ASM],
    'Котёл со стеклом, медными листами и контактами греется от солнца. Топлива не нужно, но ночью он стоит.',
    'A boiler with glass, copper plates and contacts heats up in sunlight. It needs no fuel but stops at night.'),
  q('st.steam_miner', 'Паровой бур', 'Steam miner', 'gtceu:lp_steam_miner', ['4EF35DA6AEE11365', '443D03067A820986', LV_ASM],
    'Бур собирают из дробилки, двух железных кирок, втулок, моторов LV и схемы. Он копает руду под собой по квадрату.',
    'The miner is built from a macerator, two iron pickaxes, bushings, LV motors and a circuit. It digs ore in a square below itself.'),
  q('st.machine_casing', 'Корпуса паровых многоблоков', 'Steam machine casings', 'gtceu:steam_machine_casing*8', ['@st.brick_casing', LV_ASM, LV_CIRCUIT],
    'Кирпичный корпус, четыре штампованные заготовки, стыки, трубы и схема дают два корпуса. На паровую дробилку и печь нужно много.',
    'A brick casing, four stamped blanks, joints, pipes and a circuit make two casings. The steam grinder and oven need plenty.'),
  q('st.steam_buses', 'Паровые шины', 'Steam buses', ['gtceu:steam_input_bus', 'gtceu:steam_output_bus'], ['@st.machine_casing', '44514C253BD1B916'],
    'Входная шина делается с воронкой, выходная с сундуком, обе с конвейером LV. Через них многоблок принимает и отдаёт предметы.',
    'The input bus uses a hopper, the output bus a chest, both with an LV conveyor. The multiblock takes and returns items through them.'),
  q('st.steam_hatch', 'Паровой люк', 'Steam input hatch', 'gtceu:steam_input_hatch', ['@st.machine_casing', '43EB83B93075B898'],
    'Люк подаёт пар в многоблок. Собирают его из корпуса, бронзовой бочки, цилиндра насоса и труб.',
    'The hatch feeds steam into the multiblock. It is built from a casing, a bronze drum, a pump barrel and pipes.'),
  q('st.steam_grinder', 'Паровая дробильная установка', 'Steam grinder', 'gtceu:steam_grinder', ['@st.hp_macerator', '@st.machine_casing', '@st.pipe_casing'],
    'Многоблок дробит по восемь предметов сразу. Контроллер собирают из дробилки высокого давления, корпусов, бегунов и схем. Форму проверь в JEI.',
    'The multiblock grinds eight items at once. The controller uses a high pressure macerator, casings, runners and circuits. Check the shape in JEI.'),
  q('st.steam_oven', 'Паровая печь-многоблок', 'Steam oven', 'gtceu:steam_oven', ['@st.hp_furnace', '@st.machine_casing', '@st.pipe_casing'],
    'Печь плавит восемь предметов за цикл. Контроллер требует печь высокого давления, топки и трубные корпуса.',
    'The oven smelts eight items per cycle. The controller needs a high pressure furnace, fireboxes and pipe casings.'),
  q('st.bronze_valve', 'Бронзовый клапан бака', 'Bronze tank valve', 'gtceu:bronze_tank_valve', ['@st.wood_valve', LV_ASM],
    'Сборщик LV переделывает деревянный клапан в бронзовый с цилиндром насоса и стыками.',
    'The LV assembler turns a wooden valve into a bronze one with a pump barrel and joints.'),
  q('st.bronze_tank', 'Бронзовый многоблочный бак', 'Bronze multiblock tank', 'gtceu:bronze_multiblock_tank', ['@st.wood_tank', '@st.bronze_valve'],
    'Деревянный бак, две бронзовые бочки, корпуса и бронзовый клапан. Бронзовый бак вмещает намного больше деревянного.',
    'A wooden tank, two bronze drums, casings and a bronze valve. The bronze tank holds far more than the wooden one.')
]

// ---- 5b. Railway (side chapter) --------------------------------------------------------------
const railway = [
  q('rw.powered_rail', 'Ускоряющие рельсы', 'Powered rails', 'minecraft:powered_rail*8', ['40D0767422E1249C', '440E8E81A8CE044C'],
    'Сборщик делает четыре ускоряющих рельса из четырёх обычных, сигнального реле, золотого кабеля, креплений и шпал. Ставь их через каждые 30 блоков пути.',
    'The assembler makes four powered rails from four rails, a signal relay, gold cable, fasteners and sleepers. Place one every 30 blocks of track.'),
  q('rw.activator_rail', 'Активирующие рельсы', 'Activator rails', 'minecraft:activator_rail*4', ['40D0767422E1249C', '440E8E81A8CE044C'],
    'Вместо золотого кабеля здесь контакт выключателя HV. Активирующий рельс разгружает вагонетку с воронкой.',
    'This one uses an HV switch contact instead of gold cable. An activator rail controls a hopper minecart.'),
  q('rw.minecart', 'Пустая вагонетка', 'Empty minecart', 'minecraft:minecart', ['4D60D05BAF857AC3', '4E0D45706FC6A121'],
    'Ходовая рама, две оси, стальные листы, крепления и рамы. Из пустой вагонетки собирают все остальные.',
    'A traction housing, two axles, steel plates, fasteners and frames. Every other cart starts from an empty one.'),
  q('rw.hopper_cart', 'Вагонетка с воронкой', 'Hopper minecart', 'minecraft:hopper_minecart', ['@rw.minecart'],
    'Вагонетка с воронкой сама забирает груз с рельса. Удобна для разгрузки на станции.',
    'A hopper minecart picks up cargo from the track by itself. Handy for unloading at a station.'),
  q('rw.furnace_cart', 'Самоходная вагонетка', 'Furnace minecart', 'minecraft:furnace_minecart', ['@rw.minecart'],
    'Вагонетка с печью толкает состав на угле. Подходит для участков без ускоряющих рельсов.',
    'A furnace minecart pushes a train on coal. Good for sections without powered rails.'),
  q('rw.loading', 'Погрузочная станция', 'Loading station', 'check', ['4AB148067459DFF0', '@rw.hopper_cart'],
    'Поставь сундук с воронкой над рельсом-датчиком и загрузи вагонетку без рук. Отметь задание, когда восемь ящиков сами окажутся в вагонетке.',
    'Put a chest and a hopper over a detector rail and load the cart hands-free. Tick this quest once eight crates end up in the cart on their own.'),
  q('rw.speed', 'Разгон состава', 'Getting up to speed', 'check', ['@rw.powered_rail'],
    'Проложи участок, где вагонетка держит полную скорость: ускоряющий рельс под сигналом каждые 30 блоков на ровном пути и чаще на подъёме. Отметь задание после пробного рейса.',
    'Lay a section where the cart keeps full speed: a powered rail with a signal every 30 blocks on flat track and more often on slopes. Tick this quest after a test run.'),
  q('rw.five_runs', 'Пять доставок', 'Five deliveries', 'gtceu:gregsingularity_rail_delivery_receipt*5', ['42383999A08CB602'],
    'Квитанция выдаётся, только если станция приёма стоит не ближе 192 блоков от станции отправки. Собери пять квитанций.',
    'A receipt is only issued if the receiving station is at least 192 blocks from the sending one. Collect five receipts.'),
  q('rw.received_crates', 'Принятые огнеупоры', 'Received refractories', 'gtceu:gregsingularity_received_refractory_crate*16', ['4D7BEFD3CE932B12'],
    'Каждый принятый рейс возвращает восемь проверенных ящиков. Два рейса закрывают задание.',
    'Every accepted run returns eight inspected crates. Two runs complete this quest.'),
  q('rw.fasteners', 'Крепления на ремонт пути', 'Fasteners for track repair', 'gtceu:gregsingularity_rail_fastener*32', ['4E0D45706FC6A121', '474063D887DA246B'],
    'Формовочный пресс с формой пластины выбивает восемь креплений из одной заготовки. Держи запас для новых участков.',
    'A forming press with a plate mold stamps eight fasteners from one blank. Keep a stock for new sections.'),
  q('rw.spare_axles', 'Запасные оси', 'Spare axles', 'gtceu:gregsingularity_balanced_rail_axle*4', ['4D06EB526892D424', '4D60D05BAF857AC3'],
    'Токарный станок выверяет ось из заготовки. Каждая новая вагонетка забирает две оси и ходовую раму с ещё двумя.',
    'The lathe balances an axle from a blank. Every new minecart takes two axles plus a traction housing with two more.'),
  q('rw.relays', 'Реле для сигнализации', 'Relays for signalling', 'gtceu:gregsingularity_signal_relay*4', ['440E8E81A8CE044C', '4B68CC0CBE01C563'],
    'Реле нужно для каждой партии датчиков, ускоряющих и активирующих рельсов.',
    'A relay goes into every batch of detector, powered and activator rails.'),
  q('rw.crates', 'Ящики на два рейса', 'Crates for two runs', 'gtceu:gregsingularity_sealed_refractory_crate*16', ['42F104BD2B146A1C'],
    'Сборщик упаковывает четыре ящика за цикл. На рейс нужно ровно восемь ящиков, лишние в вагонетке ничего не дают.',
    'The assembler packs four crates per cycle. A run needs exactly eight crates; extra ones in the cart do nothing.'),
  q('rw.detectors', 'Датчики на разъезде', 'Detectors at the siding', 'minecraft:detector_rail*8', ['4B68CC0CBE01C563', '4A99438279F57B3D'],
    'Отправка и приёмка идут через рельс-датчик. Поставь по датчику на каждую станцию разъезда.',
    'Dispatch and acceptance both go through a detector rail. Put one at every station on the siding.'),
  q('rw.reseal', 'Перепечатка накладной', 'Resealing a waybill', 'check', ['4EF12C9F608B9D9F'],
    'Если груз отправлен по ошибке, встань на тот же рельс-датчик, присядь и щёлкни накладной: владелец может опечатать вагонетку заново. Попробуй и отметь задание.',
    'If a load went out by mistake, stand at the same detector rail, sneak and use the waybill: the owner can reseal the cart. Try it and tick this quest.'),
  q('rw.mainline', 'Рельсы на магистраль', 'Rails for the main line', 'minecraft:rail*128', ['4A99438279F57B3D'],
    'Для магистрали между двумя станциями в 192 блока нужно не меньше двух стаков рельсов.',
    'A main line between two stations 192 blocks apart takes at least two stacks of rails.')
]

// ---- 5c. GTXFA -------------------------------------------------------------------------------
const HV_APIARY = '4EBD51C539ECCCBC'
const gtxfa = [
  q('gx.analyzer', 'Электрический анализатор пчёл', 'Electric bee analyzer', 'gtxfa:electric_bee_analyzer', [HV_APIARY],
    'Анализатор работает от сети и не тратит мёд. Им удобно проверять матки перед пересадкой в пасеку.',
    'The analyzer runs on power and uses no honey. Use it to check queens before moving them into an apiary.'),
  q('gx.scoop', 'Электрический сачок', 'Electric scoop', 'gtxfa:electric_scoop', [HV_APIARY],
    'Сачок на аккумуляторе ловит пчёл из ульев без поломок инструмента.',
    'A battery-powered scoop catches bees from hives without wearing out a tool.'),
  q('gx.pruner', 'Электрический секатор', 'Electric pruner', 'gtxfa:electric_pruner', [HV_APIARY],
    'Секатор собирает листву и опылённые саженцы с деревьев.',
    'The pruner collects leaves and pollinated saplings from trees.'),
  q('gx.blank_module', 'Пустые модули', 'Blank modules', 'gtxfa:blank_module*2', [HV_APIARY],
    'Пустой модуль служит основой цветочного модуля. Остальные модули в этой версии пасека не читает, их рецепты отключены.',
    'A blank module is the base of the flower module. The apiary ignores the other modules in this version, so their recipes are disabled.'),
  q('gx.ev_apiary', 'Электрическая пасека EV', 'EV electric apiary', 'gtxfa:ev_electric_apiary', [HV_APIARY, '463599FF8883FD0D'],
    'Пасека EV быстрее и держит больше продукции. Сборщику нужен протокол приёмки EV как оснастка.',
    'The EV apiary is faster and holds more output. The assembler needs the EV acceptance report as a tool.'),
  q('gx.iv_apiary', 'Электрическая пасека IV', 'IV electric apiary', 'gtxfa:iv_electric_apiary', ['@gx.ev_apiary', '4C4F332D5A35474D'],
    'Следующая ступень пасеки. Для неё нужен протокол приёмки сети IV.',
    'The next apiary tier. It needs the IV network acceptance report.'),
  q('gx.luv_apiary', 'Электрическая пасека LuV', 'LuV electric apiary', 'gtxfa:luv_electric_apiary', ['@gx.iv_apiary', '46246E20CC8ECB99'],
    'Пасека LuV понадобится для плутониевой и наквадаховой семей.',
    'You will want the LuV apiary for the plutonium and naquadah families.'),
  q('gx.zpm_apiary', 'Электрическая пасека ZPM', 'ZPM electric apiary', 'gtxfa:zpm_electric_apiary', ['@gx.luv_apiary', '453BEE93E4E1DC53'],
    'Пасека ZPM работает с сотами наквадахового сплава.',
    'The ZPM apiary handles naquadah alloy combs.'),
  q('gx.uv_apiary', 'Электрическая пасека UV', 'UV electric apiary', 'gtxfa:uv_electric_apiary', ['@gx.zpm_apiary', '4901380DFC8E746C'],
    'Последняя пасека в линейке. Наквадриевая и нейтрониевая семьи раскрываются на ней полностью.',
    'The last apiary in the line. The naquadria and neutronium families reach full output here.'),
  q('gx.tin_comb', 'Оловянные соты', 'Tin combs', 'gtxfa:tin_comb*4', ['412D7A6751BA858E'],
    'Родителей оловянной семьи ищи в JEI или в анализаторе. Соты перерабатывает центрифуга HV.',
    'Look up the parents of the tin family in JEI or the analyzer. An HV centrifuge processes the combs.'),
  q('gx.gold_comb', 'Золотые соты', 'Gold combs', 'gtxfa:gold_comb*4', ['4BC24368B296BF40'],
    'Золото из сот закрывает нужду в проводке HV без лишних поездок к жилам.',
    'Gold from combs covers HV wiring without extra trips to veins.'),
  q('gx.rubber_comb', 'Резиновые соты', 'Rubber combs', 'gtxfa:rubber_comb*4', ['492CE7EF4E60ADA6'],
    'Резиновая семья даёт сырьё для изоляции кабелей без деревьев.',
    'The rubber family gives cable insulation stock without trees.'),
  q('gx.lubricant_comb', 'Соты со смазкой', 'Lubricant combs', 'gtxfa:lubricant_comb*4', ['4C913228F19FE7CD'],
    'Центрифуга выделяет из сот смазку. Это запасной источник для резаков.',
    'The centrifuge extracts lubricant from these combs. A backup source for cutters.'),
  q('gx.stainless_comb', 'Соты нержавеющей стали', 'Stainless steel combs', 'gtxfa:stainless_steel_comb*4', ['4BC24368B296BF40', '4D12F46313F9CA9B'],
    'Нержавейка из сот снимает часть нагрузки с домны HV.',
    'Stainless steel from combs takes some load off the HV blast furnace.'),
  q('gx.platinum_comb', 'Платиновые соты', 'Platinum combs', 'gtxfa:platinum_comb*4', ['4814C0A694BEBE99'],
    'Платина обрабатывается с протоколом приёмки EV. Она нужна для контактов IV.',
    'Platinum is processed with the EV acceptance report. It goes into IV contacts.'),
  q('gx.ptfe_comb', 'Фторопластовые соты', 'PTFE combs', 'gtxfa:polytetrafluoroethylene_comb*4', ['4D5DF6F670D902DC'],
    'Фторопласт из сот пригодится для прокладок и химических линий.',
    'PTFE from combs is useful for gaskets and chemical lines.'),
  q('gx.silicone_comb', 'Силиконовые соты', 'Silicone rubber combs', 'gtxfa:silicone_rubber_comb*4', ['@gx.rubber_comb', '463599FF8883FD0D'],
    'Силиконовая резина нужна для кабелей старших ступеней и изоляции после UV.',
    'Silicone rubber goes into high-tier cables and post-UV insulation.')
]

// ---- 5d. Post-UV ----------------------------------------------------------------------------
const postOps = [
  q('po.phase_interlock', 'Фазовые блоки для допуска', 'Phase interlocks for the permit', 'gtceu:gregsingularity_uv_phase_interlock*4', ['499605CD3A20FE48', '4DEBFA437B5D0A72'],
    'Цикл разрешения на эксплуатацию забирает четыре фазовых блока. Ещё по четыре уйдёт в протокол нагрузки и в калибровку площадок.',
    'One operations permit cycle takes four phase interlocks. Four more go into the load record and each depot calibration.'),
  q('po.wetware_computers', 'Компьютеры Wetware для протоколов', 'Wetware computers for the records', 'gtceu:wetware_processor_computer*8', ['499605CD3A20FE48', '4F2B4853CEB587CE'],
    'Разрешение берёт четыре компьютера, сертификат ещё четыре. Держи партию заранее.',
    'The permit takes four computers and the certificate four more. Keep a batch ready.'),
  q('po.uv_sensors', 'Датчики UV', 'UV sensors', 'gtceu:uv_sensor*8', ['44AD99FA528522FA'],
    'По четыре датчика уходит на каждый цикл диагностики шин, а распределённая сеть потом попросит ещё больше.',
    'Each bus diagnostic cycle uses four sensors, and the distributed network will ask for many more later.'),
  q('po.p2p', 'Туннели P2P для диагностики', 'P2P tunnels for diagnostics', 'ae2:me_p2p_tunnel*4', ['@po.uv_sensors', '46203DFC1C374FF2'],
    'Диагностика шин встраивает четыре туннеля P2P в блок. Не бери их из рабочей сети.',
    'The bus diagnostic builds four P2P tunnels into each unit. Do not take them from your working network.'),
  q('po.uv_hatches_16a', 'Шины UV на 16 А', '16A UV hatches', ['gtceu:uv_energy_input_hatch_16a*4', 'gtceu:uv_energy_output_hatch_16a*4'], ['42D25FCC04C94E52'],
    'Протокол нагрузки берёт по четыре входные и выходные шины на 16 А. Они же пригодятся линии UHV.',
    'The load record takes four 16A input and four output hatches. The UHV line will need them too.'),
  q('po.silicone', 'Силиконовая резина для изоляции', 'Silicone rubber for insulation', 'fluid:gtceu:silicone_rubber*2304', ['4AF0FB58FB2E1FC9'],
    'Реактор в Нижнем мире берёт 2304 мБ силиконовой резины на цикл изоляции. Привези её в ёмкости заранее.',
    'The Nether reactor takes 2304 mB of silicone rubber per isolation cycle. Bring it over in a container in advance.'),
  q('po.diesel', 'Цетановый дизель для линии', 'Cetane diesel for the line', 'fluid:gtceu:cetane_boosted_diesel*14000', ['44AD99FA528522FA'],
    'Протоколы нагрузки и сверки берут от 12 000 до 14 000 мБ дизеля с цетановой присадкой.',
    'The load and sync records each take 12,000 to 14,000 mB of cetane-boosted diesel.'),
  q('po.warm_return', 'Нагретая обратка', 'Warm coolant return', 'fluid:kubejs:warm_vacuum_coolant*12000', ['4C5A07B2E0D3B508'],
    'Цикл изоляции возвращает 12 000 мБ нагретого теплоносителя. Собери его и отправь обратно в охлаждение, иначе реактор встанет.',
    'An isolation cycle returns 12,000 mB of warm coolant. Collect it and send it back for cooling, or the reactor stalls.'),
  q('po.neutronium_melt', 'Жидкий нейтроний для сертификата', 'Molten neutronium for the certificate', 'fluid:gtceu:neutronium*4320', ['4C51B58FDE2B05CE'],
    'Сертификат работы сети заливает 4320 мБ жидкого нейтрония. Отведи эту часть до разливки в слитки.',
    'The operations certificate pours 4320 mB of molten neutronium. Set it aside before casting into ingots.')
]
const postReclaim = [
  q('pr.electrolyte', 'Свежий электролит', 'Fresh electrolyte', 'fluid:kubejs:reclaim_electrolyte*8000', ['42CCC23524F26DC8'],
    'Смеситель с коллектором выдаёт 8000 мБ свежего электролита из бора, кальция, воды и соляной кислоты.',
    'The mixer with the manifold makes 8000 mB of fresh electrolyte from boron, calcium, water and hydrochloric acid.'),
  q('pr.spent', 'Отработанный электролит', 'Spent electrolyte', 'fluid:kubejs:reclaim_spent_electrolyte*8000', ['4ADD91010E456696'],
    'Травление восьми пластин превращает весь свежий электролит в отработанный. Его ждёт центрифуга.',
    'Etching eight plates turns all the fresh electrolyte into spent electrolyte. The centrifuge is waiting for it.'),
  q('pr.permeate', 'Фильтрат', 'Permeate', 'fluid:kubejs:reclaim_permeate*6000', ['4800A8E899A22526'],
    'Из 8000 мБ отработанного раствора центрифуга выделяет 6000 мБ фильтрата.',
    'From 8000 mB of spent solution the centrifuge separates 6000 mB of permeate.'),
  q('pr.brine', 'Рассол', 'Brine', 'fluid:kubejs:reclaim_brine*2000', ['4800A8E899A22526'],
    'Второй выход центрифуги, 2000 мБ рассола. Держи его в отдельной ёмкости.',
    'The second centrifuge output, 2000 mB of brine. Keep it in its own container.'),
  q('pr.depleted_brine', 'Выработанный рассол', 'Depleted brine', 'fluid:kubejs:reclaim_depleted_brine*1600', ['42052B6DC519BC94'],
    'При отверждении сорбента 2000 мБ рассола превращаются в 1600 мБ выработанного. Не смешивай его с сырым.',
    'Curing the adsorbent turns 2000 mB of brine into 1600 mB of depleted brine. Do not mix it with raw brine.'),
  q('pr.recovered_acid', 'Регенерированная кислота', 'Recovered acid', 'fluid:kubejs:reclaim_recovered_acid*1200', ['44466CAC806A9642'],
    'Электролизёр с солью возвращает 1200 мБ кислоты из выработанного рассола.',
    'The electrolyzer with salt returns 1200 mB of acid from depleted brine.'),
  q('pr.recovered_electrolyte', 'Восстановленный электролит', 'Recovered electrolyte', 'fluid:kubejs:reclaim_recovered_electrolyte*7000', ['43C508CD113D01B5'],
    'Фильтрат, кислота и кассеты дают 7000 мБ восстановленного электролита. Он заменяет свежий почти везде.',
    'Permeate, acid and cassettes make 7000 mB of recovered electrolyte. It replaces fresh electrolyte almost everywhere.'),
  q('pr.ex_providers', 'Расширенные поставщики для коллектора', 'Extended providers for the manifold', 'expatternprovider:ex_pattern_provider*4', ['4970F09FD7718C60', '42CD00781A6927BF'],
    'Корпус коллектора разделения встраивает четыре расширенных поставщика шаблонов.',
    'The separation manifold builds in four extended pattern providers.'),
  q('pr.fluid_regulators', 'Регуляторы жидкости UV', 'UV fluid regulators', 'gtceu:uv_fluid_regulator*8', ['4590A38032E4412F'],
    'Приёмка контура берёт восемь регуляторов. Они точно дозируют четыре жидкости сертификата.',
    'The loop certificate takes eight regulators. They meter the four certificate fluids precisely.'),
  q('pr.closed_loop', 'Замкнутый контур', 'Closed loop', 'check', ['456BA49EB7055C25'],
    'Полировка возвращает 7000 мБ отработанного электролита. Направь его обратно в центрифугу трубой или через ME. Отметь задание, когда контур отработает три цикла без свежего электролита.',
    'Polishing returns 7000 mB of spent electrolyte. Route it back to the centrifuge by pipe or through ME. Tick this quest once the loop runs three cycles without fresh electrolyte.')
]
const postDist = [
  q('pd.engineering', 'Инженерные процессоры для площадок', 'Engineering processors for the depots', 'ae2:engineering_processor*16', ['4C05A8CAEE295D6D'],
    'Каждая товарная серия берёт четыре инженерных процессора, отпечаток нагрузки ещё восемь.',
    'Every feed batch takes four engineering processors, and the load fingerprint eight more.'),
  q('pd.kanthal', 'Кантал для тепловой трассы', 'Kanthal for the heat route', 'gtceu:kanthal_plate*16', ['41A0B6C0D8ED81B3'],
    'Партия Нижнего мира берёт восемь листов кантала. Привези две партии.',
    'A Nether batch takes eight kanthal plates. Bring enough for two.'),
  q('pd.tritanium', 'Тританий для лёгкой трассы', 'Tritanium for the light route', 'gtceu:tritanium_plate*16', ['43FBC9D88B0AD9C9'],
    'Партия Верхнего мира берёт восемь тритановых листов.',
    'An Overworld batch takes eight tritanium plates.'),
  q('pd.pumps', 'Насосы для калибровки', 'Pumps for calibration', 'gtceu:uv_electric_pump*8', ['4EACC7A74AA02254'],
    'Каждая калибровка площадки забирает восемь насосов UV. На три площадки нужно 24.',
    'Each depot calibration takes eight UV pumps. Three depots need 24.'),
  q('pd.switches', 'Сетевые коммутаторы для матрицы', 'Network switches for the matrix', 'gtceu:network_switch*8', ['4D57FD697B514AE9', '465B14C2FEB0C522'],
    'Матрица синхронизации встраивает восемь коммутаторов.',
    'The sync matrix builds in eight network switches.'),
  q('pd.lapotronic', 'Лапотронные аккумуляторы для приёмки', 'Lapotronic batteries for acceptance', 'gtceu:uv_lapotronic_battery*4', ['4CFD0DB3888CA424'],
    'Приёмка распределённого завода берёт четыре лапотронных аккумулятора UV.',
    'The distributed factory certificate takes four UV lapotronic batteries.'),
  q('pd.second_certificate', 'Второй сертификат сети', 'A second network certificate', 'gtceu:gregsingularity_distribution_network_certificate*2', ['4510292E9BD7DD32'],
    'Один цикл приёмки выдаёт два сертификата. Держи оба: один уйдёт в стерильный сборщик ключей, второй в резерв.',
    'One acceptance cycle yields two certificates. Keep both: one goes to the sterile key assembler, the other into reserve.'),
  q('pd.three_sites', 'Три площадки в работе', 'Three sites running', 'check', ['4510292E9BD7DD32'],
    'Запусти товарные серии во всех трёх измерениях одновременно и выведи их в общую сеть ME. Отметь задание, когда все три склада пополняются без твоих поездок.',
    'Run the feed batches in all three dimensions at once and connect them to the shared ME network. Tick this quest when all three stores refill without you travelling.')
]

// ---------------------------------------------------------------------------------------------
const sections = [
  { chapter: 'nether_end', quests: netherEnd, base: 8, layout: 'fresh' },
  { chapter: 'uhv_frontier', quests: uhv, base: 18, layout: 'fresh' },
  { chapter: 'factory_challenges', quests: challenges, base: 5, layout: 'fresh' },
  { chapter: 'steam', quests: steam, base: 4, layout: 'band' },
  { chapter: 'railway', quests: railway, base: 1, layout: 'band' },
  { chapter: 'gtxfa', quests: gtxfa, base: 5, layout: 'band' },
  { chapter: 'post_uv_operations', quests: postOps, base: 18, layout: 'band' },
  { chapter: 'post_uv_reclamation', quests: postReclaim, base: 18, layout: 'band' },
  { chapter: 'post_uv_distribution', quests: postDist, base: 18, layout: 'band' }
]
for (const { chapter, quest } of contracts) {
  let section = sections.find(s => s.chapter === chapter && s.contracts)
  if (!section) sections.push(section = { chapter, quests: [], base: 0, layout: 'near', contracts: true })
  section.quests.push(quest)
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------
function parseSnbt(src) {
  let i = 0
  const BS = String.fromCharCode(92)
  const ws = () => { while (i < src.length && /[\s,]/.test(src[i])) i++ }
  function val() {
    ws()
    const c = src[i]
    if (c === '{') { i++; const o = {}; for (;;) { ws(); if (src[i] === '}') { i++; return o } const k = key(); ws(); if (src[i] !== ':') throw new Error('expected : at ' + i); i++; o[k] = val() } }
    if (c === '[') { i++; const a = []; ws(); if (/[BIL];/.test(src.slice(i, i + 2))) i += 2; for (;;) { ws(); if (src[i] === ']') { i++; return a } a.push(val()) } }
    if (c === '"') { let s = ''; i++; while (src[i] !== '"') { if (src[i] === BS) { i++; s += src[i] === 'n' ? '\n' : src[i] } else s += src[i]; i++ } i++; return s }
    let m = /^-?[0-9.]+(?:[eE][-+]?\d+)?[bBsSlLfFdD]?/.exec(src.slice(i, i + 40))
    if (m) { i += m[0].length; const t = m[0]; return /[bB]$/.test(t) ? Number(t.slice(0, -1)) !== 0 : parseFloat(t) }
    m = /^(true|false)/.exec(src.slice(i, i + 5)); if (m) { i += m[0].length; return m[0] === 'true' }
    throw new Error('bad value at ' + i + ': ' + src.slice(i, i + 30))
  }
  function key() { if (src[i] === '"') return val(); const m = /^[A-Za-z0-9_.+-]+/.exec(src.slice(i, i + 100)); i += m[0].length; return m[0] }
  const v = val(); ws(); if (i < src.length) throw new Error('trailing data at ' + i); return v
}
const subId = (id, tag) => '4' + createHash('sha1').update(id + ':' + tag).digest('hex').slice(0, 15).toUpperCase()
const str = s => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'
const num = n => String(Math.round(n * 1000) / 1000)
function parseTask(spec) {
  if (spec === 'check') return { type: 'checkmark' }
  if (spec.startsWith('dim:')) return { type: 'dimension', dimension: spec.slice(4) }
  if (spec.startsWith('struct:')) return { type: 'structure', structure: spec.slice(7) }
  if (spec.startsWith('fluid:')) { const [fluid, amount] = spec.slice(6).split('*'); return { type: 'fluid', fluid, amount: Number(amount) } }
  const [item, count] = spec.split('*')
  return { type: 'item', item, count: Number(count ?? 1) }
}

// ---------------------------------------------------------------------------------------------
// Ids
// ---------------------------------------------------------------------------------------------
const allSlugs = [...newChapters.map(c => c.slug), ...sections.flatMap(s => s.quests.map(x => x.slug))]
if (new Set(allSlugs).size !== allSlugs.length) throw new Error('Duplicate slug')
const missing = allSlugs.filter(s => !IDS[s])
if (missing.length) {
  if (!args.has('--assign')) throw new Error(missing.length + ' slugs have no id, run with --assign: ' + missing.slice(0, 5).join(', '))
  const used = new Set(Object.values(IDS))
  for (const file of readdirSync(chaptersDir)) for (const m of readFileSync(join(chaptersDir, file), 'utf8').matchAll(/"([0-9A-F]{16})"/g)) used.add(m[1])
  for (const slug of missing) {
    let id
    do { id = '4' + randomBytes(8).toString('hex').slice(0, 15).toUpperCase() } while (used.has(id))
    used.add(id); IDS[slug] = id
  }
  const table = 'const IDS = {\n' + allSlugs.map(s => '  ' + str(s).replace(/"/g, "'") + ": '" + IDS[s] + "'").join(',\n') + '\n}'
  const self = readFileSync(selfPath, 'utf8')
  writeFileSync(selfPath, self.replace(/\/\/ IDS-BEGIN\n[\s\S]*?\n\/\/ IDS-END/, '// IDS-BEGIN\n' + table + '\n// IDS-END'))
  console.log('assigned', missing.length, 'ids; run again without --assign')
  process.exit(0)
}
const ownIds = new Set(sections.flatMap(s => s.quests.map(x => IDS[x.slug])))
const resolve = d => d.startsWith('@') ? (IDS[d.slice(1)] ?? (() => { throw new Error('Unknown slug ' + d) })()) : d

// ---------------------------------------------------------------------------------------------
// Read the book
// ---------------------------------------------------------------------------------------------
const files = {}
for (const file of readdirSync(chaptersDir)) files[file.replace(/\.snbt$/, '')] = readFileSync(join(chaptersDir, file), 'utf8')
const newFiles = new Set(newChapters.map(c => c.filename))

// Remove quest blocks this script owns from existing chapters (leading comma included).
function stripOwn(text) {
  for (const id of ownIds) {
    const start = text.indexOf(',\n    {\n      id: "' + id + '"')
    if (start < 0) continue
    const end = text.indexOf('\n    }', start + 10)
    text = text.slice(0, start) + text.slice(end + 6)
  }
  return text
}
for (const name of Object.keys(files)) if (!newFiles.has(name)) files[name] = stripOwn(files[name])
const parsed = {}
for (const [name, text] of Object.entries(files)) if (!newFiles.has(name)) parsed[name] = parseSnbt(text)
const existing = new Map()
for (const [name, chapter] of Object.entries(parsed)) for (const quest of chapter.quests) existing.set(quest.id, { chapter: name, quest })

// Contract dependencies copy the original supply order of the chapter.
for (const section of sections.filter(s => s.contracts)) {
  const original = parsed[section.chapter]?.quests.find(x => x.can_repeat && /^Заказ снабжения [^:]/.test(x.title))
  for (const quest of section.quests) {
    if (quest.deps !== 'CONTRACT') continue
    if (!original) throw new Error('No supply order in ' + section.chapter)
    quest.deps = original.dependencies
    quest.anchor = { x: original.x, y: original.y }
  }
}

// ---------------------------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------------------------
function layout(section, occupied) {
  const local = new Map(section.quests.map(x => [IDS[x.slug], x]))
  const depth = new Map()
  const depthOf = x => {
    if (depth.has(x.slug)) return depth.get(x.slug)
    depth.set(x.slug, 0)
    const d = Math.max(0, ...x.deps.map(resolve).filter(id => local.has(id)).map(id => depthOf(local.get(id)) + 1))
    depth.set(x.slug, d); return d
  }
  const free = (x, y) => occupied.every(p => Math.hypot(p.x - x, p.y - y) >= 1.6)
  if (section.layout === 'near') {
    for (const quest of section.quests) {
      const a = quest.anchor ?? { x: 0, y: 0 }
      let placed = null
      for (let r = 1.7; !placed; r += 0.6) for (let k = 0; k < 16 && !placed; k++) {
        const x = a.x + r * Math.cos(k * Math.PI / 8), y = a.y + r * Math.sin(k * Math.PI / 8)
        if (free(x, y)) placed = { x, y }
      }
      quest.pos = placed; occupied.push(placed)
    }
    return
  }
  let minX = 0, maxY = -2
  if (section.layout === 'band' && occupied.length) {
    minX = Math.min(...occupied.map(p => p.x)); maxY = Math.max(...occupied.map(p => p.y))
  }
  const columns = new Map()
  for (const quest of section.quests) {
    const d = depthOf(quest)
    if (!columns.has(d)) columns.set(d, [])
    columns.get(d).push(quest)
  }
  const top = maxY + 2.4
  for (const [d, list] of columns) list.forEach((quest, row) => {
    let x = minX + d * 2.4, y = section.layout === 'fresh' ? (row - (list.length - 1) / 2) * 1.8 : top + row * 1.8
    while (!free(x, y)) y += 1.8
    quest.pos = { x, y }; occupied.push(quest.pos)
  })
}

// ---------------------------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------------------------
const rewardFor = (section, quest, tasks) => {
  if (quest.o.pay != null) return quest.o.pay
  const base = quest.o.base ?? section.base
  const work = tasks.some(t => t.type === 'dimension' || t.type === 'structure') ? 2 : 0
  return base + work + Math.min(4, Math.max(0, tasks.length - 1))
}
function renderQuest(section, quest) {
  const id = IDS[quest.slug]
  const tasks = quest.tasks.map(parseTask)
  const lines = ['    {', '      id: ' + str(id) + ',', '      title: ' + str(quest.ru) + ',',
    '      description: [' + str('{gs.q.' + id.toLowerCase() + '}') + '],',
    '      x: ' + num(quest.pos.x) + ',', '      y: ' + num(quest.pos.y) + ',', '      shape: "circle",', '      size: 1,']
  if (!quest.o.req) lines.push('      optional: true,')
  lines.push('      dependencies: [' + quest.deps.map(resolve).map(str).join(', ') + '],')
  if (quest.o.repeat) lines.push('      can_repeat: true,', '      repeat_cooldown: ' + quest.o.repeat + ',')
  lines.push('      tasks: [')
  tasks.forEach((task, index) => {
    const body = ['          id: ' + str(subId(id, 't' + index)), '          type: ' + str(task.type)]
    if (task.type === 'item') {
      body.push('          item: ' + str(task.item))
      if (task.count > 1) body.push('          count: ' + task.count)
      if (quest.o.consume) body.push('          consume_items: true')
    } else if (task.type === 'fluid') body.push('          fluid: ' + str(task.fluid), '          amount: ' + task.amount)
    else if (task.type === 'dimension') body.push('          dimension: ' + str(task.dimension))
    else if (task.type === 'structure') body.push('          structure: ' + str(task.structure))
    lines.push('        {', body.join(',\n'), '        }' + (index < tasks.length - 1 ? ',' : ''))
  })
  lines.push('      ],', '      rewards: [', '        {', '          type: "item",', '          item: ' + str(TOKEN) + ',',
    '          count: ' + rewardFor(section, quest, tasks) + ',', '          id: ' + str(subId(id, 'r0')) + (quest.o.team ? ',' : ''))
  if (quest.o.team) lines.push('          team_reward: true')
  lines.push('        }', '      ]', '    }')
  return lines.join('\n')
}

const occupiedOf = name => (parsed[name]?.quests ?? []).map(x => ({ x: x.x, y: x.y }))
const blocksByChapter = new Map()
const occupancy = new Map()
for (const section of sections) {
  if (!occupancy.has(section.chapter)) occupancy.set(section.chapter, occupiedOf(section.chapter))
  layout(section, occupancy.get(section.chapter))
  const list = blocksByChapter.get(section.chapter) ?? []
  list.push(...section.quests.map(x => renderQuest(section, x)))
  blocksByChapter.set(section.chapter, list)
}

for (const [name, blocks] of blocksByChapter) {
  if (newFiles.has(name)) continue
  const text = files[name]
  const open = text.indexOf('\n  quests: [')
  const close = text.indexOf('\n  ]', open)
  if (open < 0 || close < 0) throw new Error('No quests array in ' + name)
  const head = text.slice(0, close).replace(/\s+$/, '')
  files[name] = head + ',\n' + blocks.join(',\n') + text.slice(close)
}
for (const chapter of newChapters) {
  const blocks = blocksByChapter.get(chapter.filename) ?? []
  files[chapter.filename] = ['{', '  default_hide_dependency_lines: false,', '  default_quest_shape: "",',
    '  filename: ' + str(chapter.filename) + ',', '  group: ' + str(chapter.group) + ',', '  icon: ' + str(chapter.icon) + ',',
    '  title: ' + str(chapter.ru) + ',', '  id: ' + str(IDS[chapter.slug]) + ',', '  order_index: 0,', '  quest_links: [],',
    '  quests: [', blocks.join(',\n'), '  ]', '}', ''].join('\n')
}
for (const name of Object.keys(files)) {
  const index = chapterOrder.indexOf(name)
  if (index < 0) throw new Error('Chapter missing from chapterOrder: ' + name)
  files[name] = files[name].replace(/\n  order_index: \d+,/, '\n  order_index: ' + index + ',')
}

// ---------------------------------------------------------------------------------------------
// Lang
// ---------------------------------------------------------------------------------------------
const ru = JSON.parse(readFileSync(join(langDir, 'ru_ru.json'), 'utf8'))
const en = JSON.parse(readFileSync(join(langDir, 'en_us.json'), 'utf8'))
const titleConflicts = []
const setTitle = (ruTitle, enTitle) => {
  if (en[ruTitle] !== undefined && en[ruTitle] !== enTitle && !ownTitleSeen.has(ruTitle)) titleConflicts.push(ruTitle + ' => ' + en[ruTitle])
  if (ownTitleSeen.has(ruTitle) && en[ruTitle] !== enTitle) titleConflicts.push('duplicate new title ' + ruTitle)
  ownTitleSeen.add(ruTitle); en[ruTitle] = enTitle; ru[ruTitle] = ruTitle
}
const ownTitleSeen = new Set()
for (const chapter of newChapters) setTitle(chapter.ru, chapter.en)
for (const section of sections) for (const quest of section.quests) {
  setTitle(quest.ru, quest.en)
  const key = 'gs.q.' + IDS[quest.slug].toLowerCase()
  ru[key] = quest.ruText; en[key] = quest.enText
}

// ---------------------------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------------------------
const problems = [...titleConflicts.map(t => 'title EN conflict: ' + t)]
const book = {}
for (const [name, text] of Object.entries(files)) {
  try { book[name] = parseSnbt(text) } catch (error) { problems.push(name + ': SNBT parse failed: ' + error.message) }
}
const quests = new Map(), seenIds = new Map()
const noteId = (id, where) => { if (seenIds.has(id)) problems.push('duplicate id ' + id + ' in ' + where + ' and ' + seenIds.get(id)); else seenIds.set(id, where) }
for (const [name, chapter] of Object.entries(book)) {
  noteId(chapter.id, name)
  for (const quest of chapter.quests) {
    noteId(quest.id, name); quests.set(quest.id, quest)
    for (const task of quest.tasks ?? []) noteId(task.id, name + ':' + quest.id)
    for (const reward of quest.rewards ?? []) noteId(reward.id, name + ':' + quest.id)
  }
}
for (const id of ownIds) {
  const quest = quests.get(id)
  if (!quest) { problems.push('quest not written: ' + id); continue }
  for (const dep of quest.dependencies ?? []) if (!quests.has(dep)) problems.push(id + ' depends on missing ' + dep)
}
// Cycle check over the whole book.
const state = new Map()
const visit = (id, path) => {
  if (state.get(id) === 2) return
  if (state.get(id) === 1) { problems.push('dependency cycle: ' + path.concat(id).join(' > ')); return }
  state.set(id, 1)
  for (const dep of quests.get(id)?.dependencies ?? []) if (quests.has(dep)) visit(dep, path.concat(id))
  state.set(id, 2)
}
for (const id of quests.keys()) visit(id, [])
// Every item and fluid must appear in the runtime recipe graph.
const known = new Set()
for (const line of gunzipSync(readFileSync(graphPath)).toString().split('\n')) {
  if (!line) continue
  const recipe = JSON.parse(line)
  for (const entry of [...(recipe.output ?? []), ...(recipe.input ?? [])]) for (const ref of entry[0]) known.add(ref)
}
const outputs = new Set()
for (const line of gunzipSync(readFileSync(graphPath)).toString().split('\n')) {
  if (!line) continue
  for (const entry of JSON.parse(line).output ?? []) for (const ref of entry[0]) outputs.add(ref)
}
// rail_freight.js hands out delivery receipts directly, no recipe makes them.
const scriptGiven = new Set(['gtceu:gregsingularity_rail_delivery_receipt'])
const inputOnly = []
for (const section of sections) for (const quest of section.quests) for (const task of quest.tasks.map(parseTask)) {
  const ref = task.type === 'item' ? task.item : task.type === 'fluid' ? 'fluid:' + task.fluid : null
  if (!ref || scriptGiven.has(ref)) continue
  if (!known.has(ref)) problems.push(quest.slug + ': ' + ref + ' is not in the recipe graph')
  else if (!outputs.has(ref)) inputOnly.push(ref)
}
for (const section of sections) for (const quest of section.quests) {
  const key = 'gs.q.' + IDS[quest.slug].toLowerCase()
  if (!ru[key] || !en[key]) problems.push('missing description ' + key)
  if (!en[quest.ru]) problems.push('missing EN title ' + quest.ru)
  for (const text of [quest.ru, quest.en, quest.ruText, quest.enText]) if (text.includes('—')) problems.push('long dash in ' + quest.slug)
}
for (const text of Object.values(files)) if (text.includes('—')) problems.push('long dash in a chapter file')
const count = (s, c) => s.split(c).length - 1
for (const [name, text] of Object.entries(files)) {
  if (count(text, '{') !== count(text, '}') || count(text, '[') !== count(text, ']')) problems.push(name + ': bracket imbalance')
}

// Contracts must not buy back what the factory shop sells (same rule as quest-factory-shop.mjs).
const shopSource = readFileSync(join(root, 'tools/quest-factory-shop.mjs'), 'utf8')
const shopProducts = new Set([...shopSource.matchAll(/'([a-z_]+:[a-z0-9_]+)'/g)].map(m => m[1]))
for (const { quest } of contracts) for (const task of quest.tasks.map(parseTask)) {
  if (shopProducts.has(task.item)) problems.push(quest.slug + ': contract item is sold in the shop: ' + task.item)
}

const summary = {}
for (const section of sections) summary[section.chapter + (section.contracts ? ' (contracts)' : '')] = section.quests.length
console.log('new quests:', ownIds.size, summary)
console.log('items accepted as natural drops (graph inputs only):', [...new Set(inputOnly)].join(', ') || 'none')
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }

if (!args.has('--check')) {
  for (const [name, text] of Object.entries(files)) writeFileSync(join(chaptersDir, name + '.snbt'), text)
  writeFileSync(join(langDir, 'ru_ru.json'), JSON.stringify(ru, null, 2) + '\n')
  writeFileSync(join(langDir, 'en_us.json'), JSON.stringify(en, null, 2) + '\n')
  console.log('written', Object.keys(files).length, 'chapter files and both lang files; total quests', quests.size)
} else console.log('check passed, nothing written')
