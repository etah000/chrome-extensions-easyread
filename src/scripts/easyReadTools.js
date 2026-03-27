export const ALL_RECORDS_NAME = "allRecords";
export const READ_LATERS_NAME = "readLaters";
export const READ_STATUS_UNREAD = 0;
export const READ_STATUS_READING = 1;
export const READ_STATUS_READED = 2;
export const NOTES_NAME = "notes";

// storage.
export const UPDATE_STATUS_YES = 0;
export const UPDATE_STATUS_NO = 1;
export const KEYCHAIN_SEPARATOR = "__EasyReadSeparator__";

export function getKey(url) {
  if (!url || typeof url !== 'string')
    return '';
  else
    return url.split('#')[0].toLowerCase().trim();
}

export function hasAnchor(url) {
  if (!url || typeof url !== 'string')
    return false;
  else
    return url.includes('#');
}

// en-US
// console.log(formatDate(1621760400000));  // export: "5/23/2021, 12:00:00 AM"
// fr-FR
// console.log(formatDate(1621760400000));  // export: "23/05/2021 à 00:00:00"
export function formatDate(timestamp) {
  const dateObj = new Date(timestamp);
  const formattedDate = dateObj.toLocaleString(chrome.i18n.getUILanguage(), { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  return formattedDate;
}

// return: 2023-05-23
export function formatDateAsFileName(timestamp) {
  const dateObj = new Date(timestamp);
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  const formattedDate = `${year}-${month}-${day}`;
  return formattedDate;
}

export function convertToValidFileName(text) {
  if(text && typeof text === 'string') {
    const maxLength = 255;

    const invalidCharsRegex = /[<>:"/\\|?*\x00-\x1F]/g;
    const fileName = text.replace(invalidCharsRegex, '');

    const truncatedFileName = fileName.slice(0, maxLength);
    return truncatedFileName;
  }
  else {
    return '';
  }
}


export function sortDateTimeList(datetimes) {
  return datetimes.sort((a, b) => (new Date(b) - new Date(a)));
}

export function isSupportedScheme(url) {
  return url.startsWith('http');
}

export function isByHuman(datetimes) {
  if (datetimes && datetimes.length > 0) {
    const maxDatetime = new Date(Math.max(...datetimes));
    if ((Date.now() - maxDatetime.getTime()) > 60000) {
      return true;
    }
    return false;
  }
}

export function getMessageForLocales(name, placeHolder) {
  if (placeHolder) {
    return chrome.i18n.getMessage(name, placeHolder);
  }
  else {
    return chrome.i18n.getMessage(name);
  }
}

function padZero(num, length = 2) {
  var padded = num.toString();
  while (padded.length < length) {
    padded = "0" + padded;
  }
  return padded;
}

export function getNowDateTimeString() {
  var currentDate = new Date();
  var timestamp = currentDate.getFullYear().toString() +
    padZero(currentDate.getMonth() + 1) +
    padZero(currentDate.getDate()) +
    padZero(currentDate.getHours()) +
    padZero(currentDate.getMinutes()) +
    padZero(currentDate.getSeconds()) +
    padZero(currentDate.getMilliseconds(), 3);
  return timestamp;
}

export function generateRandomId() {
  return ((new Date().getTime()) + Math.random().toFixed(4)) * 10000;
}

export function exportToJsonFile(data, filename) {
  exportToFile(data, filename, 'application/json', (data) => {
    return JSON.stringify(data, null, 2);
  });
}

export function exportToMarkdownFile(data, filename) {
  exportToFile(data, filename, 'text/markdown');
}

function exportToFile(data, filename, filetype, convertDataCallback) {
  if(data) {
    if(convertDataCallback) {
      data = convertDataCallback(data);
    }
    const blob = new Blob([data], { type: filetype });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(url);
  }
}

const _storage = chrome.storage.local;
const READ_LATER_BOOKMARK_FOLDER_NAME = "EasyReadSync";
const READ_LATER_BOOKMARK_PARENT_ID = "2";
const READ_LATER_BOOKMARK_META_SEPARATOR = " __EasyReadMeta__ ";

function bookmarksGetTree() {
  return chrome.bookmarks.getTree();
}

function bookmarksGetChildren(id) {
  return chrome.bookmarks.getChildren(id);
}

function bookmarksCreate(bookmark) {
  return chrome.bookmarks.create(bookmark);
}

function bookmarksUpdate(id, changes) {
  return chrome.bookmarks.update(id, changes);
}

function bookmarksRemove(id) {
  return chrome.bookmarks.remove(id);
}

function bookmarksRemoveTree(id) {
  return chrome.bookmarks.removeTree(id);
}

function encodeReadLaterBookmarkTitle(item) {
  const metadata = {
    title: item.title || item.url || "",
    createDateTime: item.createDateTime || Date.now(),
    position: item.position || null
  };
  return `${metadata.title}${READ_LATER_BOOKMARK_META_SEPARATOR}${encodeURIComponent(JSON.stringify(metadata))}`;
}

function decodeReadLaterBookmarkTitle(title, fallbackTitle, dateAdded) {
  const defaultValue = {
    title: fallbackTitle || title || "",
    createDateTime: dateAdded || Date.now(),
    position: null
  };

  if (!title || typeof title !== "string") {
    return defaultValue;
  }

  const separatorIndex = title.lastIndexOf(READ_LATER_BOOKMARK_META_SEPARATOR);
  if (separatorIndex < 0) {
    return {
      ...defaultValue,
      title
    };
  }

  try {
    const readableTitle = title.slice(0, separatorIndex) || fallbackTitle || "";
    const encodedMeta = title.slice(separatorIndex + READ_LATER_BOOKMARK_META_SEPARATOR.length);
    const metadata = JSON.parse(decodeURIComponent(encodedMeta));
    return {
      title: metadata.title || readableTitle || fallbackTitle || "",
      createDateTime: metadata.createDateTime || dateAdded || Date.now(),
      position: metadata.position || null
    };
  } catch (e) {
    return {
      ...defaultValue,
      title: fallbackTitle || title
    };
  }
}

async function findOtherBookmarksFolder(rootChildren) {
  const localizedTitles = new Set([
    "Other bookmarks",
    "Other favorites",
    "其他书签",
    "其他收藏夹"
  ]);

  return rootChildren.find((node) => node.id === READ_LATER_BOOKMARK_PARENT_ID) ||
    rootChildren.find((node) => localizedTitles.has(node.title)) ||
    rootChildren.find((node) => !node.url && node.id !== "1" && node.title !== "Bookmarks bar" && node.title !== "书签栏" && node.title !== "收藏夹栏") ||
    null;
}

async function cleanupDuplicateReadLaterFolders(rootChildren, targetParentId, targetFolderId) {
  const duplicateFolders = rootChildren
    .flatMap((node) => (node.children || []).map((child) => ({ parentId: node.id, child })))
    .filter(({ parentId, child }) =>
      parentId !== targetParentId &&
      !child.url &&
      child.title === READ_LATER_BOOKMARK_FOLDER_NAME
    );

  for (let i = 0; i < duplicateFolders.length; ++i) {
    const duplicateFolder = duplicateFolders[i].child;
    const children = await bookmarksGetChildren(duplicateFolder.id);
    for (let j = 0; j < children.length; ++j) {
      const child = children[j];
      if (child.url && isSupportedScheme(child.url)) {
        await upsertReadLaterItemToFolder(bookmarkNodeToReadLaterItem(child), targetFolderId);
      }
    }
    await bookmarksRemoveTree(duplicateFolder.id);
  }
}

async function ensureReadLaterBookmarkFolder() {
  const tree = await bookmarksGetTree();
  const rootChildren = tree && tree[0] && tree[0].children ? tree[0].children : [];
  const otherBookmarksFolder = await findOtherBookmarksFolder(rootChildren);

  if (!otherBookmarksFolder) {
    throw new Error("EasyReadSync: unable to locate the browser's Other bookmarks folder.");
  }

  const otherChildren = otherBookmarksFolder && otherBookmarksFolder.children
    ? otherBookmarksFolder.children
    : await bookmarksGetChildren(otherBookmarksFolder.id);
  let folder = otherChildren.find((node) => !node.url && node.title === READ_LATER_BOOKMARK_FOLDER_NAME);
  if (!folder) {
    folder = await bookmarksCreate({
      parentId: otherBookmarksFolder.id,
      title: READ_LATER_BOOKMARK_FOLDER_NAME
    });
  }
  await cleanupDuplicateReadLaterFolders(rootChildren, otherBookmarksFolder.id, folder.id);
  return folder;
}

function bookmarkNodeToReadLaterItem(node) {
  const metadata = decodeReadLaterBookmarkTitle(node.title, node.title, node.dateAdded);
  return {
    bookmarkId: node.id,
    key: getKey(node.url),
    url: node.url,
    title: metadata.title || node.title,
    createDateTime: metadata.createDateTime || node.dateAdded || Date.now(),
    position: metadata.position || null,
    status: READ_STATUS_UNREAD
  };
}

async function getReadLaterBookmarkNodes() {
  const folder = await ensureReadLaterBookmarkFolder();
  const children = await bookmarksGetChildren(folder.id);
  return children.filter((node) => !!node.url && isSupportedScheme(node.url));
}

async function syncLocalReadLatersToBookmarks() {
  const result = await _storage.get([READ_LATERS_NAME]);
  const localReadLaters = result[READ_LATERS_NAME];
  if (!Array.isArray(localReadLaters) || localReadLaters.length === 0) {
    return;
  }

  const unreadItems = localReadLaters.filter((item) => item && item.url && item.status !== READ_STATUS_READED);
  for (let i = 0; i < unreadItems.length; ++i) {
    await upsertReadLaterItem(unreadItems[i]);
  }
  await _storage.remove(READ_LATERS_NAME);
}

async function replaceReadLaterBookmarks(items) {
  const folder = await ensureReadLaterBookmarkFolder();
  const children = await bookmarksGetChildren(folder.id);
  for (let i = 0; i < children.length; ++i) {
    if (children[i].url) {
      await bookmarksRemove(children[i].id);
    }
  }

  if (Array.isArray(items)) {
    for (let i = 0; i < items.length; ++i) {
      const item = items[i];
      if (item && item.url && item.status !== READ_STATUS_READED) {
        await bookmarksCreate({
          parentId: folder.id,
          title: encodeReadLaterBookmarkTitle(item),
          url: item.url
        });
      }
    }
  }
}

async function upsertReadLaterItemToFolder(item, folderId) {
  if (!item || !item.url || !isSupportedScheme(item.url)) {
    return null;
  }

  const children = await bookmarksGetChildren(folderId);
  const itemKey = getKey(item.url);
  const matchedNode = children.find((node) => node.url && getKey(node.url) === itemKey);
  const title = encodeReadLaterBookmarkTitle(item);

  if (matchedNode) {
    await bookmarksUpdate(matchedNode.id, {
      title,
      url: item.url
    });
    return matchedNode.id;
  }

  const bookmark = await bookmarksCreate({
    parentId: folderId,
    title,
    url: item.url
  });
  return bookmark.id;
}

async function upsertReadLaterItem(item) {
  const folder = await ensureReadLaterBookmarkFolder();
  return upsertReadLaterItemToFolder(item, folder.id);
}

export async function getReadLaterItems() {
  await syncLocalReadLatersToBookmarks();
  const nodes = await getReadLaterBookmarkNodes();
  return nodes.map(bookmarkNodeToReadLaterItem);
}

export async function getReadLaterItemByKey(pageKey) {
  const items = await getReadLaterItems();
  return items.find((item) => item.key === pageKey) || null;
}

export async function addReadLaterByTab(tab) {
  const key = getKey(tab.url);
  const items = await getReadLaterItems();
  const exists = items.find((item) => item.key === key);
  if (exists) {
    return {
      status: false,
      message: getMessageForLocales("popup_page_message_duplicate_readlaters")
    };
  }

  const item = {
    key,
    url: tab.url,
    title: tab.title,
    createDateTime: Date.now(),
    status: READ_STATUS_UNREAD
  };
  await upsertReadLaterItem(item);
  return {
    status: true,
    message: items.length === 0
      ? getMessageForLocales("popup_page_message_readlaters_firsttime")
      : getMessageForLocales("popup_page_message_readlaters_added")
  };
}

export async function removeReadLaterByKey(pageKey) {
  const nodes = await getReadLaterBookmarkNodes();
  const matchedNodes = nodes.filter((node) => getKey(node.url) === pageKey);
  for (let i = 0; i < matchedNodes.length; ++i) {
    await bookmarksRemove(matchedNodes[i].id);
  }
  return matchedNodes.length > 0;
}

export async function updateReadLaterPosition(pageKey, position) {
  const item = await getReadLaterItemByKey(pageKey);
  if (!item) {
    return false;
  }

  item.position = position;
  await upsertReadLaterItem(item);
  return true;
}

export async function clearReadLaters() {
  await replaceReadLaterBookmarks([]);
}

function keyChainSplit(keyChain) {
  return keyChain.split(KEYCHAIN_SEPARATOR);
}
export function keyChainGenerate(keys) {
  return keys.join(KEYCHAIN_SEPARATOR);
}

// keys: a key chain like allRecords[KEYCHAIN_SEPARATOR]datetimes
// callback: Query the value of the keyChain;
//      <return> callback(queryValue);
//        if KEYCHAIN_SEPARATOR == "."
//        queryValue: 
//          if keyChain == "exist_key0" , queryValue:
//                return { "exist_key0": it'sValue }
//          if keyChain == "not_exist_key0" , queryValue:
//                return {}
//          if keyChain == "exist_key0.exist_key1" , queryValue:
//                return { "exist_key1": it'sValue }
//          if keyChain == "exist_key0.not_exist_key1" , queryValue:
//                return {}
//          if keyChain == "exist_key0.not_exist_key1...not_exist_keyN" , queryValue:
//                return {}
// - suggest: in the callback, use the queryValue[key] to check is it available.
// - <return>: updateBlock = { status:UPDATE_STATUS_*, value:[object], message:[string][optional], callback_onUpdated }
//          if update, status = UPDATE_STATUS_YES, the path exist_key0.not_exist_key1 will auto create.
//          if not update, status = UPDATE_STATUS_NO
// context: pass the params;
export async function updateStorageJsonData(keyChain, callback, context) {
  const keyArray = keyChainSplit(keyChain);
  if (keyArray && keyArray.length > 0) {
    const key0 = keyArray[0];

    await _storage.get([key0], (result) => {
      // console.log("key0=" + key0);
      // console.log(result);
      var obj = {};
      if (!result[key0]) {
        obj = { [key0]: null };
      } else {
        obj = result;
      }
      function getValue(keys) {
        var value = result;
        for (var i = 0; i < keys.length; i++) {
          if (!value[keys[i]]) {
            return {};
          }
          value = value[keys[i]];
        }
        if (keys.length > 0)
          return { [keys[keys.length - 1]]: value };
        else
          return value;
      }
      function setValue(keys, newValue) {
        var value = obj;
        for (var i = 0; i < keys.length - 1; i++) {
          if (!value[keys[i]]) {
            value[keys[i]] = {};
          }
          value = value[keys[i]];
        }
        value[keys[keys.length - 1]] = newValue;
      }
      let updateBlock = null;
      if (callback) {
        // console.log(getValue(keyArray));
        updateBlock = callback(getValue(keyArray), context);
      };
      if (updateBlock && updateBlock.status == UPDATE_STATUS_YES) {
        setValue(keyArray, updateBlock.value);
        _storage.set(obj, () => {
          // console.log("['" + key0 + "']:Updated:");
          // console.log(obj);
          if (updateBlock.callback_onUpdated) {
            updateBlock.callback_onUpdated(true, obj, context);
          }
        });
      } else {
        let msg = "";
        if (updateBlock && updateBlock["message"]) {
          msg = updateBlock["message"];
        }
        // console.log("Nothing updated. Message: " + msg);
        if (updateBlock && updateBlock.callback_onUpdated) {
          updateBlock.callback_onUpdated(false, null, context);
        }
      }
    });
  }
}

// keyChain: like allRecords[KEYCHAIN_SEPARATOR][pageUrl]
export function removeStorageJsonData(keyChain, callback) {
  const keyArray = keyChainSplit(keyChain);
  if (keyArray) {
    const key0 = keyArray[0];
    if (key0 === READ_LATERS_NAME) {
      clearReadLaters().then(() => {
        if (callback) { callback(); }
      });
      return;
    }
    if (keyArray.length == 1) {
      _storage.remove(key0, () => {
        if (callback) { callback(); }
        console.log("Removed: key:" + key0 + " removed from the storage.");
      });
    } else if (keyArray.length > 1) {
      _storage.get([key0], (result) => {
        var obj = result;
        function remove(keys) {
          var value = obj;
          for (var i = 0; i < keys.length - 1; i++) {
            value = value[keys[i]];
          }
          delete value[keys[keys.length - 1]];
        }
        remove(keyArray);
        _storage.set(obj, () => {
          if (callback) { callback(); }
          console.log("Removed: keyChain:" + keyChain);
        });
      });
    }
  } else {
    if (callback) { callback(); }
    console.log("Nothing to removed: keyChain:" + keyChain);
  }
}

// keyChain: null=all; like allRecords[KEYCHAIN_SEPARATOR][pageUrl]
// callback: Query the value of the keyChain;
//      void callback(queryValue);
//        if KEYCHAIN_SEPARATOR == "."
//        queryValue: 
//          if keyChain == "exist_key0" , queryValue:
//                return { "exist_key0": it'sValue }
//          if keyChain == "not_exist_key0" , queryValue:
//                return {}
//          if keyChain == "exist_key0.exist_key1" , queryValue:
//                return { "exist_key1": it'sValue }
//          if keyChain == "exist_key0.not_exist_key1" , queryValue:
//                return {}
//          if keyChain == "exist_key0.not_exist_key1...not_exist_keyN" , queryValue:
//                return {}
// - suggest: in the callback, use the queryValue[key] to check is it available.
// context: pass the params;
export async function getStorageJsonData(keyChain, callback, context) {
  if (!keyChain) {
    const result = await _storage.get(null);
    result[READ_LATERS_NAME] = await getReadLaterItems();
    if (callback) { callback(result, context); }
  } else {
    const keyArray = keyChainSplit(keyChain);
    if (keyArray) {
      const key0 = keyArray[0];
      if (key0 === READ_LATERS_NAME) {
        const result = { [READ_LATERS_NAME]: await getReadLaterItems() };
        if (callback) { callback(result, context); }
        return;
      }
      await _storage.get([key0], (result) => {
        if (keyArray.length == 1) {
          if (callback) { callback(result, context); }
        } else {
          function getValue(keys) {
            var value = result;
            for (var i = 0; i < keys.length; i++) {
              if (!value[keys[i]]) {
                return {};
              }
              value = value[keys[i]];
            }
            if (keys.length > 0)
              return { [keys[keys.length - 1]]: value };
            else
              return value;
          }
          if (callback) { callback(getValue(keyArray), context); }
        }
      });
    }
  }
}

export async function mergeStorageJsonData(data, callback) {
  if (!data) {
    console.log("mergeStorageJsonData: data is null.");
    if(callback) {
      callback({ "status": false });
    }
    return;
  }
  try {
    var startDateTime = new Date();
    var counterAllRecordsDuplicateItems = 0;
    var counterAllRecordsMergeItems = 0;
    var counterReadLatersMergeItems = 0;
    var counterNotesDuplicateItems = 0;
    var counterNotesMergeItems = 0;

    var newAllRecords = data[ALL_RECORDS_NAME];
    var newReadLaters = data[READ_LATERS_NAME];
    var newNotes = data[NOTES_NAME];
    _storage.get(null).then(async (result) => {
      // merge all records.
      if (newAllRecords) {
        if(!result[ALL_RECORDS_NAME]) {
          result[ALL_RECORDS_NAME] = {};
        }

        for (let rawKey in newAllRecords) {
          const key = getKey(rawKey);
          let oldItem = result[ALL_RECORDS_NAME][key];
          const newItem = newAllRecords[key];
          if (!oldItem) {
            result[ALL_RECORDS_NAME][key] = newAllRecords[key];
            ++counterAllRecordsMergeItems;
          }
          else {
            // merge items.
            oldItem["url"] = newItem["url"];
            oldItem["title"] = newItem["title"];
            oldItem["position"] = newItem["position"];
            const newDateTimes = newItem["datetimes"];
            const length = newDateTimes.length;
            for (let i = 0; i < length; ++i) {
              const datetime = newDateTimes[i];
              if (!oldItem["datetimes"].includes(datetime)) {
                oldItem["datetimes"].push(datetime);
              }
            } 
            oldItem["datetimes"].sort((a, b) => a - b);
            result[ALL_RECORDS_NAME][key] = oldItem;
            ++counterAllRecordsDuplicateItems;
          }
        }
      }
      // merge readLaters.
      if (newReadLaters) {
        const oldReadLaters = await getReadLaterItems();
        const mergedReadLaters = [...oldReadLaters];
        const length = newReadLaters.length;
        for (var i = 0; i < length; ++i) {
          var item = newReadLaters[i];
          if (item && item.url) {
            const itemKey = getKey(item.url);
            const exists = mergedReadLaters.find((oldItem) => oldItem.key === itemKey);
            if (!exists) {
              mergedReadLaters.push(item);
              ++counterReadLatersMergeItems;
            }
          }
        }
        await replaceReadLaterBookmarks(mergedReadLaters);
      }
      // merge notes.
      if(newNotes) {
        if(!result[NOTES_NAME]) {
          result[NOTES_NAME] = [];
        }

        for (let rawKey in newNotes) {
          const key = getKey(rawKey);
          let oldItem = result[NOTES_NAME][key];
          const newItem = newNotes[key];
          if (!oldItem) {
            result[NOTES_NAME][key] = newNotes[key];
            ++counterNotesMergeItems;
          }
          else {
            // merge items.
            oldItem["url"] = newItem["url"];
            oldItem["title"] = newItem["title"];
            oldItem["createDateTime"] = oldItem["createDateTime"] < newItem["createDateTime"] ? oldItem["createDateTime"] : newItem["createDateTime"];
            const newNotes = newItem["notes"];
            const length = newNotes.length;
            for (let i = 0; i < length; ++i) {
              const newNote = newNotes[i];
              let oldNoteFound = oldItem["notes"].find((n) => n.id === newNote.id)
              if (oldNoteFound) {
                if(oldNoteFound["createDateTime"] < newNote["createDateTime"]) {
                  for(let jsonName in oldNoteFound) {
                    if(jsonName !== "id" && oldNoteFound.hasOwnProperty(jsonName)) {
                      oldNoteFound[jsonName] = newNote[jsonName];
                    }
                  }
                }
              }
              else {
                oldItem["notes"].push(newNote);
              }
            }
            oldItem["notes"].sort((a, b) => a["createDateTime"] - b["createDateTime"]);
            result[NOTES_NAME][key] = oldItem;
            ++counterNotesDuplicateItems;
          }
        }
      }

      delete result[READ_LATERS_NAME];
      _storage.set(result).then(() => {
        if(callback) {
          callback({
            "status": true,
            "newStorage": result,
            "counterAllRecordsDuplicateItems": counterAllRecordsDuplicateItems,
            "counterAllRecordsMergeItems": counterAllRecordsMergeItems,
            "counterReadLatersMergeItems": counterReadLatersMergeItems,
            "counterNotesDuplicateItems": counterNotesDuplicateItems,
            "counterNotesMergeItems": counterNotesMergeItems,
            "takeMilliseconds": (new Date() - startDateTime)
          });
        }
      });
    });
  } catch(e) {
    if(callback) {
      callback({
        "status": false,
        "error": e
      });
    }
  }
}

export async function replaceStorageJsonData(data, callback) {
  if (!data) {
    console.log("replaceStorageJsonData: data is null.");
    if(callback) {
      callback({ "status": false });
    }
    return;
  }
  try {
    var startDateTime = new Date();
    _storage.get(null).then(async (result) => {
      const nextStorageData = { ...data };
      const nextReadLaters = nextStorageData[READ_LATERS_NAME];
      delete nextStorageData[READ_LATERS_NAME];
      await replaceReadLaterBookmarks(nextReadLaters || []);
      _storage.set(nextStorageData).then(() => {
        if(callback) {
          callback({
            "status": true,
            "oldStorage": result,
            "newStorage": data,
            "takeMilliseconds": (new Date() - startDateTime)
          });
        }
      });
    });
  } catch(e) {
    if(callback) {
      callback({
        "status": false,
        "error": e
      });
    }
  }
}

export function clearAllStorage(callback) {
  _storage.clear(async () => {
    await clearReadLaters();
    if (callback) { callback() }
  });
}

export async function updateBudgeText() {
  const list = await getReadLaterItems();
  let unreadCount = 0;
  let badgeText = "";
  for (let i = 0; i < list.length; ++i) {
    if (!list[i].status || list[i].status == READ_STATUS_UNREAD) {
      ++unreadCount;
    }
  }
  if (unreadCount && unreadCount > 0) {
    badgeText = unreadCount.toString();
  }
  chrome.action.setBadgeText({
    text: badgeText
  });
  chrome.action.setBadgeTextColor({
    color: "#6c5004"
  });
  chrome.action.setBadgeBackgroundColor({
    color: "#ffe803"
  });
}

/** ------- Markdown ------- **/

/**
 * Convert notes to markdown files
 * @param {Array} data ["pageKey1": {...noteInfo...}, "pageKey2": {...noteInfo...}]
 * @param {string} mdTemplate markdown template, with {notesSection} to replace notes section.
 * @param {string} mdNotesSectionTemplate notes section template, with loop to page's notes.
 * */
export function convertNotesToMarkdownFiles(data, mdTemplate, mdNotesSectionTemplate) {
  let files = [];
  if(data) {
    for(let key in data) {
      if(data.hasOwnProperty(key)) {
        const item = data[key];
        const fileName = formatDateAsFileName(item["createDateTime"]) + "_" + convertToValidFileName(item["title"]) + ".md";

        let markdown = "";
        if(mdTemplate) {
          markdown = mdTemplate;
          markdown = markdownTemplaceReplace(markdown, "title", item["title"]);
          markdown = markdownTemplaceReplace(markdown, "url", item["url"]);
          markdown = markdownTemplaceReplace(markdown, "createDateTime", formatDate(item["createDateTime"]));
        }
        if(mdNotesSectionTemplate) {      
          let notesSection = "";
          if(item["notes"]) {          
            for(let i = 0; i < item["notes"].length; ++i) {
              const note = item["notes"][i];
              let notesSectionItem = mdNotesSectionTemplate;
              notesSectionItem = markdownTemplaceReplace(notesSectionItem, "createDateTime", formatDate(note["createDateTime"]))
              notesSectionItem = markdownTemplaceReplace(notesSectionItem, "selectionText", decodeURIComponent(note["selectionText"]))
              notesSection += notesSectionItem;
            }
          }
          markdown = markdown.replace("{notes_section}", notesSection);
        }
        files.push({"name": fileName, "content": markdown} );
      }
    }
  }
  return files;
}

function markdownTemplaceReplace(template, key, value) {
  var regex = new RegExp("\\$" + key + "\\$", "g");
  template = template.replace(regex, value);
  return template;
}

/**
 * Get the scroll bar progress
 * @returns {string} Scroll bar progress
 */
export function getScrollProgress() {
  // Get page height
  const pageHeight = document.documentElement.scrollHeight;
  // Get visible area height
  const windowHeight = window.innerHeight;
  // Get scroll bar position
  const scrollPosition = window.scrollY;
  // Calculate scroll bar progress
  const progress = (scrollPosition / (pageHeight - windowHeight)) * 100;
  return progress;
}

/**
* Set the scroll bar progress
* @param {number} progress Scroll bar progress
*/
export function setScrollProgress(progress) {
  const pageHeight = document.documentElement.scrollHeight;
  const windowHeight = window.innerHeight;
  const scrollPosition = (pageHeight - windowHeight) * (progress / 100);
  window.scrollTo(0, scrollPosition);
}

export function getScrollPosition() {
  let postion = {
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    progress: getScrollProgress()
  }
  return postion;
}

export function setScrollPostion(postion) {
  window.scroll({
    left: postion.scrollX,
    top: postion.scrollY,
    behavior: 'smooth'
  });
}

// Define a module called Config
const configs = (function () {
  // Define a private variable to store configuration values
  let _configs;

  // Define a private method for loading configuration values from LocalStorage
  function loadConfigFromLocalStorage() {
    /*
      const savedConfig = localStorage. getItem('configs');
      if (savedConfig) {
        return JSON.parse(savedConfig);
      } else {
        return {};
      }*/
    return {};
  }

  // Define a private method for merging configuration objects
  function mergeConfig(configObj) {
    // Load configuration values from LocalStorage
    const savedConfig = loadConfigFromLocalStorage();

    // Merge configuration objects, where values stored in LocalStorage have higher priority
    return Object.assign({}, configObj, savedConfig);
  }

  // Define a public method for initializing the configuration object
  function init(configObj) {
    // If the configuration object has been initialized, return directly
    if (_configs) {
      return;
    }

    // Merge configuration object
    _configs = mergeConfig(configObj);
  }

  // Define a public method for getting configuration objects
  function getConfigs() {
    return _configs;
  }

  // return public method
  return {
    init,
    getConfigs
  };
})();

// Initialize the configuration object globally
configs.init({
  IsAutoRecordedEnabled: false
});

export { configs };
