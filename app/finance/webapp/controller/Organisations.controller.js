sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/m/MessageBox",
  "sap/ui/core/Fragment",
  "sap/ui/model/json/JSONModel",
  "finca/model/CardanoWallet"
], function (Controller, MessageToast, MessageBox, Fragment, JSONModel, CardanoWallet) {
  "use strict";

  return Controller.extend("finca.controller.Organisations", {

    onInit: function () {
      this.getView().setModel(new JSONModel({ mode: "create" }), "dialog");

      var oComp = this.getOwnerComponent();
      oComp.getRouter().getRoute("organisations").attachPatternMatched(this._refresh, this);
      oComp.getEventBus().subscribe("finca", "refresh", this._refresh, this);
    },

    onExit: function () {
      try {
        this.getOwnerComponent().getEventBus().unsubscribe("finca", "refresh", this._refresh, this);
      } catch (e) { /* ignore */ }
    },

    _refresh: function () {
      var oBinding = this.byId("orgTable").getBinding("items");
      if (oBinding && !oBinding.hasPendingChanges()) oBinding.refresh();
    },

    onRefresh: function () {
      this.getOwnerComponent().refreshAll();
      MessageToast.show("Refreshed");
    },

    _loadDialog: function () {
      if (!this._pDialog) {
        this._pDialog = Fragment.load({
          id: this.getView().getId(),
          name: "finca.fragment.OrgDialog",
          controller: this
        }).then(function (oDialog) {
          this.getView().addDependent(oDialog);
          return oDialog;
        }.bind(this));
      }
      return this._pDialog;
    },

    onAddOrg: function () {
      var oModel = this.getView().getModel();
      var oBinding = this.byId("orgTable").getBinding("items");
      this._oCreateCtx = oBinding.create({
        name: "",
        currencyCode: "EUR",
        countryCode: "DE",
        taxIdNumber: "",
        walletAddress: CardanoWallet.isConnected() ? CardanoWallet.getAddress() : ""
      }, false /* re-read from server so managed fields fill in */);

      this.getView().getModel("dialog").setProperty("/mode", "create");
      this._loadDialog().then(function (oDialog) {
        oDialog.setBindingContext(this._oCreateCtx);
        oDialog.open();
      }.bind(this));
    },

    onOrgPress: function (oEvent) {
      var oCtx = oEvent.getSource().getBindingContext();
      if (!oCtx) return;
      this._oCreateCtx = null;
      this.getView().getModel("dialog").setProperty("/mode", "edit");
      this._loadDialog().then(function (oDialog) {
        oDialog.setBindingContext(oCtx);
        oDialog.open();
      });
    },

    onOrgConfirm: function () {
      var oDlgModel = this.getView().getModel("dialog");
      var oModel = this.getView().getModel();
      var bCreate = oDlgModel.getProperty("/mode") === "create";

      // V4 model auto-submits via $auto group; we just need to flush + close
      oModel.submitBatch("$auto").then(function () {
        MessageToast.show(bCreate ? "Organisation created" : "Changes saved");
      }).catch(function (err) {
        MessageBox.error("Save failed: " + (err.message || err));
      });

      this._pDialog.then(function (d) { d.close(); });
    },

    onOrgCancel: function () {
      // Discard pending changes if any (esp. transient create context)
      if (this._oCreateCtx && !this._oCreateCtx.created()) {
        // No-op — created promise hasn't settled
      }
      var oModel = this.getView().getModel();
      if (this._oCreateCtx) {
        this._oCreateCtx.delete("$auto").catch(function () { /* ignore */ });
        this._oCreateCtx = null;
      } else {
        oModel.resetChanges("$auto");
      }
      this._pDialog.then(function (d) { d.close(); });
    }
  });
});
