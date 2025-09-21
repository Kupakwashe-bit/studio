export type ItemType = 'Forklift' | '3D Printer' | 'Unknown';

export type InventoryItem = {
  uid: string;
  itemType: ItemType;
  timeIn: Date;
  timeOut: Date | null;
  timeTaken: number | null;
  status: 'Checked In' | 'Checked Out';
  cost: number | null;
};
