JEIEvents.hideItems(event => {
  if (Platform.isLoaded('gtse')) {
    event.hide(/^gtse:(ulv|lv|mv|uhv)_mob_simulator$/)
  }
  if (Platform.isLoaded('gtmthings')) {
    event.hide(/^gtmthings:creative_/)
    event.hide(/^gtmthings:(uhv|uev|uiv|uxv|opv)_(?:\d+a_)?wireless_(?:energy|laser)_/)
  }
})
