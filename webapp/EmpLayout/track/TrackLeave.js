sap.ui.define(["sap/ui/core/library", 'sap/uxap/BlockBase'], function (coreLibrary, BlockBase) {
	"use strict";

	var ViewType = coreLibrary.mvc.ViewType;

	var TrackLeave = BlockBase.extend("sample.project3.EmpLayout.track.TrackLeave", {
		metadata: {
			views: {
				Collapsed: {
					viewName: "sample.project3.EmpLayout.track.TrackLeave",
					type: ViewType.XML
				},
				Expanded: {
					viewName: "sample.project3.EmpLayout.track.TrackLeave",
					type: ViewType.XML
				}
			}
		}
	});
	return TrackLeave;
});
