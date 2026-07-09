// Background service worker (MV3)
// 点击扩展图标时在新标签页打开工作台（主入口：新标签页不再被自动占用，需点击扩展图标打开）
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('src/newtab/index.html') })
})

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[Travel Ticket] 已安装，欢迎使用旅游票根卡片生成器')
  }
})
