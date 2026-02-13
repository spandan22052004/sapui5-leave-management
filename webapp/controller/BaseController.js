sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sample/project3/utils/Storage"
], function (Controller, Storage) {
    "use strict";

    return Controller.extend("sample.project3.controller.BaseController", {

        /* ================= MODELS ================= */

        getUIModel: function () {
            return this.getOwnerComponent().getModel("ui");
        },

        getEmployeeModel: function () {
            return this.getOwnerComponent().getModel("employeeModel");
        },

        getLeaveModel: function () {
            return this.getOwnerComponent().getModel("leaveModel");
        },

        getHolidayModel: function () {
            return this.getOwnerComponent().getModel("holidayModel");
        },

        /* ================= USER HELPERS ================= */

        getCurrentUser: function () {
            const oUIModel = this.getUIModel();
            return oUIModel ? oUIModel.getProperty("/currentUser") : null;
        },

        /* ================= ROUTER ================= */

        getRouter: function () {
            return this.getOwnerComponent().getRouter();
        },

        /*==============ADD LEAVE NOTI.=============*/
        addLeaveNotification: function (oPayload) {

            let oLeaveModel =
                this.getView && this.getView().getModel("leaveModel");

            if (!oLeaveModel && this.getOwnerComponent) {
                const oComponent = this.getOwnerComponent();
                oLeaveModel = oComponent && oComponent.getModel("leaveModel");
            }

            if (!oLeaveModel) {
                console.error("addLeaveNotification: leaveModel not available");
                return;
            }

            const aNotifications =
                oLeaveModel.getProperty("/notifications") || [];

            aNotifications.unshift({
                notificationId: "N" + Date.now(),
                timestamp: Date.now(),
                read: false,
                ...oPayload
            });

            oLeaveModel.setProperty("/notifications", aNotifications);
            Storage.save("leaveModel", oLeaveModel.getData());
        },



        /* ================= LOGOUT ================= */

        logout: function () {
            Storage.remove("ui");
            Storage.remove("employeeModel");
            Storage.remove("leaveModel");

            const oUIModel = this.getUIModel();
            if (oUIModel) {
                oUIModel.setProperty("/isLoggedIn", false);
                oUIModel.setProperty("/currentUser", null);
                oUIModel.setProperty("/role", "");
            }

            this.getRouter().navTo("RouteLogin",{},true);
        }

    });
});
