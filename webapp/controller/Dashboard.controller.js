sap.ui.define([
    "sample/project3/controller/BaseController",
    "sap/ui/core/Fragment",
    "sample/project3/utils/Storage",
    "sample/project3/formatter/formatter"
], function (BaseController, Fragment, Storage, formatter) {
    "use strict";

    return BaseController.extend("sample.project3.controller.Dashboard", {

        formatter: formatter,

        onInit: function () {
            const oRouter = this.getRouter();

            // ATTACH TO ROUTE NAME, NOT TARGET NAME
            oRouter.getRoute("dashboard")
                .attachMatched(this._onRouteMatched, this);

            console.log(
                "DASHBOARD INIT",
                this.getUIModel().getProperty("/currentUser")
            );
        },

        _onRouteMatched: function () {
            const oSplit = this.byId("dashboardSplit");
            if (!oSplit) {
                return;
            }

            // Get existing detail pages
            const aPages = oSplit.getDetailPages();

            // REMOVE + DESTROY each page
            aPages.forEach(function (oPage) {
                oSplit.removeDetailPage(oPage);
                oPage.destroy();
            });

            // Now load empty page safely
            this._loadPage("empty");
        },




        onNavSelect: function (oEvent) {
            const sKey = oEvent.getParameter("listItem")
                .getCustomData()[0]
                .getValue();

            this._loadPage(sKey);
        },

        _loadPage: function (sKey) {
            const oSplit = this.byId("dashboardSplit");

            // Checking if page already exists 
            let oPage = oSplit.getDetailPages().find(p => p.getId() === sKey + "Page");

            if (!oPage) {
                // xml view (dynamicaly created by switch case)
                let sViewName;
                switch (sKey) {
                    case "empty":
                        sViewName = "sample.project3.view.dashboard.Empty";
                        break;
                    case "employee":
                        sViewName = "sample.project3.view.dashboard.Employee";
                        break;
                    case "pending":
                        sViewName = "sample.project3.view.dashboard.PendingLeave";
                        break;
                    case "calendar":
                        sViewName = "sample.project3.view.dashboard.Calendar";
                        break;
                    case "holidays":
                        sViewName = "sample.project3.view.dashboard.Holidays";
                        break;
                }

                if (!sViewName) return;

                oPage = this.getOwnerComponent().runAsOwner(() => {
                    return sap.ui.xmlview({
                        viewName: sViewName,
                        id: sKey + "Page"
                    });
                });

                oSplit.addDetailPage(oPage); // Adding that specific details page to SplitApp
            }

            oSplit.toDetail(oPage); // Navigate
        },

        onOpenProfile: function () {
            if (!this._oProfileDialog) {
                this._oProfileDialog = sap.ui.xmlfragment(
                    "sample.project3.view.fragments.ProfileDialog",
                    this
                );
                this.getView().addDependent(this._oProfileDialog);
            }

            this._oProfileDialog.open();
        },
        onCloseProfile: function () {
            if (this._oProfileDialog) {
                this._oProfileDialog.close();
            }
        },


        onLogout: function () {
            this.logout();

        }

    });
});
