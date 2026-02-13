sap.ui.define([
    "sample/project3/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sample/project3/utils/Storage",
    "sample/project3/formatter/formatter"
], function (BaseController, JSONModel, MessageBox, Storage,formatter) {
    "use strict";

    return BaseController.extend(
        "sample.project3.controller.EmpLayout.apply.ApplyLeave",
        {
            formatter : formatter,

            onInit: function () {

                // Apply model for form
                this.getView().setModel(new JSONModel({
                    type: "CASUAL",
                    startDate: "",
                    endDate: "",
                    reason: ""
                }), "apply");

                this._refreshNotifications();

                this._setCurrentMonthHolidays();

                this._watchCurrentUser();
            },


            _watchCurrentUser: function () {
                const oUIModel = this.getUIModel();
                const oEmpModel = this.getEmployeeModel();

                let sPrevUserId = null;
                let iLastLeaveChange = null;

                const checkUser = () => {
                    const oUser = this.getCurrentUser();
                    const iLeaveChangedAt = oUIModel.getProperty("/_leaveChangedAt");
                    const aEmployees = oEmpModel.getProperty("/employees") || [];

                    if (!oUser) {
                        setTimeout(checkUser, 500);
                        return;
                    }

                    const bUserChanged = oUser.empId !== sPrevUserId;
                    const bLeaveChanged = iLeaveChangedAt !== iLastLeaveChange;

                    if (bUserChanged || bLeaveChanged) {
                        sPrevUserId = oUser.empId;
                        iLastLeaveChange = iLeaveChangedAt;

                        // refresh notifications
                        this._refreshNotifications();
                    }

                    // approver update ONLY on user change
                    if (bUserChanged && aEmployees.length > 0) {
                        const oManager = aEmployees.find(e => e.empId === oUser.managerId);

                        this.getView().setModel(
                            new JSONModel({ managerName: oManager ? oManager.name : "N/A" }),
                            "approver"
                        );
                    }

                    setTimeout(checkUser, 500);
                };

                checkUser();
            },

            _refreshNotifications: function () {
                const oLeaveModel = this.getLeaveModel();
                const oUIModel = this.getUIModel();
                const sEmpId = oUIModel.getProperty("/currentUser/empId");

                const aNotifications = (oLeaveModel.getProperty("/notifications") || [])
                    .filter(n => n.empId === sEmpId);

                let oNotifModel = this.getView().getModel("notificationModel");

                if (!oNotifModel) {
                    oNotifModel = new JSONModel({ notifications: [] });
                    this.getView().setModel(oNotifModel, "notificationModel");
                }

                oNotifModel.setProperty("/notifications", aNotifications);
            },






            //    current month holidays

            _setCurrentMonthHolidays: function () {
                const oHolidayModel = this.getHolidayModel();
                if (!oHolidayModel) {
                    return;
                }

                const aHolidays = oHolidayModel.getProperty("/holidays") || [];
                const dToday = new Date();

                const aFiltered = aHolidays.filter(h => {
                    const d = new Date(h.date);
                    return (
                        d.getMonth() === dToday.getMonth() &&
                        d.getFullYear() === dToday.getFullYear()
                    );
                });

                this.getView().setModel(
                    new JSONModel({ holidays: aFiltered }),
                    "monthHolidays"
                );
            },

            /* apply leave*/

            onApplyLeave: function () {
                const oApplyModel = this.getView().getModel("apply");
                const oLeaveModel = this.getLeaveModel();
                const oHolidayModel = this.getHolidayModel();
                const oUIModel = this.getUIModel();

                const oUser = this.getCurrentUser();
                const oData = oApplyModel.getData();
                const sReason = oData.reason.trim();

                let bValidDates = true;

                const aErrors = [];

                if (!oData.startDate || !oData.endDate) {
                    aErrors.push("Please select From and To dates");
                    bValidDates = false;
                }

                if (!sReason) {
                    aErrors.push("Please enter the leave reason");
                }

                const dStart = new Date(oData.startDate);
                const dEnd = new Date(oData.endDate);

                if (dEnd < dStart) {
                    aErrors.push("Invalid date range");
                    bValidDates = false;
                }

                /* ---- calculating working days ---- */
                let iRequestedDays = 0;
                if (bValidDates) {
                    const aHolidays = oHolidayModel.getProperty("/holidays") || [];
                    const aHolidayDates = aHolidays.map(h => h.date);

                    let dCurrent = new Date(dStart);

                    while (dCurrent <= dEnd) {
                        const iDay = dCurrent.getDay();
                        const sDate = dCurrent.toISOString().split("T")[0];

                        if (
                            iDay !== 0 &&
                            iDay !== 6 &&
                            !aHolidayDates.includes(sDate)
                        ) {
                            iRequestedDays++;
                        }

                        dCurrent.setDate(dCurrent.getDate() + 1);
                    }

                    if (iRequestedDays === 0) {
                        aErrors.push("Selected dates fall only on weekends/holidays");
                    }
                }

                /* ---- overlap check ---- */

                const aLeaves = oLeaveModel.getProperty("/leaves") || [];
                const bOverlap = aLeaves.some(l => {
                    if (l.empId !== oUser.empId) {
                        return false;
                    }
                    if (l.status === "REJECTED") {
                        return false;
                    }
                    return (
                        dStart <= new Date(l.endDate) &&  //20<=30 && 27>=22
                        dEnd >= new Date(l.startDate)
                    );
                });

                if (bOverlap) {
                    aErrors.push("You already have a leave applied in this date range");
                }

                /* ---- pending-aware balance check ---- */

                const sKey = oData.type.toLowerCase();
                const oBalance = oUser.leaveBalance[sKey];

                const iPending = oBalance.pending || 0;
                const iAvailable = oBalance.remaining - iPending;

                if (iRequestedDays > iAvailable) {
                    aErrors.push(
                        `Leave limit exceeded.\n Available: ${iAvailable}\t Requested: ${iRequestedDays}`
                    );
                }


                if (aErrors.length > 0) {
                    MessageBox.error(
                        "Please fix the following issues:\n\n• " + aErrors.join("\n• ")
                    );
                    return;
                }

                /* ---- create leave ---- */

                aLeaves.push({
                    leaveId: "L" + String(aLeaves.length + 1).padStart(3, "0"),
                    empId: oUser.empId,
                    type: oData.type,
                    startDate: oData.startDate,
                    endDate: oData.endDate,
                    status: "PENDING",
                    reason: sReason,
                    days: iRequestedDays
                });

                oLeaveModel.setProperty("/leaves", aLeaves);

                // Update pending ONLY
                oBalance.pending = iPending + iRequestedDays;
                oUIModel.setProperty(
                    "/currentUser/leaveBalance/" + sKey,
                    oBalance
                );

                //  saving here in local storage
                Storage.save("leaveModel", oLeaveModel.getData());
                Storage.save("ui", oUIModel.getData());

                MessageBox.success(
                    `Leave applied successfully.\nPending days: ${iRequestedDays}`
                );

                oApplyModel.setData({
                    type: "CASUAL",
                    startDate: "",
                    endDate: "",
                    reason: ""
                });
            }
        }
    );
});
