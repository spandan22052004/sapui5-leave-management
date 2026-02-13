/* global QUnit */
QUnit.config.autostart = false;

sap.ui.require(["sample/project3/test/integration/AllJourneys"
], function () {
	QUnit.start();
});
