/**
 * Dispense Service

 */

export interface DispenseData {
  id?: string;
  companyName: string;
  vatNumber: string;
  orderNumber: string;
  purpose: string;
  date: string;
  vehicleType: string;
  dispenseForm: string;
  kmHrReading: number;
  storageUnit: string;
  fuelType: string;
  dispatchTo: string;
  openingBalance: number;
  vehicleReg: string;
  driver: string;
  dispense: number;
  reason1Area: string;
  reason2Description: string;
  reason3Produce: string;
  closingBalance: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveDispenseResult {
  success: boolean;
  data?: DispenseData;
  error?: string;
}

// Mock data for dropdowns
export const MOCK_PURPOSES = [
  { label: 'Select Purpose', value: '' },
  { label: 'Field Operations', value: 'field_operations' },
  { label: 'Transport', value: 'transport' },
  { label: 'Harvest', value: 'harvest' },
  { label: 'Planting', value: 'planting' },
  { label: 'Irrigation', value: 'irrigation' },
  { label: 'Maintenance', value: 'maintenance' },
  { label: 'Other', value: 'other' },
];

export const MOCK_DISPENSE_FORMS = [
  { label: 'Select Dispense Form', value: '' },
  { label: 'Standard Dispense', value: 'standard' },
  { label: 'Emergency Dispense', value: 'emergency' },
  { label: 'Scheduled Dispense', value: 'scheduled' },
  { label: 'Transfer Dispense', value: 'transfer' },
];

export const MOCK_STORAGE_UNITS = [
  { label: 'Select Storage Unit', value: '' },
  { label: 'Main Storage Tank', value: 'main_storage' },
  { label: 'Secondary Tank', value: 'secondary_tank' },
  { label: 'Backup Tank', value: 'backup_tank' },
  { label: 'Transfer Unit A', value: 'transfer_a' },
  { label: 'Transfer Unit B', value: 'transfer_b' },
];

export const MOCK_FUEL_TYPES = [
  { label: 'Select Fuel Type', value: '' },
  { label: 'Diesel 50ppm', value: 'diesel_50' },
  { label: 'Diesel 500ppm', value: 'diesel_500' },
  { label: 'Petrol 93', value: 'petrol_93' },
  { label: 'Petrol 95', value: 'petrol_95' },
];

export const MOCK_DISPATCH_TO = [
  { label: 'Select Dispatch To', value: '' },
  { label: 'Farm A - North', value: 'farm_a_north' },
  { label: 'Farm A - South', value: 'farm_a_south' },
  { label: 'Farm B', value: 'farm_b' },
  { label: 'Workshop', value: 'workshop' },
  { label: 'External', value: 'external' },
];

export const MOCK_VEHICLES = [
  { label: 'Select Vehicle', value: '' },
  { label: 'TRK-001 - Toyota Hilux', value: 'trk_001' },
  { label: 'TRK-002 - Ford Ranger', value: 'trk_002' },
  { label: 'TRK-003 - Isuzu KB', value: 'trk_003' },
  { label: 'TRC-001 - John Deere 6150M', value: 'trc_001' },
  { label: 'TRC-002 - Massey Ferguson', value: 'trc_002' },
  { label: 'HRV-001 - Combine Harvester', value: 'hrv_001' },
];

export const MOCK_DRIVERS = [
  { label: 'Select Driver', value: '' },
  { label: 'John Smith', value: 'john_smith' },
  { label: 'Mike Johnson', value: 'mike_johnson' },
  { label: 'Sarah Wilson', value: 'sarah_wilson' },
  { label: 'David Brown', value: 'david_brown' },
  { label: 'Peter van der Merwe', value: 'peter_vdm' },
];

export const MOCK_REASON_AREAS = [
  { label: 'Select Area', value: '' },
  { label: 'Block A', value: 'block_a' },
  { label: 'Block B', value: 'block_b' },
  { label: 'Block C', value: 'block_c' },
  { label: 'Orchard', value: 'orchard' },
  { label: 'Vineyard', value: 'vineyard' },
  { label: 'Grazing', value: 'grazing' },
];

export const MOCK_REASON_DESCRIPTIONS = [
  { label: 'Select Description', value: '' },
  { label: 'Ploughing', value: 'ploughing' },
  { label: 'Spraying', value: 'spraying' },
  { label: 'Harvesting', value: 'harvesting' },
  { label: 'Planting', value: 'planting' },
  { label: 'Transport', value: 'transport' },
  { label: 'Irrigation', value: 'irrigation' },
  { label: 'General Maintenance', value: 'maintenance' },
];

export const MOCK_REASON_PRODUCE = [
  { label: 'Select Produce', value: '' },
  { label: 'Maize', value: 'maize' },
  { label: 'Wheat', value: 'wheat' },
  { label: 'Soybeans', value: 'soybeans' },
  { label: 'Sunflower', value: 'sunflower' },
  { label: 'Grapes', value: 'grapes' },
  { label: 'Citrus', value: 'citrus' },
  { label: 'Cattle', value: 'cattle' },
  { label: 'Mixed', value: 'mixed' },
];

class DispenseService {
  private dispenses: DispenseData[] = [];

  async saveDispense(data: Omit<DispenseData, 'id' | 'createdAt' | 'updatedAt' | 'closingBalance'>): Promise<SaveDispenseResult> {
    try {
      const closingBalance = data.openingBalance - data.dispense;
      
      const dispense: DispenseData = {
        ...data,
        id: this.generateId(),
        closingBalance,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.dispenses.push(dispense);

      console.log('Dispense saved locally:', dispense);

      return {
        success: true,
        data: dispense,
      };
    } catch (error) {
      console.error('Error saving dispense:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save dispense',
      };
    }
  }

  async getDispenses(): Promise<DispenseData[]> {
    return this.dispenses;
  }

  async getDispenseById(id: string): Promise<DispenseData | undefined> {
    return this.dispenses.find(d => d.id === id);
  }

  private generateId(): string {
    return `dispense_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

export const dispenseService = new DispenseService();
