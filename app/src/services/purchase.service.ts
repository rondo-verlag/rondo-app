import 'cordova-plugin-purchase';
import 'cordova-plugin-purchase/www/store';
import { Capacitor } from "@capacitor/core";
import { alertController } from "@ionic/vue";
import AppState, { StoreStatus } from "@/AppState";

const PRODUCT_ID = 'ch.rondo.songbookapp.fullversion';

class purchaseService {
  // Undefined until "deviceready", later methods check this first
  private store!: CdvPurchase.Store;
  private receiptsReady = false;
  private orderPlaced = false;

  constructor() {
    document.addEventListener('deviceready', this.initializeStore, false);
  }

  private initializeStore = () => {
    if (Capacitor.isNativePlatform()) {
      this.store = CdvPurchase.store;
      this.store.verbosity = CdvPurchase.LogLevel.INFO;

      this.store.error((err: CdvPurchase.IError) => {
        AppState.addPurchaseLog('Store Error: ' + JSON.stringify(err));
        if (!this.receiptsReady && [CdvPurchase.ErrorCode.SETUP, CdvPurchase.ErrorCode.STORE_BLOCKED].includes(Number(err.code))) {
          AppState.setStoreStatus('unavailable');
        }
      });

      this.registerProducts();
      this.registerListeners();
      this.setupVerification();

      this.store.initialize()
        .then(() => {
          AppState.addPurchaseLog('Store Initialized');
          return this.store.update();
        })
        .then(() => {
          AppState.addPurchaseLog('Store Updated');
          // Only read the known purchase state here. Restoring through the App Store
          // would show an Apple sign-in dialog on every app start.
          this.updateStoreStatus();
          if (!this.receiptsReady) {
            AppState.setStoreStatus('unavailable');
          }
        })
        .catch(err => {
          AppState.setStoreStatus('unavailable');
          AppState.addPurchaseLog('Store Initialization Error: ' + JSON.stringify(err));
        });
    } else {
      console.warn('Not running on native platform');
      return;
    }
  };

  private registerProducts() {
    this.store.register([
      {
        id: PRODUCT_ID,
        type: CdvPurchase.ProductType.NON_CONSUMABLE,
        platform: CdvPurchase.Platform.GOOGLE_PLAY
      },
      {
        id: PRODUCT_ID,
        type: CdvPurchase.ProductType.NON_CONSUMABLE,
        platform: CdvPurchase.Platform.APPLE_APPSTORE
      }
    ]);
  }

  private registerListeners() {
    this.store.when().productUpdated((product) => {
      if (product.id === PRODUCT_ID) {
        AppState.setPrice(product.pricing?.price ?? '');
      }
    });
    this.store.when().approved((transaction) => {
      AppState.addPurchaseLog('Transaction Approved: ' + transaction.products.map(p => p.id).join(', '));
      transaction.verify();
    });
    this.store.when().receiptsReady(() => {
      this.receiptsReady = true;
      this.updateStoreStatus();
    });
    // Also called for pending purchases
    this.store.when().receiptUpdated(() => this.updateStoreStatus());
  }

  private setupVerification() {
    this.store.when().verified((receipt) => {
      AppState.addPurchaseLog('Receipt Verified: ' + receipt.id);
      this.updateStoreStatus();
      receipt.finish();
    });
  }

  public buy() {
    // Skip the order if the store already knows about the purchase
    this.updateStoreStatus();
    if (AppState.hasBought) {
      return;
    }
    // iOS does not tell the app about declined requests, so always allow another try there
    if (AppState.storeStatus === 'pending' && Capacitor.getPlatform() === 'android') {
      this.showPending();
      return;
    }

    const offer = this.store?.get(PRODUCT_ID)?.getOffer();
    if (!offer) {
      AppState.addPurchaseLog('No offer found for: ' + PRODUCT_ID);
      this.showStoreUnavailable();
      return;
    }

    AppState.addPurchaseLog('Ordering Product: ' + PRODUCT_ID);
    this.orderPlaced = true;
    const wasPending = AppState.storeStatus === 'pending';
    this.store.order(offer).then((error) => {
      if (error) {
        this.handleOrderError(error, wasPending);
      } else {
        // The result (bought or pending) arrives through updateStoreStatus()
        AppState.addPurchaseLog('Order placed: ' + PRODUCT_ID);
      }
    }, (e: unknown) => this.handleOrderError(e as CdvPurchase.IError, wasPending));
  }

  private async handleOrderError(error: CdvPurchase.IError, wasPending: boolean) {
    this.orderPlaced = false;
    AppState.addPurchaseLog('Error on Buy: ' + JSON.stringify(error));

    // Number(): the code can arrive as a string from the native side
    const code = Number(error?.code);
    if (code === CdvPurchase.ErrorCode.PAYMENT_CANCELLED) {
      return;
    }
    // Google Play: bought before, but not known to the app yet
    if (error?.message?.includes('ITEM_ALREADY_OWNED')) {
      await this.restore();
      return;
    }
    if (code === CdvPurchase.ErrorCode.PAYMENT_NOT_ALLOWED) {
      this.showAlert('Kauf nicht erlaubt', 'In-App-Käufe sind auf diesem Gerät nicht erlaubt. Bitte prüfe die Einschränkungen in den Einstellungen, zum Beispiel die Kindersicherung.');
      return;
    }
    if (wasPending) {
      this.showAlert('Kauf nicht möglich', 'Deine letzte Kaufanfrage ist noch offen oder wurde abgelehnt. Bitte warte auf die Bestätigung oder versuche es noch einmal.');
      return;
    }
    this.showAlert('Kauf nicht möglich', `Der Kauf konnte nicht abgeschlossen werden. Bitte prüfe deine Internetverbindung und deine Anmeldung im ${this.storeName} und versuche es noch einmal.`);
  }

  public async restore() {
    if (!this.store || !this.receiptsReady) {
      this.showStoreUnavailable();
      return;
    }

    AppState.addPurchaseLog('Restoring purchases...');
    let error: CdvPurchase.IError | undefined;
    try {
      error = await this.store.restorePurchases();
    } catch (e) {
      error = e as CdvPurchase.IError;
    }
    if (error) {
      AppState.addPurchaseLog('Error restoring purchases: ' + JSON.stringify(error));
    }

    this.updateStoreStatus();
    if (AppState.storeStatus === 'notOwned' && !error) {
      // Restored purchases can arrive shortly after the restore has finished
      await new Promise(resolve => setTimeout(resolve, 1500));
      this.updateStoreStatus();
    }

    if (AppState.storeStatus === 'owned') {
      this.showAlert('Kauf wiederhergestellt', 'Die Vollversion ist freigeschaltet.');
    } else if (AppState.storeStatus === 'pending') {
      this.showPending();
    } else if (!error) {
      this.showAlert('Kein Kauf gefunden', `Für dein Konto wurde kein Kauf gefunden. Bitte prüfe, ob du im ${this.storeName} mit dem Konto angemeldet bist, mit dem du die Vollversion gekauft hast.`);
    } else if (Number(error.code) !== CdvPurchase.ErrorCode.PAYMENT_CANCELLED) {
      this.showAlert('Wiederherstellung nicht möglich', `Deine Käufe konnten nicht abgefragt werden. Bitte prüfe deine Internetverbindung und deine Anmeldung im ${this.storeName} und versuche es noch einmal.`);
    }
  }

  /** Reads the current state, e.g. after a refund or a declined payment */
  public async refreshStatus() {
    // Google Play answers silently, the App Store would show a sign-in dialog
    if (this.receiptsReady && Capacitor.getPlatform() === 'android') {
      await this.store.restorePurchases();
    }
    this.updateStoreStatus();
  }

  private updateStoreStatus() {
    if (!this.store || !this.receiptsReady) {
      return;
    }

    const status = this.readStoreStatus();
    if (status !== AppState.storeStatus) {
      AppState.addPurchaseLog('Store Status: ' + status);
      AppState.setStoreStatus(status);
    }
    if (status === 'owned') {
      this.orderPlaced = false;
      if (!AppState.hasBought) {
        AppState.setHasBought(true);
      }
    } else if (status === 'pending' && this.orderPlaced) {
      this.orderPlaced = false;
      this.showPending();
    }
  }

  private readStoreStatus(): StoreStatus {
    const transactions = this.store.localTransactions.filter(t => t.products.some(p => p.id === PRODUCT_ID));
    // store.owned() alone is not enough: on iOS it is also true for purchases that are not paid yet
    const paid = transactions.some(t => !t.isPending &&
      [CdvPurchase.TransactionState.APPROVED, CdvPurchase.TransactionState.FINISHED].includes(t.state));
    if (paid && this.store.owned(PRODUCT_ID)) {
      return 'owned';
    }
    // Google Play keeps the pending flag on declined payments, only the state changes
    if (transactions.some(t => t.state !== CdvPurchase.TransactionState.CANCELLED &&
      (t.isPending || t.state === CdvPurchase.TransactionState.PENDING))) {
      return 'pending';
    }
    return 'notOwned';
  }

  private get storeName(): string {
    return Capacitor.getPlatform() === 'ios' ? 'App Store' : 'Play Store';
  }

  private showPending() {
    this.showAlert('Kauf ausstehend', 'Dein Kauf ist noch nicht bestätigt. Sobald die Zahlung bestätigt ist, wird die Vollversion automatisch freigeschaltet.');
  }

  private showStoreUnavailable() {
    this.showAlert(`${this.storeName} nicht erreichbar`, `Bitte prüfe deine Internetverbindung und deine Anmeldung im ${this.storeName} und versuche es später noch einmal.`);
  }

  private async showAlert(header: string, message: string) {
    const alert = await alertController.create({ header, message, buttons: ['OK'], cssClass: 'rondo-alert' });
    await alert.present();
  }
}

const PurchaseService = new purchaseService();
export default PurchaseService;
