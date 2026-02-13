sap.ui.define(["sap/ui/core/library", 'sap/uxap/BlockBase'], function (coreLibrary, BlockBase) {
	"use strict";

	var ViewType = coreLibrary.mvc.ViewType;

	var ApplyLeave = BlockBase.extend("sample.project3.EmpLayout.apply.ApplyLeave", {
		metadata: {
			views: {
				Collapsed: {
					viewName: "sample.project3.EmpLayout.apply.ApplyLeave",
					type: ViewType.XML
				},
				Expanded: {
					viewName: "sample.project3.EmpLayout.apply.ApplyLeave",
					type: ViewType.XML
				}
			}
		}
	});
	return ApplyLeave;
});
