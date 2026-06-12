/**
 * Purchase Service
 
 */

export interface PurchaseData {
  id?: string;
  company: string;
  vatNumber: string;
  orderNumber: string;
  date: string;
  unit: string;
  openingBalance: number;
  litres: number;
  pricePerLitre: number;
  invoiceNumber: string;
  totalAmount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavePurchaseResult {
  success: boolean;
  data?: PurchaseData;
  error?: string;
}

class PurchaseService {
  private purchases: PurchaseData[] = [];

  async savePurchase(data: Omit<PurchaseData, 'id' | 'createdAt' | 'updatedAt' | 'totalAmount'>): Promise<SavePurchaseResult> {
    try {
      const totalAmount = data.litres * data.pricePerLitre;
      
      const purchase: PurchaseData = {
        ...data,
        id: this.generateId(),
        totalAmount,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.purchases.push(purchase);

      console.log('Purchase saved locally:', purchase);

      return {
        success: true,
        data: purchase,
      };
    } catch (error) {
      console.error('Error saving purchase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save purchase',
      };
    }
  }

  async getPurchases(): Promise<PurchaseData[]> {
    return this.purchases;
  }

  async getPurchaseById(id: string): Promise<PurchaseData | undefined> {
    return this.purchases.find(p => p.id === id);
  }

  private generateId(): string {
    return `purchase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

export const purchaseService = new PurchaseService();
