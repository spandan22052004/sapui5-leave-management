sap.ui.define([
  "sample/project3/controller/BaseController",
  "sap/ui/model/json/JSONModel",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/m/MessageBox",
  "sample/project3/utils/Storage"
], function (BaseController, JSONModel, Filter, FilterOperator, MessageBox, Storage) {
  "use strict";

  return BaseController.extend("sample.project3.controller.dashboard.PendingLeave", {

    onInit: function () {
      this.getView().setModel(
        new JSONModel({ pendingLeaves: [] }),
        "managerModel"
      );

      this._watchCurrentUser();
    },


    _watchCurrentUser: function () {
      const oUIModel = this.getView().getModel("ui");
      const oEmpModel = this.getView().getModel("employeeModel");
      const oLeaveModel = this.getView().getModel("leaveModel");

      if (!oUIModel || !oEmpModel || !oLeaveModel) {
        setTimeout(this._watchCurrentUser.bind(this), 500);
        return;
      }

      let sPrevUserId = null;
      let iLastLeaveChange = null;

      const checkUser = () => {
        const oUser = oUIModel.getProperty("/currentUser");
        const iLeaveChangedAt = oUIModel.getProperty("/_leaveChangedAt");

        if (
          oUser &&
          (
            oUser.empId !== sPrevUserId ||
            iLeaveChangedAt !== iLastLeaveChange
          )
        ) {
          sPrevUserId = oUser.empId;
          iLastLeaveChange = iLeaveChangedAt;

          if (oUser.role === "MANAGER") {
            this._loadPendingLeaves();
          } else {
            this.getView()
              .getModel("managerModel")
              .setProperty("/pendingLeaves", []);
          }
        }

        setTimeout(checkUser, 500);
      };

      checkUser();
    },

    _loadPendingLeaves: function () {
      const oUIModel = this.getView().getModel("ui");
      const oEmpModel = this.getView().getModel("employeeModel");
      const oLeaveModel = this.getView().getModel("leaveModel");

      const oUser = oUIModel.getProperty("/currentUser");
      if (!oUser || oUser.role !== "MANAGER") return;

      const sManagerId = oUser.empId; //M301 -> m201 m202
      const aEmployees = oEmpModel.getProperty("/employees") || [];
      const aLeaves = oLeaveModel.getProperty("/leaves") || [];

      const aEmpIds = aEmployees //m201 m202
        .filter(e => e.managerId === sManagerId) 
        .map(e => e.empId);

      const aPendingLeaves = aLeaves
        .filter(l => l.status === "PENDING" && aEmpIds.includes(l.empId))
        .map(l => {
          const oEmp = aEmployees.find(e => e.empId === l.empId);
          return {
            leaveId: l.leaveId,
            empId: l.empId,
            empName: oEmp ? oEmp.name : "",
            type: l.type,
            startDate: l.startDate,
            endDate: l.endDate,
            reason: l.reason,
            actualDay: l.days
          };
        });

      this.getView()
        .getModel("managerModel")
        .setProperty("/pendingLeaves", aPendingLeaves);
    },


    onSearchPendingLeaves: function (oEvent) {
      const sQuery = oEvent.getParameter("newValue");
      const oList = this.byId("pendingLeaveList");
      const oBinding = oList.getBinding("items");

      if (!sQuery) {
        oBinding.filter([]);
        return;
      }

      oBinding.filter([
        new Filter("empName", FilterOperator.Contains, sQuery)
      ]);
    },

    onApprove: function (oEvent) {
      this._updateStatus(oEvent, "APPROVED");
    },

    onReject: function (oEvent) {
      this._updateStatus(oEvent, "REJECTED");
    },


    _updateStatus: function (oEvent, sStatus) {
      const oCtx = oEvent.getSource().getBindingContext("managerModel");
      if (!oCtx) return;

      const sLeaveId = oCtx.getProperty("leaveId");
      const oLeaveModel = this.getView().getModel("leaveModel");
      const oEmpModel = this.getView().getModel("employeeModel");
      const oUIModel = this.getView().getModel("ui");

      const aLeaves = oLeaveModel.getProperty("/leaves") || [];
      const iLeaveIndex = aLeaves.findIndex(l => l.leaveId === sLeaveId);
      if (iLeaveIndex === -1) return;

      const oLeave = aLeaves[iLeaveIndex];
      const sEmpId = oLeave.empId;
      const sType = oLeave.type.toLowerCase();
      const iDays = oLeave.days;

      oLeaveModel.setProperty(
        `/leaves/${iLeaveIndex}/status`,
        sStatus
      );

      const aEmployees = oEmpModel.getProperty("/employees") || [];
      const iEmpIndex = aEmployees.findIndex(e => e.empId === sEmpId);
      if (iEmpIndex === -1) return;

      const oBalance = aEmployees[iEmpIndex].leaveBalance[sType];

      if (sStatus === "APPROVED") {
        oBalance.pending -= iDays;
        oBalance.used += iDays;
        oBalance.remaining = oBalance.total - oBalance.used;
      } else {
        oBalance.pending -= iDays;
      }

      oEmpModel.setProperty(
        `/employees/${iEmpIndex}/leaveBalance/${sType}`,
        oBalance
      );

      Storage.save("leaveModel", oLeaveModel.getData());
      Storage.save("employeeModel", oEmpModel.getData());


      // sends notification to the employee
      const that = this;
      that.addLeaveNotification({
        empId: sEmpId,
        leaveId: sLeaveId,
        type: sStatus,
        message:
          sStatus === "APPROVED"
            ? `Your leave (${oLeave.startDate} → ${oLeave.endDate}) was approved`
            : `Your leave (${oLeave.startDate} → ${oLeave.endDate}) was rejected`
      });

      oUIModel.setProperty("/_leaveChangedAt", Date.now());

      MessageBox.success(`Leave ${sStatus}`);
    }

  });
});
