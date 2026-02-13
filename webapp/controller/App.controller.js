sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sample/project3/utils/Storage"
], (Controller,Storage) => {
  "use strict";

  return Controller.extend("sample.project3.controller.App", {
      onInit: function() {
      const oComponent = this.getOwnerComponent();

      const oUIModel = oComponent.getModel("ui");
      const oEmpModel = oComponent.getModel("employeeModel");
      const oLeaveModel = oComponent.getModel("leaveModel");
      
      const oUIData = Storage.load("ui");
      const oEmpData = Storage.load("employeeModel");
      const oLeaveData = Storage.load("leaveModel");

      if (oUIData) {
        oUIModel.setData(oUIData);
      }

      if (oEmpData) {
        oEmpModel.setData(oEmpData);
      }

      if (oLeaveData) {
        oLeaveModel.setData(oLeaveData);
      }

    }
  });
});