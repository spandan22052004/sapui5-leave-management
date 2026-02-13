sap.ui.define([
    "sample/project3/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sample/project3/utils/Storage"
], (BaseController, JSONModel, MessageBox, Storage) => {
    "use strict";

    return BaseController.extend("sample.project3.controller.Login", {
        onInit() {
            this.getView().setModel(new JSONModel({
                userId: "",
                password: ""
            }), "login");



        },
        onLogin: function () {
            const oLoginData = this.getView().getModel("login").getData();
            const sId = oLoginData.userId;
            const sPwd = oLoginData.password;

            const aUsers = this.getEmployeeModel().getProperty("/employees");

            const oUser = aUsers.find(u =>
                u.empId === sId && u.password === sPwd
            );

            if (!oUser) {
                MessageBox.error("Invalid Credentials");
                return;
            }

            // Storing user info globally using ui model 
            const uiModel = this.getUIModel();
            uiModel.setProperty("/role", oUser.role); // EMPLOYEE / MANAGER
            uiModel.setProperty("/currentUser", oUser);
            uiModel.setProperty("/isLoggedIn", true);

            console.log(
                "AFTER login set:",
                this.getUIModel().getProperty("/currentUser")
            );

            //  saving in localll storagee
            Storage.save("ui", uiModel.getData());
            Storage.save(
                "employeeModel",
                this.getOwnerComponent().getModel("employeeModel").getData()
            );
            Storage.save(
                "leaveModel",
                this.getOwnerComponent().getModel("leaveModel").getData()
            );

            // same dashboard route fro both the roles 
            this.getRouter().navTo("dashboard",{}, true);
        }
    });
});