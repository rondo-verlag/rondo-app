import { mount } from '@vue/test-utils';
import PaymentCard from '@/views/PaymentCard.vue';
import AppState from '@/AppState';
import PurchaseService from '@/services/purchase.service';

vi.mock('@/services/purchase.service', () => ({
  default: { buy: vi.fn(), restore: vi.fn() },
}));

const mountPayment = () => mount(PaymentCard, {
  global: { mocks: { $router: { back: vi.fn() } } },
});

describe('PaymentCard.vue', () => {
  beforeEach(() => {
    vi.mocked(PurchaseService.buy).mockClear();
    vi.mocked(PurchaseService.restore).mockClear();
    AppState.hasBought = false;
    AppState.purchaseLogs.splice(0);
  });

  describe('free version', () => {
    it('offers to buy or restore the full version', () => {
      const wrapper = mountPayment();

      expect(wrapper.get('.rondo-buy-button').text()).toContain('Vollversion kaufen');
      expect(wrapper.text()).toContain('Kauf wiederherstellen');
      expect(wrapper.text()).toContain('Lokaler Kaufstatus:  Nicht Gekauft');
    });

    it('starts the purchase', async () => {
      const wrapper = mountPayment();
      await wrapper.get('.rondo-buy-button').trigger('click');

      expect(PurchaseService.buy).toHaveBeenCalledTimes(1);
    });

    it('restores purchases', async () => {
      const wrapper = mountPayment();
      const restoreLink = wrapper.findAll('a').find(link => link.text() === 'Kauf wiederherstellen');
      await restoreLink!.trigger('click');

      expect(PurchaseService.restore).toHaveBeenCalledTimes(1);
    });
  });

  describe('full version', () => {
    it('thanks for the purchase and hides the buy button', () => {
      AppState.hasBought = true;
      const wrapper = mountPayment();

      expect(wrapper.text()).toContain('Vielen Dank, dass du die Vollversion gekauft hast');
      expect(wrapper.find('.rondo-buy-button').exists()).toBe(false);
      expect(wrapper.text()).toContain('Lokaler Kaufstatus:  Gekauft');
    });
  });

  describe('purchase logs', () => {
    it('are hidden if there are none', () => {
      expect(mountPayment().find('.purchase-logs-container').exists()).toBe(false);
    });

    it('can be expanded and collapsed', async () => {
      AppState.purchaseLogs.push('[12:00:00] Store Initialized', '[12:00:01] Store Updated');
      const wrapper = mountPayment();

      expect(wrapper.find('.purchase-logs').exists()).toBe(false);

      await wrapper.get('.logs-header').trigger('click');
      expect(wrapper.findAll('.log-entry').map(entry => entry.text()))
        .toEqual(['[12:00:00] Store Initialized', '[12:00:01] Store Updated']);

      await wrapper.get('.logs-header').trigger('click');
      expect(wrapper.find('.purchase-logs').exists()).toBe(false);
    });
  });
});
