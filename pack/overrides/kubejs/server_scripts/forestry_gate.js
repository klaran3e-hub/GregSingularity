;(function () {
  const permit = 'gtceu:gregsingularity_hv_commissioning_report'
  const permitKey = 'GTIBDForestryPermit'
  const controlled = [
    'forestry:bee_chest', 'forestry:analyzer',
    'forestry:carpenter', 'forestry:centrifuge', 'forestry:squeezer', 'forestry:fermenter',
    'forestry:bottler', 'forestry:moistener', 'forestry:fabricator', 'forestry:rainmaker',
    'forestry:alveary_plain', 'forestry:alveary_fan', 'forestry:alveary_heater',
    'forestry:alveary_hygro', 'forestry:alveary_sieve', 'forestry:alveary_stabiliser', 'forestry:alveary_swarmer'
  ]
  const teamsApi = Platform.isLoaded('ftbteams') ? Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI') : null

  // The permit belongs to the player's FTB team, so one HV report opens Forestry for every teammate.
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

  function grant(player) {
    const data = player.server.persistentData
    const permits = data.getCompound(permitKey)
    permits.putBoolean(owner(player), true)
    data.put(permitKey, permits)
  }

  function permits(player) {
    if (player.server.persistentData.getCompound(permitKey).getBoolean(owner(player))) return true
    // Permits granted before team storage were kept on the player.
    if (player.persistentData.getBoolean(permitKey)) {
      grant(player)
      return true
    }
    const inventory = player.getInventory()
    for (let index = 0; index < inventory.getContainerSize(); index++) {
      if (inventory.getItem(index).id === permit) {
        grant(player)
        return true
      }
    }
    return false
  }

  function check(event) {
    if (event.level.isClientSide() || permits(event.player)) return
    event.player.tell(Text.translate('gregsingularity.forestry.permit_needed'))
    event.cancel()
  }

  controlled.forEach(id => BlockEvents.rightClicked(id, check))
})()
