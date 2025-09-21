export type InventoryItem = {
  uid: string;
  timeIn: Date;
  timeOut: Date | null;
  timeTaken: number | null;
  status: 'Checked In' | 'Checked Out';
};
