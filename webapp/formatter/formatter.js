sap.ui.define([], function () {
    "use strict";

    return {
        appointmentType: function (sStatus, isOverlap) {

            if (isOverlap) {
                return "Type09"; //  overlap (gray)
            }

            if (sStatus === "APPROVED") {
                return "Type07"; //  approved (green)
            }

            return "Type01"; //  pending (yellow)
        },
        formatTimestamp: function (iTimestamp) {  // itimestamp - 7651000000000 toLocalestring converts it to readable format
            if (!iTimestamp) return "";

            const oDate = new Date(iTimestamp);

            return oDate.toLocaleString(undefined, {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            });
        },
        showEmployeeSection: function (oCurrentUser) {

            if (!oCurrentUser) {
                return false;
            }

            // No mgr then hidee
            return !!oCurrentUser.managerId;
        }
    };
});
