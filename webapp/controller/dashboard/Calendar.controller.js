sap.ui.define([
  "sample/project3/controller/BaseController",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageBox",
  "sap/m/MessageToast",
  "sample/project3/formatter/formatter",
  "sample/project3/utils/Storage"
], function (BaseController, JSONModel, MessageBox, MessageToast, formatter, Storage) {
  "use strict";

  return BaseController.extend("sample.project3.controller.dashboard.Calendar", {

    formatter: formatter,

    onInit: function () {
      this.getView().setModel(
        new JSONModel({ rows: [] }),
        "calendarModel"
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

      const fnCheck = () => {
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
          this._loadCalendar(oUser);
        }

        setTimeout(fnCheck, 500);
      };

      fnCheck();
    },


    _loadCalendar: function (oUser) {

      const aEmployees = this.getView()
        .getModel("employeeModel")
        .getProperty("/employees") || [];

      const aLeaves = this.getView()
        .getModel("leaveModel")
        .getProperty("/leaves") || [];

      let aVisibleEmpIds = [];

      if (oUser.role === "MANAGER") {
        aVisibleEmpIds = aEmployees
          .filter(e => e.managerId === oUser.empId)
          .map(e => e.empId);
      } else {
        aVisibleEmpIds = [oUser.empId];
      }

      const aTeamLeaves = aLeaves
        .filter(l =>
          l.status !== "REJECTED" &&
          aVisibleEmpIds.includes(l.empId)
        )
        .map(l => ({
          leaveId: l.leaveId,
          empId: l.empId,
          startDate: new Date(l.startDate),
          endDate: new Date(l.endDate),
          title: l.type,
          status: l.status,
          reason: l.reason,
          isOverlap: false
        }));

      for (let i = 0; i < aTeamLeaves.length; i++) {
        for (let j = i + 1; j < aTeamLeaves.length; j++) {

          const a = aTeamLeaves[i];
          const b = aTeamLeaves[j];

          if (a.empId === b.empId) continue;

          const overlap =
            a.startDate <= b.endDate &&
            b.startDate <= a.endDate;

          if (overlap) {
            a.isOverlap = true;
            b.isOverlap = true;
          }
        }
      }

      const mRows = {};

      aEmployees
        .filter(e => aVisibleEmpIds.includes(e.empId))
        .forEach(e => {
          mRows[e.empId] = {
            empId: e.empId,
            empName: e.name,
            appointments: []
          };
        });

      aTeamLeaves.forEach(l => {
        if (mRows[l.empId]) {
          mRows[l.empId].appointments.push(l);
        }
      });

      this.getView()
        .getModel("calendarModel")
        .setProperty("/rows", Object.values(mRows));
    },



    onAppointmentDrop: function (oEvent) {

      const oAppt = oEvent.getParameter("appointment");
      const oNewStart = oEvent.getParameter("startDate");
      const oNewEnd = oEvent.getParameter("endDate");

      const oCtx = oAppt.getBindingContext("calendarModel");
      if (!oCtx) return;

      if (oCtx.getProperty("status") !== "PENDING") {
        MessageBox.warning("Only PENDING leaves can be rescheduled.");
        return;
      }

      MessageBox.confirm("Reschedule this leave?", {
        onClose: (sAction) => {
          if (sAction === MessageBox.Action.OK) {
            this._updateLeaveDates(
              oCtx.getProperty("leaveId"),
              oNewStart,
              oNewEnd
            );
          }
        }
      });
    },

    onAppointmentSelect: function (oEvent) {
      const oAppt = oEvent.getParameter("appointment");
      if (!oAppt) return;

      const oCtx = oAppt.getBindingContext("calendarModel");
      if (!oCtx) return;

      const oData = oCtx.getObject();

      MessageBox.information(
        `
Employee ID: ${oData.empId}
Leave Type: ${oData.title}
Status: ${oData.status}
From: ${oData.startDate.toDateString()}
To: ${oData.endDate.toDateString()}
Reason: ${oData.reason || "N/A"}
    `,
        {
          title: "Leave Details"
        }
      );

    },


    _calculateWorkingDays: function (dStart, dEnd) {
      const oHolidayModel = this.getView().getModel("holidayModel");
      const aHolidays = oHolidayModel?.getProperty("/holidays") || [];
      const aHolidayDates = aHolidays.map(h => h.date);

      let iDays = 0;
      let dCurrent = new Date(dStart);

      while (dCurrent <= dEnd) {
        const iDay = dCurrent.getDay();
        const sDate = dCurrent.toISOString().split("T")[0];

        if (
          iDay !== 0 &&
          iDay !== 6 &&
          !aHolidayDates.includes(sDate)
        ) {
          iDays++;
        }

        dCurrent.setDate(dCurrent.getDate() + 1);
      }

      return iDays;
    },


    _updateLeaveDates: function (sLeaveId, oStart, oEnd) {

      const oLeaveModel = this.getView().getModel("leaveModel");
      const oEmpModel = this.getView().getModel("employeeModel");
      const oUIModel = this.getView().getModel("ui");

      const aLeaves = oLeaveModel.getProperty("/leaves") || [];

      const iIndex = aLeaves.findIndex(l => l.leaveId === sLeaveId);
      if (iIndex === -1) return;

      const oOldLeave = aLeaves[iIndex];

      // calc days (previous wd and new wd) 

      const iOldDays = oOldLeave.days || 0;
      const iNewDays = this._calculateWorkingDays(oStart, oEnd);

      // Creating new leave object 

      const oUpdatedLeave = {
        ...oOldLeave,
        startDate: oStart.toISOString().split("T")[0],
        endDate: oEnd.toISOString().split("T")[0],
        days: iNewDays
      };

      //Creating new leaves array 

      const aNewLeaves = [
        ...aLeaves.slice(0, iIndex),
        oUpdatedLeave,
        ...aLeaves.slice(iIndex + 1)
      ];

      oLeaveModel.setProperty("/leaves", aNewLeaves);

      // Recalculating pending for that employee 

      const sEmpId = oUpdatedLeave.empId;
      const sType = oUpdatedLeave.type.toLowerCase();

      const iPending = aNewLeaves
        .filter(l =>
          l.empId === sEmpId &&
          l.status === "PENDING" &&
          l.type.toLowerCase() === sType
        )
        .reduce((sum, l) => sum + (l.days || 0), 0);

      //updating the empModel

      const aEmployees = oEmpModel.getProperty("/employees") || [];
      const iEmpIndex = aEmployees.findIndex(e => e.empId === sEmpId);

      if (iEmpIndex !== -1) {
        oEmpModel.setProperty(
          `/employees/${iEmpIndex}/leaveBalance/${sType}/pending`,
          iPending
        );
      }


      Storage.save("leaveModel", oLeaveModel.getData());
      Storage.save("employeeModel", oEmpModel.getData());
      
      const that = this;
      that.addLeaveNotification({
        empId: sEmpId,
        leaveId: sLeaveId,
        type: "RESCHEDULED",
        message:
          `Your leave was rescheduled from (${oOldLeave.startDate} – ${oOldLeave.endDate})
         to (${oUpdatedLeave.startDate} – ${oUpdatedLeave.endDate})`
      });


      // Refresh calendar 

      this._loadCalendar(oUIModel.getProperty("/currentUser"));

      oUIModel.setProperty("/_leaveChangedAt", Date.now());

      MessageToast.show(
        `Leave rescheduled: ${iOldDays} → ${iNewDays} days`
      );
    }


  });
});
