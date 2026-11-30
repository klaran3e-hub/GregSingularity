JEIEvents.hideItems(event => {
  // The glass batch lost its recipe when glass returned to plain sand smelting.
  event.hide('gtceu:gregsingularity_glass_batch')
  // GT-- heavy ingots have no source; their plates and chips are not used anywhere in the pack.
  if (Platform.isLoaded('gtnn')) {
    event.hide(/^gtnn:heavy_(ingot|plate)_t[1-4]$/)
    event.hide(/^gtnn:t[1-4]_chip$/)
  }
})
