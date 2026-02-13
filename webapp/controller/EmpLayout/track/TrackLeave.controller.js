sap.ui.define([
    "sample/project3/controller/BaseController",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "sample/project3/utils/Storage"
], function (BaseController, Filter, FilterOperator, MessageBox, Storage) {
    "use strict";

    return BaseController.extend(
        "sample.project3.controller.EmpLayout.track.TrackLeave",
        {

            onBeforeRendering: function () {
                this._applyEmployeeFilter();
            },

            _applyEmployeeFilter: function () {
                const oTable = this.byId("trackLeaveTable");
                if (!oTable) return;

                const oBinding = oTable.getBinding("items");
                if (!oBinding) return;

                const oUIModel = this.getUIModel();
                if (!oUIModel) return;

                const sEmpId = oUIModel.getProperty("/currentUser/empId");
                if (!sEmpId) return;

                oBinding.filter([
                    new Filter("empId", FilterOperator.EQ, sEmpId)
                ]);
            },

            onDeleteLeave: function (oEvent) {
                const oLeaveModel = this.getLeaveModel();
                const oEmpModel = this.getEmployeeModel();
                const oUIModel = this.getUIModel();

                const oContext = oEvent.getSource().getBindingContext("leaveModel");
                const sLeaveId = oContext.getProperty("leaveId");
                const sEmpId = oContext.getProperty("empId");
                const sType = oContext.getProperty("type").toLowerCase();
                const iDays = oContext.getProperty("days");

                const aLeaves = oLeaveModel.getProperty("/leaves") || [];

                MessageBox.confirm("Do you want to delete this leave request?", {
                    onClose: (sAction) => {
                        if (sAction !== MessageBox.Action.OK) return;

                        //  Remove leave
                        const iIndex = aLeaves.findIndex(l => l.leaveId === sLeaveId);
                        if (iIndex === -1) return;

                        aLeaves.splice(iIndex, 1);
                        oLeaveModel.setProperty("/leaves", aLeaves);

                        //  Recalculate pending
                        const iNewPending = aLeaves
                            .filter(l =>
                                l.empId === sEmpId &&
                                l.status === "PENDING" &&
                                l.type.toLowerCase() === sType
                            )
                            .reduce((sum, l) => sum + (l.days || 0), 0);

                        // Update employeeModel
                        const aEmployees = oEmpModel.getProperty("/employees") || [];
                        const iEmpIndex = aEmployees.findIndex(e => e.empId === sEmpId);

                        if (iEmpIndex !== -1) {
                            oEmpModel.setProperty(
                                `/employees/${iEmpIndex}/leaveBalance/${sType}/pending`,
                                iNewPending
                            );
                        }

                        // Update currentUser (UI model)
                        const oUser = this.getCurrentUser();
                        if (oUser && oUser.empId === sEmpId) {
                            oUIModel.setProperty(
                                `/currentUser/leaveBalance/${sType}/pending`,
                                iNewPending
                            );
                        }

                        //  save in Local storage
                        Storage.save("leaveModel", oLeaveModel.getData());
                        Storage.save("employeeModel", oEmpModel.getData());
                        Storage.save("ui", oUIModel.getData());

                    }
                });
            }
        }
    );
});
