sap.ui.define([
    "sap/ui/core/UIComponent",
    "sample/project3/model/models"
], (UIComponent, models) => {
    "use strict";

    return UIComponent.extend("sample.project3.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");




            // const oLeaveModel = this.getModel("leaveModel");
            // if (oLeaveModel && !oLeaveModel.getProperty("/notifications")) {
            //     oLeaveModel.setProperty("/notifications", []);
            // }



            // enable routing
            this.getRouter().initialize();
        }
    });
});