import * as easyReadTools from '../scripts/easyReadTools.js';

window.addEventListener('load', function() {
  document.getElementById("allrecords_page_title").textContent = easyReadTools.getMessageForLocales("allrecords_page_title");
  document.getElementById("allrecords_page_notice").textContent = easyReadTools.getMessageForLocales("allrecords_page_notice");
});
