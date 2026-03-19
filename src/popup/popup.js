import * as easyReadTools from "../scripts/easyReadTools.js";

/* showMessages to notify users */
function showMessages(message) {
  document.getElementById("outputMesssages").textContent = message;
  setTimeout(function () {
    document.getElementById("outputMesssages").textContent = "";
  }, 3000);
}

/* -------- Popup Title -------- */

function onPageLoad_InitTitle() {
  document.getElementById("popupTitle").textContent = easyReadTools.getMessageForLocales("popup_page_title");
}

/* -------- Top Menu bar -------- */

function onPageLoad_InitTopMenuBar() {
  const btnAllRecords = document.getElementById("btnAllRecords");
  btnAllRecords.hidden = true;

  const btnSetting = document.getElementById("btnSetting");
  btnSetting.setAttribute("title", easyReadTools.getMessageForLocales("popup_page_top_menu_bar_setting_title"));
  btnSetting.addEventListener('click', async () => {
    chrome.tabs.create({ active: true, url: '/setting/setting.html' });
  });
}

/* -------- ReadLaters -------- */

async function renderReadLaters(queryValue, context) {
  let lists = queryValue[context.key];
  let unreadCount = 0;
  if (lists && lists.length > 0) {
    const template = document.getElementById('templateReadLater');
    const elements = new Set();

    for (let i = 0; i < lists.length; ++i) {
      let item = lists[i];
      if (item["status"] === easyReadTools.READ_STATUS_UNREAD
        || item["status"] === easyReadTools.READ_STATUS_READING) {
        ++unreadCount;
        const element = template.content.firstElementChild.cloneNode(true);

        const ckId = "checkbox_" + i;
        const checkBox = element.querySelector('input[type=checkbox]');
        checkBox.id = ckId;
        checkBox.value = item["key"];
        checkBox.addEventListener('change', async (e) => {
          if (e.target.checked) {
            const key = e.target.value;
            if (key) {
              const removed = await easyReadTools.removeReadLaterByKey(key);
              if (removed) {
                removeReadLatersStorageUpdated(true, null, { checkBoxId: e.target.id });
                await easyReadTools.updateBudgeText();
              } else {
                showMessages(easyReadTools.getMessageForLocales("popup_page_message_readlaters_remove_null"));
              }
            }
          }
        });

        const isHighlightItem = await isNeedHighlightCurrentPageInReadLaters(item["key"]);

        element.querySelector('label').setAttribute('for', ckId);
        element.querySelector('a').textContent = (isHighlightItem ? "👀 " : "") + item["title"];
        element.querySelector('a').href = item["url"];
        element.querySelector('a').setAttribute('title', item["title"]);

        const position = item["position"];
        if(position && position.progress) {
          element.querySelector('.progress').textContent = " (" + position.progress.toFixed(2) + "%)";
        }
        

        if (isHighlightItem) {
          element.classList.add('highlightLi');
        }

        elements.add(element);
      }
    }
    let olElement = document.querySelector('#outputReadLaters ol')
    olElement.innerHTML = '';
    olElement.append(...elements);
  }
  else {
    showMessages(easyReadTools.getMessageForLocales("popup_page_message_no_readlaters"));
  }
  document.getElementById("titleReadLaters").textContent = easyReadTools.getMessageForLocales("popup_page_total_pages", [unreadCount]);
  easyReadTools.updateBudgeText();
}

function addReadLatersStorageUpdated(updateStatus, updateData) {
  if (updateStatus) {
    renderReadLaters(updateData, { key: easyReadTools.READ_LATERS_NAME })
  }
}

function removeReadLatersStorageUpdated(updateStatus, updateData, context) {
  if (updateStatus) {
    setTimeout(() => {
      const liElement = document.getElementById(context.checkBoxId).parentElement;
      if (liElement) {
        const olElement = liElement.parentElement;
        olElement.removeChild(liElement);
        document.getElementById("titleReadLaters").textContent = easyReadTools.getMessageForLocales("popup_page_total_pages", [olElement.childNodes.length]);
      }
    }, 500);
  }
}

async function isNeedHighlightCurrentPageInReadLaters(key) {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs && tabs.length > 0) {
    const tab = tabs[0];
    const pageUrl = easyReadTools.getKey(tab.url);
    if (key == pageUrl) {
      return true;
    }
  }
  return false;
}

function onPageLoad_InitReadLaters() {
  document.getElementById("btnReadLaterText").textContent = easyReadTools.getMessageForLocales("popup_btn_read_later_text");

  const btnReadLater = document.getElementById("btnReadLater");
  btnReadLater.addEventListener('click', async () => {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs.length > 0) {
      const tab = tabs[0];
      if (easyReadTools.isSupportedScheme(tab.url)) {
        const result = await easyReadTools.addReadLaterByTab(tab);
        showMessages(result.message);
        if (result.status) {
          const updatedReadLaters = await easyReadTools.getReadLaterItems();
          addReadLatersStorageUpdated(true, { [easyReadTools.READ_LATERS_NAME]: updatedReadLaters });
          await easyReadTools.updateBudgeText();
        }
      };
    }
  });

  easyReadTools.getStorageJsonData(
    easyReadTools.keyChainGenerate([easyReadTools.READ_LATERS_NAME]),
    renderReadLaters, { key: easyReadTools.READ_LATERS_NAME });
}

/* -------- Notes -------- */

async function onPageLoad_InitNotes() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs && tabs.length > 0) {
    const tab = tabs[0];
    const pageUrl = easyReadTools.getKey(tab.url);
    if (easyReadTools.isSupportedScheme(pageUrl)) {
      easyReadTools.getStorageJsonData(
        easyReadTools.keyChainGenerate([easyReadTools.NOTES_NAME, pageUrl]),
        renderPageNotes,
        { key: pageUrl });
    }
  }
}

function renderPageNotes(queryValue, context) {
  let notesPage = queryValue[context.key];
  if (notesPage) {
    if (notesPage.notes && notesPage.notes.length > 0) {
      // display the outputNotes
      const outputNotesSeperator = document.getElementById("outputNotesSeperator");
      const outputNotes = document.getElementById("outputNotes");
      outputNotesSeperator.classList.remove("outputNotesSeperatorDefault");
      outputNotesSeperator.classList.add("outputNotesSeperator");
      outputNotes.classList.remove("outputNotesDefault");
      outputNotes.classList.add("outputNotes");

      const elements = new Set();
      for(var i = 0; i < notesPage.notes.length; i++) {
        const template = document.getElementById('templateNotes');
        const element = template.content.cloneNode(true);

        const noteItem = element.querySelector('.noteItem');
        noteItem.textContent = decodeURIComponent(notesPage.notes[i].selectionText);
        noteItem.setAttribute("title", easyReadTools.formatDate(notesPage.notes[i].createDateTime));

        elements.add(element);
      }
      document.getElementById("titleNotes").textContent = easyReadTools.getMessageForLocales("popup_page_notes_title");
      document.getElementById('outputNotes').querySelector("ol").append(...elements);
    }
    else {
      showMessages(easyReadTools.getMessageForLocales("popup_page_message_no_notes"));
    }
  }
  else {
    // hidden the outputNotes
    const outputNotesSeperator = document.getElementById("outputNotesSeperator");
    const outputNotes = document.getElementById("outputNotes");
    
    outputNotesSeperator.classList.remove("outputNotesSeperator");
    outputNotesSeperator.classList.add("outputNotesSeperatorDefault");

    outputNotes.classList.remove("outputNotes");
    outputNotes.classList.add("outputNotesDefault");
  }
}

const btnDownloadNotes = document.getElementById("btnDownloadNotes");
btnDownloadNotes.addEventListener('click', async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs && tabs.length > 0) {
    const tab = tabs[0];
    const pageUrl = easyReadTools.getKey(tab.url);
    easyReadTools.getStorageJsonData(easyReadTools.keyChainGenerate([easyReadTools.NOTES_NAME, pageUrl]), (result) => {
      var txtMarkdownTemplate = `  
# $title$

- Tags: #EasyRead
- CreateDateTime: $createDateTime$
- Link: [$title$]($url$)

---

## Notes
{notes_section}`;
      var txtMarkdownNotesSectionTemplate = `
### $createDateTime$

$selectionText$
`;
      const files = easyReadTools.convertNotesToMarkdownFiles(result, txtMarkdownTemplate, txtMarkdownNotesSectionTemplate);
      if(files && files.length > 0) {
        easyReadTools.exportToMarkdownFile(files[0].content, files[0].name);
      }
      showMessages(easyReadTools.getMessageForLocales("popup_page_message_notes_downloaded"));
    });
  }
});

const btnRemoveNotes = document.getElementById("btnRemoveNotes");
btnRemoveNotes.addEventListener('click', async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs && tabs.length > 0) {
    const tab = tabs[0];
    const pageUrl = easyReadTools.getKey(tab.url);
    easyReadTools.removeStorageJsonData(easyReadTools.keyChainGenerate([easyReadTools.NOTES_NAME, pageUrl]), () => {
      onPageLoad_InitNotes();
      showMessages(easyReadTools.getMessageForLocales("popup_page_message_notes_removed"));
    });
  }
});

(function onPageLoad() {
  onPageLoad_InitTitle();
  onPageLoad_InitTopMenuBar();
  onPageLoad_InitReadLaters();
  onPageLoad_InitNotes();
})();
