"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import type { InventoryItem, ItemType } from '@/lib/types';
import { InventoryTable } from './inventory-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WifiOff, Package, Search, Rss } from 'lucide-react';
import { Toaster } from '@/components/ui/toaster';
import { useToast } from '@/hooks/use-toast';

const ITEM_RATES: Record<ItemType, number> = {
  'Forklift': 12.50,
  '3D Printer': 7.50,
  'Unknown': 0,
};

const UID_TO_ITEM_TYPE: Record<string, ItemType> = {
  '4A F3 11 8B': 'Forklift',
  'B3 4C 89 A1': '3D Printer',
  'D7 6E 2A 9F': 'Forklift',
  'E1 9A 3B 7C': '3D Printer',
  '53 23 02 56': '3D Printer',
};

const getInitialData = (): InventoryItem[] => [
    { uid: '4A F3 11 8B', itemType: 'Forklift', timeIn: new Date(Date.now() - 7200000), timeOut: new Date(Date.now() - 3600000), timeTaken: 3600000, status: 'Checked Out', cost: 12.50 },
    { uid: 'B3 4C 89 A1', itemType: '3D Printer', timeIn: new Date(Date.now() - 1200000), timeOut: null, timeTaken: null, status: 'Checked In', cost: null },
    { uid: 'D7 6E 2A 9F', itemType: 'Forklift', timeIn: new Date(Date.now() - 86400000), timeOut: new Date(Date.now() - 86300000), timeTaken: 100000, status: 'Checked Out', cost: 0.35 },
    { uid: 'E1 9A 3B 7C', itemType: '3D Printer', timeIn: new Date(Date.now() - 43200000), timeOut: null, timeTaken: null, status: 'Checked In', cost: null },
];


export function InventoryDashboard() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [port, setPort] = useState<SerialPort | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setInventory(getInitialData());
  }, []);

  const handleConnect = async () => {
    if (isConnected && port) {
        // This is a disconnect request
        try {
            // We need a local variable to hold the reader, so we can cancel it.
            const reader = port.readable?.getReader();
            if (reader) {
                await reader.cancel(); // This will cause the read loop to exit.
            }
            // The readFromPort function will handle closing the port.
        } catch (error) {
            console.error("Error during disconnect:", error);
            // Force reset state even if there's an error.
            setPort(null);
            setIsConnected(false);
        }
        return;
    }

    try {
        const serialPort = await navigator.serial.requestPort();
        await serialPort.open({ baudRate: 9600 });
        setPort(serialPort);
    } catch (error: any) {
        console.error("There was an error opening the serial port:", error);
        let description = "Failed to connect to the serial device. Please ensure it's plugged in and not in use by another program.";
        if (error.name === 'NotFoundError') {
            description = "No serial port selected. Please pick a port from the list to connect.";
        } else if (error.name === 'InvalidStateError') {
            description = "The port is already open. You might need to disconnect first or refresh the page.";
        } else if (error.name === 'SecurityError') {
            description = "Access to the serial port was denied. Please ensure you have the necessary permissions.";
        }
        toast({
            variant: "destructive",
            title: "Connection Error",
            description: description,
        });
    }
  };

  const readFromPort = useCallback(async (currentPort: SerialPort) => {
    if (!currentPort.readable) {
        console.error("Port is not readable.");
        setPort(null);
        setIsConnected(false);
        return;
    }
    
    setIsConnected(true);
    const textDecoder = new TextDecoderStream();
    const readableStreamClosed = currentPort.readable.pipeTo(textDecoder.writable);
    const reader = textDecoder.readable.getReader();
    let lineBuffer = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          break; // The reader has been cancelled.
        }
        lineBuffer += value;
        const lines = lineBuffer.split('\n');
        lineBuffer = lines.pop() || '';

        for (const line of lines) {
          processSerialData(line.trim());
        }
      }
    } catch (error: any) {
       // Ignore abort errors which are expected on disconnect
       if (error.name !== 'AbortError') {
        console.error("Error reading from serial port:", error);
       }
    } finally {
        reader.releaseLock();
        // The stream is now closed, let's close the port.
        await readableStreamClosed.catch(() => {}); // Suppress errors on closing.
        if (currentPort.readable) {
          await currentPort.close();
        }
        setPort(null);
        setIsConnected(false);
        toast({
          title: "System Disconnected",
          description: "Connection to the Arduino has been closed.",
        });
    }
  }, [toast]);
  
  const processSerialData = (data: string) => {
    if (!data) return;

    if (data === "System Online") {
      toast({
        title: "System Connected",
        description: "Arduino is online and ready to scan.",
      });
      return;
    }
    
    const uid = data;
    setInventory(prevInventory => {
      const existingItemIndex = prevInventory.findIndex(item => item.uid === uid && item.status === 'Checked In');

      if (existingItemIndex !== -1) {
        const updatedInventory = [...prevInventory];
        const item = updatedInventory[existingItemIndex];
        const timeOut = new Date();
        const timeTakenMs = timeOut.getTime() - item.timeIn.getTime();
        const hoursTaken = timeTakenMs / (1000 * 60 * 60);
        const cost = hoursTaken * ITEM_RATES[item.itemType];
        
        updatedInventory[existingItemIndex] = {
          ...item,
          timeOut,
          status: 'Checked Out',
          timeTaken: timeTakenMs,
          cost,
        };
        toast({ title: 'Item Checked Out', description: `UID: ${uid}` });
        return updatedInventory;
      } else {
        const itemType = UID_TO_ITEM_TYPE[uid] || 'Unknown';
        const newItem: InventoryItem = {
          uid,
          itemType,
          timeIn: new Date(),
          timeOut: null,
          timeTaken: null,
          status: 'Checked In',
          cost: null,
        };
        toast({ title: 'Item Checked In', description: `${itemType}: ${uid}` });
        return [newItem, ...prevInventory];
      }
    });
  };

  useEffect(() => {
    if (port && !isConnected) {
      readFromPort(port);
    }
  }, [port, isConnected, readFromPort]);


  const activeItems = useMemo(() => inventory.filter(item => item.status === 'Checked In').length, [inventory]);
  
  const filteredData = useMemo(() => {
    if (!searchTerm) return inventory;
    return inventory.filter(item => 
      item.uid.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.itemType.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [inventory, searchTerm]);

  return (
    <>
    <Toaster />
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="flex items-center justify-between p-4 border-b sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="flex items-center gap-3">
            <Rss className="h-8 w-8 text-primary"/>
            <h1 className="text-2xl font-bold font-headline text-primary">RFID Inventory Tracker</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              {isConnected && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${isConnected ? 'bg-accent' : 'bg-destructive'}`}></span>
            </span>
            <span className="font-semibold">{isConnected ? 'System Online' : 'Offline'}</span>
          </div>
          <Button onClick={handleConnect} variant={isConnected ? 'outline' : 'default'}>
            {isConnected ? <WifiOff /> : <Rss />}
            {isConnected ? 'Disconnect' : 'Connect to Arduino'}
          </Button>
        </div>
      </header>
      <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6">
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Items</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeItems}</div>
              <p className="text-xs text-muted-foreground">Items currently checked in</p>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-4">
          <div className="relative">
             <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by UID or Item Type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 w-full md:w-1/3"
            />
          </div>
          <InventoryTable data={filteredData} />
        </div>
      </main>
    </div>
    </>
  );
}
