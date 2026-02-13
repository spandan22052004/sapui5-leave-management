sap.ui.define([], function () {
  "use strict";

  return {
    save: function (sKey, oData) {
      localStorage.setItem(sKey, JSON.stringify(oData));
    },

    load: function (sKey) {
      const sData = localStorage.getItem(sKey);
      return sData ? JSON.parse(sData) : null;
    },

    remove: function (sKey) {
      localStorage.removeItem(sKey);
    }
  };
});
