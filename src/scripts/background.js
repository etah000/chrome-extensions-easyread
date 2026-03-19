import * as easyReadTools from './easyReadTools.js';

/*
(function () {
  console.log(easyReadTools.configs.getConfigs().IsAutoRecordedEnabled);
})()
*/

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab && tab.status === 'complete') {
      console.log("chrome.tabs.onActivated.callback = " + tab.url);
      if (easyReadTools.isSupportedScheme(tab.url)) {
        autoRecordCurrentPage(tab);
      }
    }
  });
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo && changeInfo.status === 'complete') {
    if (easyReadTools.isSupportedScheme(tab.url)) {
      autoRecordCurrentPage(tab);
      if (!easyReadTools.hasAnchor(tab.url)) {
        setTabScroll(tab);
      }
    }
  }
});

chrome.runtime.onStartup.addListener(() => {
  easyReadTools.updateBudgeText();
});
chrome.runtime.onInstalled.addListener((details) => {
  easyReadTools.updateBudgeText();
  installContextMenus();
});

function autoRecordCurrentPage(tab) {
  if (!easyReadTools.configs.getConfigs().IsAutoRecordedEnabled) {
    return;
  }
}

// add a Listener to add
// receive the page position.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const tab = sender.tab;
  if (tab) {
    const pageKey = easyReadTools.getKey(tab.url);
    if (message && message.position) {
      if (easyReadTools.isSupportedScheme(tab.url)) {
        easyReadTools.updateReadLaterPosition(pageKey, message.position);
      }
    }
    if (sendResponse) {
      sendResponse("success");
    }
  }
  // https://developer.chrome.com/docs/extensions/mv3/messaging/
  // If you want to asynchronously use sendResponse(), add return true; to the onMessage event handler.
  // return true;
});

async function setTabScroll(tab) {
  try {
    if (tab) {
      const pageKey = easyReadTools.getKey(tab.url);
      const readLaterItem = await easyReadTools.getReadLaterItemByKey(pageKey);
      if (readLaterItem && readLaterItem.position) {
        let msg = {
          "command": "setScroll",
          "position": readLaterItem.position
        };
        try {
          await chrome.tabs.sendMessage(tab.id, msg);
        } catch (e) {
          console.log(e);
        }
      }
    }
  }
  catch (e) {
    console.log(e);
  }
}

function installContextMenus() {
  chrome.contextMenus.create({
    title: easyReadTools.getMessageForLocales("contextMenus_title_page_addReadLater"),
    contexts: ["page"],
    id: "page"
  });

  chrome.contextMenus.create({
    title: easyReadTools.getMessageForLocales("contextMenus_title_selection_addNote"),
    contexts: ["selection"],
    id: "selection"
  });
}

chrome.contextMenus.onClicked.addListener(contextMenusOnClick);
function contextMenusOnClick(info) {
  switch (info.menuItemId) {
    case 'page':
      addReadLater();
      break;
    case 'selection':
      addNotesSelection(info.selectionText);
      break;
    default:
      console.log('No match context menus.');
  }
}

async function addReadLater() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs && tabs.length > 0) {
    const tab = tabs[0];
    if (easyReadTools.isSupportedScheme(tab.url)) {
      await easyReadTools.addReadLaterByTab(tab);
      easyReadTools.updateBudgeText();
    };
  }
}

function updateStorageCallback_addNotes(queryValue, context) {
  let result = { status: easyReadTools.UPDATE_STATUS_NO, value: null, message: "" };
  // queryValue == {} or {thePageKey : it's value}
  // console.log(queryValue);
  let oldValue = queryValue[context.key];
  if (oldValue && oldValue["notes"] && oldValue["notes"].length > 0) {
      oldValue["notes"] = [...oldValue["notes"], {"id":easyReadTools.generateRandomId(), "selectionText": context.value, "createDateTime": Date.now()}];
      result.value = oldValue;
      result.status = easyReadTools.UPDATE_STATUS_YES;
  }
  else {
    // create new
    let newValue = { title: context.tab.title, url: context.tab.url, "createDateTime": Date.now(),
      notes: [{"id":easyReadTools.generateRandomId(), "selectionText": context.value, "createDateTime": Date.now()}] };
    result.value = newValue;
    result.status = easyReadTools.UPDATE_STATUS_YES;
  }
  return result;
}

async function addNotesSelection(selectionText) {
  if(selectionText && selectionText.length > 0) {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs.length > 0) {
      const tab = tabs[0];
      const pageKey = easyReadTools.getKey(tab.url);
      if (easyReadTools.isSupportedScheme(tab.url)) {
        const keyChain = easyReadTools.keyChainGenerate([easyReadTools.NOTES_NAME, pageKey]);
        easyReadTools.updateStorageJsonData(keyChain, updateStorageCallback_addNotes, {
          key: pageKey,
          tab: tab,
          value: encodeURIComponent(selectionText)
        });
      }
    }
  }
}
