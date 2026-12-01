// JEI information pages for mechanics that recipes alone do not explain.
JEIEvents.information(event => {
  const lines = (key, count) => {
    const out = []
    for (let i = 1; i <= count; i++) out.push(Text.translate('jei.gregsingularity.' + key + '.' + i))
    return out
  }
  event.addItem('gtceu:gregsingularity_tarred_cloth', lines('tarred_cloth', 3))
  event.addItem(['gtceu:tin_single_cable', 'gtceu:red_alloy_single_cable'], lines('first_cable', 2))
  // Framed variants count too: framed_compacting_drawers_3 shares storage like plain compacting drawers.
  event.addItem(/^storagedrawers:(?!.*compacting).*_drawers_\d$/, lines('drawer_lock', 3))
  event.addItem(/^storagedrawers:.*compacting.*_drawers_\d$/, lines('drawer_lock_compacting', 3))
})
