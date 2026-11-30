var gsBqMigrationTable
var gsBqChapterOrderApplied = false

function gsApplyChapterOrder() {
  if (gsBqChapterOrderApplied || !Platform.isLoaded('betterquesting')) return false
  var chapters = Java.loadClass('funwayguy.betterquesting.questing.chapters.ChapterDatabase').INSTANCE
  var first = chapters.getValue(256)
  if (!first || String(first.getNameKey()) !== 'Начало') return false
  var ordered = Array.from(chapters.getEntries().toArray()).sort((a, b) => a.getID() - b.getID())
  ordered.forEach((chapter, index) => chapters.setOrderIndex(chapter.getID(), index))
  gsBqChapterOrderApplied = true
  return true
}

function gsWatchQuestDefinitions(server) {
  if (!Platform.isLoaded('betterquesting')) return
  var existing = global.gsBqDefinitionSave
  if (existing && server.equals(existing.server)) return

  var broadcast = Java.loadClass('funwayguy.betterquesting.events.EventBroadcast').get()
  var saveType = Java.loadClass('funwayguy.betterquesting.events.types.EvSaveLoad')
  var saveEvent = Java.loadClass('funwayguy.betterquesting.events.types.EvSaveLoad$Save')
  var questDatabase = Java.loadClass('funwayguy.betterquesting.questing.quests.QuestDatabase').INSTANCE
  var chapterDatabase = Java.loadClass('funwayguy.betterquesting.questing.chapters.ChapterDatabase').INSTANCE
  var settings = Java.loadClass('funwayguy.betterquesting.questing.GlobalSettings')
  var editMode = Java.loadClass('funwayguy.betterquesting.properties.CommonProps').EDIT_MODE
  var TagList = Java.loadClass('funwayguy.xbt.std.XBTTagList')
  var empty = Java.loadClass('java.util.Collections').emptyList()
  var state = { server: server, initial: null, catalogChanged: false }
  global.gsBqDefinitionSave = state

  function snapshot() {
    return String(questDatabase.writeToXBT(new TagList(), empty)) +
      String(chapterDatabase.writeToXBT(new TagList(), empty))
  }

  // Player progress is written by the separate gameplay save.
  // A changed catalog stays on the native save path until it has been loaded from disk.
  state.beforeSave = event => {
    if (state.initial === null || state.catalogChanged || String(event.getPhase()) !== 'START' ||
        !event.getType().equals(saveType.TYPE_DATA)) return
    try {
      state.catalogChanged = String(settings.get().getProp(editMode)) === 'true' || state.initial !== snapshot()
      if (!state.catalogChanged) event.setCancelled()
    } catch (error) {
      state.catalogChanged = true
      console.warn('[GregSingularity] Using native quest catalog saves: ' + error)
    }
  }
  if (!global.gsBqDefinitionHookInstalled) {
    broadcast.registerMethod(event => {
      var active = global.gsBqDefinitionSave
      if (active) active.beforeSave(event)
    }, saveEvent)
    global.gsBqDefinitionHookInstalled = true
  }

  server.scheduleInTicks(60, () => {
    gsApplyChapterOrder()
    if (!questDatabase.getEntries().isEmpty()) {
      state.initial = snapshot()
    }
  })
}

ServerEvents.loaded(event => {
  gsApplyChapterOrder()
  gsWatchQuestDefinitions(event.server)
})

var gsQuestInventoryChecks = new Map()
var gsQuestActiveLists = new Map()
var gsQuestGameModeServer

function gsQueueQuestInventoryCheck(server, uuid, initialize) {
  if (!Platform.isLoaded('betterquesting') || !Platform.isLoaded('bq_standard')) return
  var id = String(uuid)
  var pending = gsQuestInventoryChecks.get(id)
  if (pending) {
    if (initialize) pending.initialize = true
    return
  }
  var check = { initialize: initialize }
  gsQuestInventoryChecks.set(id, check)
  server.scheduleInTicks(8, () => {
    gsQuestInventoryChecks.delete(id)
    var player = server.getPlayerList().getPlayer(uuid)
    if (!player || !player.isAlive()) return

    var settings = Java.loadClass('funwayguy.betterquesting.questing.GlobalSettings').get()
    var props = Java.loadClass('funwayguy.betterquesting.properties.CommonProps')
    var Participant = Java.loadClass('funwayguy.betterquesting.questing.player.ParticipantInfo')
    var participant = new Participant(uuid)
    var cache = participant.PLAYER.cache
    if (check.initialize) {
      // The integrated server can restore EDIT_MODE during initial Better Questing sync.
      if (!gsQuestGameModeServer || !server.equals(gsQuestGameModeServer)) {
        gsQuestGameModeServer = server
        if (String(settings.getProp(props.EDIT_MODE)) === 'true') {
          settings.setProp(props.EDIT_MODE, false)
          Java.loadClass('funwayguy.betterquesting.network.handlers.NetSettingSync').sendSync(null)
        }
      }
      cache.updateCache()
    }
    if (String(settings.getProp(props.EDIT_MODE)) === 'true') return

    var database = Java.loadClass('funwayguy.betterquesting.questing.quests.QuestDatabase').INSTANCE
    var InventoryTask = Java.loadClass('funwayguy.bq_standard.questing.tasks.ITaskInventory')
    var InventoryView = Java.loadClass('funwayguy.bq_standard.bootstrap.forge.events.InvoProxy')
    var inventory = new InventoryView(player.getInventory())

    // Standard Expansion's Forge inventory listener is a stub on 1.20.1.
    var active = cache.getActiveQuests()
    gsQuestActiveLists.set(id, String(Array.from(active)))
    database.bulkLookup(active).forEach(entry => {
      var questId = entry.getID()
      var quest = entry.getValue()
      if (!quest.isUnlocked(uuid)) return
      quest.getTasks().getEntries().forEach(record => {
        var task = record.getValue()
        if (!(task instanceof InventoryTask) || task.consume) return
        var taskId = record.getID()
        if (String(participant.PLAYER.progress.isTaskDone(questId, taskId).first()) === 'true') return
        task.onInventoryChange(participant, taskId, questId, inventory)
        task.detect(participant, taskId, questId)
      })
    })
  })
}

PlayerEvents.inventoryChanged(event => gsQueueQuestInventoryCheck(event.server, event.player.uuid, false))

var gsQuestScanTicks = 0
ServerEvents.tick(event => {
  if (++gsQuestScanTicks % 20 !== 0 || !Platform.isLoaded('bq_standard')) return
  var manager = Java.loadClass('funwayguy.betterquesting.questing.player.cache.QuestCacheManager').get()
  event.server.players.forEach(player => {
    var uuid = player.uuid
    var previous = gsQuestActiveLists.get(String(uuid))
    if (previous !== undefined && previous !== String(Array.from(manager.getCache(uuid).getActiveQuests()))) {
      gsQueueQuestInventoryCheck(event.server, uuid, false)
    }
  })
})

PlayerEvents.loggedOut(event => gsQuestActiveLists.delete(String(event.player.uuid)))

PlayerEvents.loggedIn(event => {
  if (!Platform.isLoaded('betterquesting')) return
  var uuid = event.player.uuid
  gsQueueQuestInventoryCheck(event.server, uuid, true)
  if (gsApplyChapterOrder()) {
    Java.loadClass('funwayguy.betterquesting.network.handlers.NetChapterSync').sendSync(event.player.uuid, [])
  }
  if (!Platform.isLoaded('ftblibrary') || !Platform.isLoaded('ftbteams')) return
  var player = event.player
  var marker = 'gregSingularityBqProgressImported'
  if (player.persistentData.getBoolean(marker)) return

  var teams = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api()
  if (!teams.isManagerLoaded()) return
  var team = teams.getManager().getTeamForPlayer(player).orElse(null)
  var resource = Java.loadClass('net.minecraft.world.level.storage.LevelResource')
  var directory = event.server.getWorldPath(resource.ROOT)['resolve(java.lang.String)']('ftbquests')
  var legacy = directory['resolve(java.lang.String)'](String(team ? team.getId() : uuid) + '.snbt')
  if (!legacy.toFile().isFile() && team) legacy = directory['resolve(java.lang.String)'](String(uuid) + '.snbt')
  if (!legacy.toFile().isFile()) return

  if (!gsBqMigrationTable) gsBqMigrationTable = JsonIO.read('config/betterquesting/ftb-migration.json')
  if (!gsBqMigrationTable) return
  var snapshot = Java.loadClass('dev.ftb.mods.ftblibrary.snbt.SNBT').tryRead(legacy)
  var completed = snapshot.getCompound('completed')
  var claimed = snapshot.getCompound('claimed_rewards')
  var playerKey = String(uuid).replace(/-/g, '') + ':'
  var sharedKey = '00000000000000000000000000000000:'
  var progress = Java.loadClass('funwayguy.betterquesting.questing.player.progress.ProgressManager').get().getProgress(uuid)
  var states = Java.loadClass('funwayguy.betterquesting.enums.EQuestState')
  var revBits = Number(Java.loadClass('funwayguy.betterquesting.storage.IDatabase').REF_OFFSET)
  var total = 0
  for (var oldId of Object.keys(gsBqMigrationTable)) {
    var entry = gsBqMigrationTable[oldId]
    var questId = Number(entry.id)
    var finished = completed.contains(oldId)
    for (var taskIndex = 0; taskIndex < entry.tasks.size(); taskIndex++) {
      if (finished || completed.contains(String(entry.tasks.get(taskIndex)))) {
        progress.setTaskDone(questId, taskIndex << revBits, true)
      }
    }
    if (!finished) continue
    total++
    progress.setQuestDone(questId, true)
    var allClaimed = true
    for (var rewardIndex = 0; rewardIndex < entry.rewards.size(); rewardIndex++) {
      var reward = String(entry.rewards.get(rewardIndex))
      var nativeReward = rewardIndex << revBits
      if (claimed.contains(playerKey + reward) || claimed.contains(sharedKey + reward)) {
        progress.setRewardClaimed(questId, nativeReward, true)
      }
      if (String(progress.hasClaimedReward(questId, nativeReward).first()) !== 'true') allClaimed = false
    }
    progress.setQuestState(questId, allClaimed ? states.COMPLETED : states.UNCLAIMED)
  }
  Java.loadClass('funwayguy.betterquesting.questing.SaveHandler').get().markDirty()
  player.persistentData.putBoolean(marker, true)
  Java.loadClass('funwayguy.betterquesting.network.handlers.NetProgressSync').syncAllProgress(uuid)
  console.info('[GregSingularity] Transferred ' + total + ' completed quests to Better Questing for ' + player.username)
})
