;(function () {
  const rootKey = 'GTIBDFinalShift'
  const bindingKey = 'GTIBDFinalBinding'
  const item = id => global.gsItemId('final_' + id)
  const bankId = 'gtceu:uv_battery_buffer_4x'
  const concurrentOutput = 24000000
  const reserveStart = 3000000000
  const coldCargo = 16
  const reserveOutage = 9000000000
  const minimumOutput = 4194304
  const meterTolerance = 2097152
  const settleSeconds = 5
  const maxArchiveWait = 8
  const roles = ['primary', 'reserve', 'steel', 'polymer', 'logic']
  const production = ['steel', 'polymer', 'logic']
  const cargo = ['overworld_dispatch', 'nether_dispatch', 'end_dispatch']
  const blocks = {
    primary: bankId,
    reserve: bankId,
    steel: 'gtceu:uv_assembler',
    polymer: 'gtceu:uv_chemical_reactor',
    logic: 'gtceu:uv_circuit_assembler'
  }
  const recipes = {
    steel: 'zero_shift:assembler/final_factory/release_steel_lot',
    polymer: 'zero_shift:chemical_reactor/final_factory/release_polymer_lot',
    logic: 'zero_shift:circuit_assembler/final_factory/release_logic_lot'
  }
  const phases = {
    black_start: { seconds: 120, lots: 0, next: 'normal_one', record: 'black_start_record', emergency: true },
    normal_one: { seconds: 2400, lots: 32, next: 'outage' },
    outage: { seconds: 300, lots: 8, next: 'normal_two', record: 'outage_record', emergency: true },
    normal_two: { seconds: 1140, lots: 24, next: 'outage_repeat' },
    outage_repeat: { seconds: 300, lots: 8, next: 'normal_three', emergency: true },
    normal_three: { seconds: 1140, lots: 24, next: 'concurrent', record: 'shift_record' },
    concurrent: { seconds: 120, lots: 4, next: 'concurrent_repeat', record: 'concurrent_record', overlap: true },
    concurrent_repeat: { seconds: 120, lots: 4, next: 'complete', record: 'repeat_load_record', overlap: true }
  }
  // A message is a lang key plus arguments, which may be messages themselves. Reasons are kept in the shift
  // state as JSON, so each player reads them in their own language.
  const msg = function (key) { return { k: 'gregsingularity.final.' + key, a: Array.prototype.slice.call(arguments, 1) } }
  const names = {}
  ;['primary', 'reserve', 'steel', 'polymer', 'logic'].forEach(role => { names[role] = msg('name.' + role) })
  Object.keys(phases).concat(['complete']).forEach(phase => { names[phase] = msg('phase.' + phase) })
  const MetaMachine = Java.loadClass('com.gregtechceu.gtceu.api.machine.MetaMachine')
  const GTCapabilityHelper = Java.loadClass('com.gregtechceu.gtceu.api.capability.GTCapabilityHelper')
  const ItemHandlerHelper = Java.loadClass('net.minecraftforge.items.ItemHandlerHelper')
  const Direction = Java.loadClass('net.minecraft.core.Direction')
  const FluidAction = Java.loadClass('net.minecraftforge.fluids.capability.IFluidHandler$FluidAction')
  const Cable = Java.loadClass('com.gregtechceu.gtceu.common.blockentity.CableBlockEntity')
  const LevelEnergyNet = Java.loadClass('com.gregtechceu.gtceu.common.pipelike.cable.LevelEnergyNet')
  const Diode = Java.loadClass('com.gregtechceu.gtceu.common.machine.multiblock.part.DiodePartMachine')
  const Transformer = Java.loadClass('com.gregtechceu.gtceu.common.machine.electric.TransformerMachine')
  const BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  const CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  const UUID = Java.loadClass('java.util.UUID')
  const FakePlayer = Java.loadClass('net.minecraftforge.common.util.FakePlayer')
  const clock = String(UUID.randomUUID())
  let ticks = 0

  function text(message) {
    if (message === null || message === undefined) return Text.of('')
    if (typeof message !== 'object' || message.k === undefined) {
      let raw = String(message)
      if (raw.charAt(0) === '{') {
        try { return text(JSON.parse(raw)) } catch (error) { }
      }
      return Text.of(raw)
    }
    let args = message.a.map(arg => typeof arg === 'object' ? text(arg) : String(arg))
    if (args.length === 0) return Text.translate(message.k)
    if (args.length === 1) return Text.translate(message.k, args[0])
    if (args.length === 2) return Text.translate(message.k, args[0], args[1])
    return Text.translate(message.k, args[0], args[1], args[2])
  }
  function tell(player, message) {
    player.tell(Text.of('[GregSingularity] ').append(text(message)))
  }
  function reasonValue(message) {
    return message ? JSON.stringify(message) : ''
  }
  // The shift belongs to the player's FTB team: teammates share bindings, progress and records.
  const teamsApi = Platform.isLoaded('ftbteams') ? Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI') : null
  function owner(player) {
    if (teamsApi != null) {
      let api = teamsApi.api()
      if (api.isManagerLoaded()) {
        let team = api.getManager().getTeamForPlayer(player).orElse(null)
        if (team != null) return 'team:' + team.getId()
      }
    }
    return 'player:' + player.uuid
  }
  function stateOf(player) {
    const shifts = player.server.persistentData.getCompound(rootKey)
    const key = owner(player)
    if (shifts.contains(key)) return shifts.getCompound(key)
    // Shifts started before team storage were kept on the player.
    return player.persistentData.getCompound(rootKey)
  }
  function store(player, state) {
    const data = player.server.persistentData
    const shifts = data.getCompound(rootKey)
    shifts.put(owner(player), state)
    data.put(rootKey, shifts)
  }
  function position(state, role) {
    const point = state.getCompound(role)
    return new BlockPos(point.getInt('x'), point.getInt('y'), point.getInt('z'))
  }
  function token(state, role) {
    return String(state.getCompound(role).getString('token'))
  }
  function readSite(level, state) {
    const site = {}
    site.archives = {}
    for (let index = 0; index < roles.length; index++) {
      let role = roles[index]
      if (!state.contains(role)) return { reason: msg('reason.bind', names[role]) }
      let pos = position(state, role)
      if (!level.hasChunkAt(pos)) return { reason: msg('reason.chunks') }
      let machine = MetaMachine.getMachine(level, pos)
      if (machine == null || String(machine.getDefinition().getId()) !== blocks[role] ||
          String(level.getBlockEntity(pos).getPersistentData().getString(bindingKey)) !== token(state, role)) {
        return { reason: msg('reason.lost', names[role]) }
      }
      site[role] = machine
      if (production.includes(role)) {
        let archive = pos.below()
        if (String(level.getBlock(archive).id) !== 'minecraft:barrel') {
          return { reason: msg('reason.barrel', names[role]) }
        }
        let storage = GTCapabilityHelper.getItemHandler(level, archive, Direction.UP)
        if (storage == null) return { reason: msg('reason.output', names[role]) }
        site.archives[role] = storage
      }
    }
    return site
  }
  function clickedPrimary(state, pos) {
    return state.contains('primary') && position(state, 'primary').equals(pos)
  }
  function bind(event, state) {
    const player = event.player
    if (state.getString('phase')) {
      tell(player, msg('rebind_reset'))
      return
    }
    const pos = event.block.getPos()
    const id = String(event.block.id)
    let role = roles.find(name => blocks[name] === id)
    if (role === 'primary' && state.contains('primary') && !clickedPrimary(state, pos)) role = 'reserve'
    if (role !== 'primary' && (!state.contains('primary') || position(state, 'primary').distSqr(pos) > 2304)) {
      tell(player, msg('bind_primary_first'))
      return
    }
    const holder = event.block.getEntity()
    if (holder == null || MetaMachine.getMachine(event.level, pos) == null) return
    const persistent = holder.getPersistentData()
    let marker = String(persistent.getString(bindingKey))
    if (!marker) {
      marker = String(UUID.randomUUID())
      persistent.putString(bindingKey, marker)
      holder.setChanged()
    }
    const entry = new CompoundTag()
    entry.putInt('x', pos.getX())
    entry.putInt('y', pos.getY())
    entry.putInt('z', pos.getZ())
    entry.putString('token', marker)
    state.put(role, entry)
    store(player, state)
    tell(player, msg('bound', names[role], pos.getX() + ', ' + pos.getY() + ', ' + pos.getZ()))
  }
  function countIn(inventory, id) {
    let count = 0
    for (let slot = 0; slot < inventory.getContainerSize(); slot++) {
      let stack = inventory.getItem(slot)
      if (stack.id === id) count += stack.getCount()
    }
    return count
  }
  function consume(inventory, id, amount) {
    for (let slot = 0; slot < inventory.getContainerSize() && amount > 0; slot++) {
      let stack = inventory.getItem(slot)
      if (stack.id !== id) continue
      let take = Math.min(amount, stack.getCount())
      stack.shrink(take)
      amount -= take
    }
    inventory.setChanged()
  }
  function emptyExports(machine) {
    const output = machine.exportItems
    for (let slot = 0; slot < output.getSlots(); slot++) {
      if (!output.getStackInSlot(slot).isEmpty()) return false
    }
    return true
  }
  function machinesReady(site) {
    return production.every(role => !site[role].isAutoOutputItems())
  }
  function emptyBatterySlots(site) {
    return production.every(role => site[role].getChargerInventory().getStackInSlot(0).isEmpty())
  }
  function clearWindows(state) {
    state.putInt('stable', 0)
    const phase = phases[state.getString('phase')]
    if (phase && phase.overlap && state.getInt('elapsed') < phase.seconds) state.putInt('elapsed', 0)
    production.forEach(role => state.putBoolean(role + '_armed', false))
  }
  function beginPhase(state, phase) {
    state.putString('phase', phase)
    state.putString('ready', '')
    state.putInt('elapsed', 0)
    state.putInt('archiveWait', 0)
    clearWindows(state)
    production.forEach(role => {
      state.putInt(role + '_count', 0)
      state.putInt(role + '_recipe_progress', 0)
      state.putInt(role + '_cycle_ticks', 0)
      state.putInt(role + '_recipe_series', 0)
      state.putInt(role + '_pending', 0)
      state.putInt(role + '_qualified_pending', 0)
      state.putBoolean(role + '_seen', false)
    })
  }
  function arm(player, state, site) {
    if (!machinesReady(site)) {
      tell(player, msg('arm.auto_output'))
      return
    }
    if (!emptyBatterySlots(site)) {
      tell(player, msg('arm.batteries'))
      return
    }
    if (site.primary.isWorkingEnabled() || site.reserve.isWorkingEnabled() ||
        Number(site.primary.energyContainer.getEnergyStored()) !== 0 ||
        Number(site.reserve.energyContainer.getEnergyStored()) < reserveStart) {
      tell(player, msg('arm.banks'))
      return
    }
    for (let index = 0; index < production.length; index++) {
      let role = production[index]
      let machine = site[role]
      if (Number(machine.energyContainer.getEnergyStored()) !== 0 ||
          machine.recipeLogic.isActive() || machine.recipeLogic.getProgress() > 0 || !emptyExports(machine)) {
        tell(player, msg('arm.buffers'))
        return
      }
    }
    const inventory = player.getInventory()
    if (countIn(inventory, item('backup_module')) < 1 ||
        cargo.some(id => countIn(inventory, item(id)) < coldCargo)) {
      tell(player, msg('arm.cargo'))
      return
    }
    cargo.forEach(id => consume(inventory, item(id), coldCargo))
    beginPhase(state, 'black_start')
    state.putInt('claimed', 0)
    store(player, state)
    tell(player, msg('arm.open'))
  }
  function claim(player, state) {
    const mask = state.getInt('earned') & ~state.getInt('claimed')
    const inventory = player.getInventory()
    const records = [['black_start_record', 1], ['outage_record', 2], ['shift_record', 4], ['concurrent_record', 8], ['repeat_load_record', 16]]
    for (let index = 0; index < records.length; index++) {
      let entry = records[index]
      if ((mask & entry[1]) === 0) continue
      if (!inventory.add(Item.of(item(entry[0])))) {
        tell(player, msg('claim.space'))
        return
      }
      state.putInt('claimed', state.getInt('claimed') | entry[1])
      store(player, state)
    }
  }
  function status(player, state, site) {
    const phase = state.getString('phase')
    if (!phase) {
      tell(player, msg('status.bound', roles.filter(role => state.contains(role)).length + '/5'))
      return
    }
    const spec = phases[phase]
    const summary = text(names[phase] || String(phase))
    const part = message => summary.append(Text.of(' · ')).append(text(message))
    if (spec) part(msg('status.progress', state.getInt('elapsed') + '/' + spec.seconds,
      production.map(role => state.getInt(role + '_count')).join('/'), spec.lots))
    const ready = state.getString('ready')
    if (ready) part(msg('status.confirm', names[ready] || String(ready)))
    const reason = site.reason || state.getString('reason')
    if (reason) part(reason)
    if (!site.reason) part(msg('status.reserve', String(site.reserve.energyContainer.getEnergyStored())))
    player.tell(Text.of('[GregSingularity] ').append(summary))
  }

  function click(event) {
    if (event.level.isClientSide() || String(event.hand) !== 'MAIN_HAND' || event.player instanceof FakePlayer) return
    const id = event.item.id
    if (![item('control_console'), item('start_key'), item('backup_module')].includes(id)) return
    handleClick(event, id)
    event.cancel()
  }
  function handleClick(event, id) {
    const player = event.player
    if (String(event.level.dimension) !== 'minecraft:overworld') {
      tell(player, msg('overworld_only'))
      return
    }
    const state = stateOf(player)
    const crouch = player.isShiftKeyDown()
    if (id === item('control_console') && crouch) {
      bind(event, state)
      return
    }
    if (!clickedPrimary(state, event.block.getPos())) {
      tell(player, msg('use_on_primary'))
      return
    }
    const phase = state.getString('phase')
    if (id === item('backup_module') && crouch) {
      if (phase === 'complete' && (state.getInt('earned') & ~state.getInt('claimed')) !== 0) {
        tell(player, msg('reset.claim_first'))
        return
      }
      state.putString('phase', '')
      state.putString('ready', '')
      state.putString('reason', '')
      state.putInt('earned', 0)
      state.putInt('claimed', 0)
      clearWindows(state)
      store(player, state)
      tell(player, msg('reset.done'))
      return
    }
    const site = readSite(event.level, state)
    if (id === item('control_console')) {
      if (!crouch) claim(player, state)
      status(player, state, site)
      return
    }
    if (id !== item('start_key') || !crouch) return
    if (site.reason) {
      tell(player, site.reason)
      return
    }
    if (!phase) {
      arm(player, state, site)
      return
    }
    const earned = state.getInt('earned')
    let ready = state.getString('ready')
    if (phase === 'complete' && (earned & 4) !== 0 && (earned & 16) === 0) {
      ready = (earned & 8) === 0 ? 'concurrent' : 'concurrent_repeat'
    }
    if (!Object.prototype.hasOwnProperty.call(phases, ready)) {
      status(player, state, site)
      return
    }
    if (phases[ready].emergency && ready !== 'black_start' && Number(site.reserve.energyContainer.getEnergyStored()) < reserveOutage) {
      tell(player, msg('reserve_charge'))
      return
    }
    if (phases[ready].overlap && (!archivesClear(site) || production.some(role =>
      site[role].recipeLogic.isActive() || site[role].recipeLogic.getProgress() > 0))) {
      tell(player, msg('overlap_stop'))
      return
    }
    beginPhase(state, ready)
    state.putString('reason', '')
    store(player, state)
    tell(player, msg('phase_started', names[ready]))
  }
  function hasCoolantOutputSpace(machine) {
    const coolant = Fluid.of('kubejs:final_return_coolant', 3200)
    return machine.exportFluids.fillInternal(coolant, FluidAction.SIMULATE) === coolant.getAmount()
  }
  function collect(state, role, machine, archive, required, accepted) {
    const handler = machine.exportItems
    const countKey = role + '_count'
    const pendingKey = role + '_pending'
    const qualifiedKey = role + '_qualified_pending'
    let observed = 0
    let pending = 0
    for (let slot = 0; slot < handler.getSlots(); slot++) {
      let stack = handler.getStackInSlot(slot)
      if (stack.id !== item(role + '_lot')) continue
      let size = stack.getCount()
      observed += size
      let remainder = ItemHandlerHelper.insertItemStacked(archive, stack.copy(), true)
      let room = size - remainder.getCount()
      if (room > 0) {
        let take = handler.extractItemInternal(slot, room, false)
        let count = take.getCount()
        let overflow = ItemHandlerHelper.insertItemStacked(archive, take, false)
        if (!overflow.isEmpty()) handler.insertItemInternal(slot, overflow, false)
        size -= count - overflow.getCount()
      }
      pending += size
    }
    // Only a successful transfer into the barrel earns credit. Retain witnessed items when it is full.
    const previous = state.getInt(pendingKey)
    let qualified = required > 0 ? Math.min(observed, previous, state.getInt(qualifiedKey)) : 0
    const fresh = Math.max(0, observed - previous)
    if (accepted) qualified += fresh
    const delivered = Math.min(qualified, observed - pending)
    if (delivered > 0) state.putInt(countKey, Math.min(required, state.getInt(countKey) + delivered))
    state.putInt(qualifiedKey, qualified - delivered)
    state.putInt(pendingKey, pending)
    return fresh
  }
  function archivesClear(site) {
    return production.every(role => emptyExports(site[role]))
  }
  // Follow actual GT cable endpoints and sided EU capabilities back from each consumer.
  // The two registered banks may share a bus. Their enable and current meters are checked separately.
  function hasExclusiveFeed(site, selected) {
    const level = selected.getLevel()
    const networks = LevelEnergyNet.getOrCreate(level)
    const selectedPos = selected.getPos()
    const idlePos = (selected === site.primary ? site.reserve : site.primary).getPos()
    return production.every(role => {
      const consumers = [site[role].getPos()]
      const visited = new Set()
      const buses = new Set()
      let supplied = false

      function inspectOutput(pos, face) {
        if (!level.hasChunkAt(pos)) return true
        const output = GTCapabilityHelper.getEnergyContainer(level, pos, face)
        if (output == null || !output.outputsEnergy(face)) return true
        if (pos.equals(selectedPos)) {
          supplied = true
          return true
        }
        if (pos.equals(idlePos)) return true
        const upstream = MetaMachine.getMachine(level, pos)
        if (!(upstream instanceof Diode || upstream instanceof Transformer)) return false
        consumers.push(pos)
        return true
      }

      while (consumers.length) {
        var consumer = consumers.pop()
        var key = String(consumer)
        if (visited.has(key)) continue
        visited.add(key)
        var faces = Direction.values()
        for (var i = 0; i < faces.length; i++) {
          var face = faces[i]
          var input = GTCapabilityHelper.getEnergyContainer(level, consumer, face)
          if (input == null || !input.inputsEnergy(face)) continue
          var next = consumer.relative(face)
          if (!level.hasChunkAt(next)) continue
          var neighbor = level.getBlockEntity(next)
          var back = face.getOpposite()
          if (!(neighbor instanceof Cable)) {
            if (neighbor != null && !inspectOutput(next, back)) return false
            continue
          }
          if (!neighbor.isConnected(back)) continue
          var net = networks.getNetFromPos(next)
          if (net == null || !net.isValid()) return false
          if (buses.has(net)) continue
          buses.add(net)
          var routes = net.getNetData(next)
          if (routes == null) return false
          for (var j = 0; j < routes.size(); j++) {
            var route = routes.get(j)
            var side = route.getTargetFacing()
            if (!inspectOutput(route.getTargetPipePos().relative(side), side.getOpposite())) return false
          }
        }
      }
      return supplied
    })
  }
  function countSecond(player, state, phase, site) {
    var primary = site.primary.energyContainer
    var reserve = site.reserve.energyContainer
    var spec = phases[phase]
    var emergency = spec.emergency
    var bank = emergency ? reserve : primary
    var exportsControlled = machinesReady(site)
    var valid = exportsControlled
    if (emergency) {
      valid = valid && !site.primary.isWorkingEnabled() && site.reserve.isWorkingEnabled() &&
        Number(primary.getInputPerSec()) === 0 && Number(primary.getOutputPerSec()) === 0 &&
        Number(reserve.getInputPerSec()) === 0 &&
        (phase !== 'black_start' || Number(primary.getEnergyStored()) === 0)
    } else {
      valid = valid && site.primary.isWorkingEnabled() && !site.reserve.isWorkingEnabled() &&
        Number(reserve.getOutputPerSec()) === 0
    }
    const batteryFault = valid && !emptyBatterySlots(site)
    const feedFault = valid && !batteryFault && !hasExclusiveFeed(site, emergency ? site.reserve : site.primary)
    if (!valid || batteryFault || feedFault) {
      clearWindows(state)
      if (exportsControlled) production.forEach(role => collect(state, role, site[role], site.archives[role], 0, false))
      state.putString('reason', reasonValue(batteryFault ? msg('pause.batteries') : feedFault
        ? msg('pause.feed') : msg('pause.switches')))
      return
    }
    var machineInput = production.reduce((sum, role) => sum + Number(site[role].energyContainer.getInputPerSec()), 0)
    var simultaneous = spec.overlap
    var measured = Number(bank.getOutputPerSec()) >= Math.max(
      simultaneous ? concurrentOutput : minimumOutput, machineInput - meterTolerance)
    var previousStable = state.getInt('stable')
    var stable = measured ? Math.min(settleSeconds, previousStable + 1) : 0
    state.putInt('stable', stable)
    var eligible = stable === settleSeconds
    var activeLines = {}
    var matchedRecipes = {}
    production.forEach(role => {
      var logic = site[role].recipeLogic
      var last = logic.getLastRecipe()
      matchedRecipes[role] = last != null && String(last.id) === recipes[role]
      activeLines[role] = logic.isWorking() && matchedRecipes[role]
    })
    var together = eligible && production.every(role => activeLines[role])
    var elapsed = state.getInt('elapsed')
    var qualifiedNow = false
    if (simultaneous) {
      // A saved or interrupted trial can have elapsed time without any unfinished witnessed cycle.
      var outstanding = production.filter(role => state.getInt(role + '_count') < spec.lots)
      if (elapsed >= spec.seconds && outstanding.length &&
          outstanding.every(role => !state.getBoolean(role + '_armed') && !state.getInt(role + '_qualified_pending'))) elapsed = 0
      if (elapsed < spec.seconds) {
        elapsed = together ? elapsed + 1 : 0
        qualifiedNow = elapsed === spec.seconds
      }
      state.putInt('elapsed', elapsed)
    }
    var working = false
    for (var index = 0; index < production.length; index++) {
      var role = production[index]
      var machine = site[role]
      var active = activeLines[role]
      // The last completed batch can stop drawing EU before its export is sampled.
      var finished = previousStable === settleSeconds && !active
      var armed = state.getBoolean(role + '_armed')
      var progress = machine.recipeLogic.getProgress()
      var priorProgress = state.getInt(role + '_recipe_progress')
      var series = machine.recipeLogic.getConsecutiveRecipes()
      var finishedInSeries = series > state.getInt(role + '_recipe_series')
      var rolledBack = active && progress < priorProgress
      // Work can finish between meter readings. A power dip can also move progress back without making a lot.
      var possibleFinish = finishedInSeries || rolledBack || !matchedRecipes[role] || (!active && progress === 0)
      var accepts = simultaneous ? armed && possibleFinish : armed && (eligible || finished)
      var fresh = collect(state, role, machine, site.archives[role], spec.lots, accepts)
      var newCycle = finishedInSeries || (rolledBack && fresh > 0)
      state.putInt(role + '_recipe_progress', progress)
      state.putInt(role + '_recipe_series', series)
      if (eligible && active) {
        working = true
        state.putBoolean(role + '_seen', true)
      }
      if (qualifiedNow && active) state.putInt(role + '_cycle_ticks', machine.recipeLogic.getDuration())
      var sameCycle = matchedRecipes[role] && (active || progress > 0) && !newCycle
      state.putBoolean(role + '_armed', simultaneous
        ? (qualifiedNow && active) || (armed && sameCycle)
        : eligible && active)
    }
    if (working && !simultaneous) {
      elapsed = Math.min(spec.seconds, elapsed + 1)
      state.putInt('elapsed', elapsed)
    }
    var exportsCleared = archivesClear(site)
    if (!exportsCleared || elapsed < spec.seconds || production.some(role =>
      phase === 'black_start' ? !state.getBoolean(role + '_seen') : state.getInt(role + '_count') < spec.lots)) {
      var archiveWait = exportsCleared ? 0 : state.getInt('archiveWait') + 1
      state.putInt('archiveWait', Math.min(archiveWait, maxArchiveWait))
      state.putString('reason', reasonValue(archiveWait >= maxArchiveWait ? msg('wait.archive') :
        simultaneous && elapsed >= spec.seconds ? msg('wait.lots') :
        !hasCoolantOutputSpace(site.polymer) ? msg('wait.coolant') :
        !measured ? msg('pause.output') :
          !eligible ? msg('wait.stabilise') : simultaneous && !together && elapsed < spec.seconds ?
          msg('wait.together') : !working ? msg('wait.working') : null))
      return
    }

    var award = { black_start_record: 1, outage_record: 2, shift_record: 4, concurrent_record: 8, repeat_load_record: 16 }
    state.putString('reason', '')
    if (spec.record) state.putInt('earned', state.getInt('earned') | award[spec.record])
    if (spec.next === 'complete') {
      state.putString('phase', 'complete')
      tell(player, msg('accepted'))
    } else {
      state.putString('ready', spec.next)
      tell(player, msg('stage_accepted'))
    }
  }
  function nearFactory(player) {
    const state = stateOf(player)
    return String(player.level.dimension) === 'minecraft:overworld' && state.contains('primary') &&
      player.getDistanceSq(position(state, 'primary')) <= 4096
  }
  function sample(player, now) {
    var state = stateOf(player)
    var phase = state.getString('phase')
    if (!phases[phase] || state.getString('ready')) return
    var level = player.level
    // KubeJS exposes the persistent world tick counter as getTime, including on dedicated servers.
    var gameTime = Number(level.getTime())
    if (String(state.getString('clock')) !== clock || now - Number(state.getLong('lastSample')) !== 20) {
      var sampleGap = gameTime - Number(state.getLong('lastWorldTick'))
      if (phases[phase].overlap && state.getInt('elapsed') >= phases[phase].seconds &&
          state.contains('lastWorldTick') && sampleGap >= 0) {
        // Less than one complete cycle can have passed. A fresh lot can only belong to the witnessed run.
        state.putInt('stable', 0)
        for (var i = 0; i < production.length; i++) {
          var role = production[i]
          if (sampleGap >= state.getInt(role + '_cycle_ticks')) state.putBoolean(role + '_armed', false)
        }
      } else {
        clearWindows(state)
      }
      state.putString('clock', clock)
    }
    state.putLong('lastSample', now)
    state.putLong('lastWorldTick', gameTime)
    var site = String(level.dimension) === 'minecraft:overworld' && state.contains('primary') &&
      player.getDistanceSq(position(state, 'primary')) <= 4096 ? readSite(level, state) : { reason: msg('pause.away') }
    if (site.reason) {
      clearWindows(state)
      state.putString('reason', reasonValue(site.reason))
    } else {
      countSecond(player, state, phase, site)
    }
    store(player, state)
  }

  ;[bankId, blocks.steel, blocks.polymer, blocks.logic].forEach(id => BlockEvents.rightClicked(id, click))
  ServerEvents.tick(event => {
    ticks++
    if (ticks % 20 !== 0) return
    // One sample per team and second, taken from a teammate at the factory when one is there.
    const chosen = {}
    event.server.players.forEach(player => {
      if (player instanceof FakePlayer || !player.isAlive()) return
      let key = owner(player)
      if (!chosen[key] || nearFactory(player) && !nearFactory(chosen[key])) chosen[key] = player
    })
    Object.keys(chosen).forEach(key => sample(chosen[key], ticks))
  })
})()
