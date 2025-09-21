"use client";

import { useState, useMemo, ReactNode } from 'react';
import type { InventoryItem } from '@/lib/types';
import { formatDate, formatDuration } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from '@/components/ui/badge';
import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';

type SortKey = keyof InventoryItem | 'timeTaken';

interface InventoryTableProps {
  data: InventoryItem[];
}

export function InventoryTable({ data }: InventoryTableProps) {
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'ascending' | 'descending' } | null>({ key: 'timeIn', direction: 'descending' });

  const sortedData = useMemo(() => {
    let sortableItems = [...data];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const { key, direction } = sortConfig;
        const order = direction === 'ascending' ? 1 : -1;

        let valA: any, valB: any;

        if (key === 'timeTaken') {
            valA = a.timeOut ? a.timeOut.getTime() - a.timeIn.getTime() : null;
            valB = b.timeOut ? b.timeOut.getTime() - b.timeIn.getTime() : null;
        } else {
            valA = a[key as keyof InventoryItem];
            valB = b[key as keyof InventoryItem];
        }

        if (valA === null) return 1 * order;
        if (valB === null) return -1 * order;

        if (valA < valB) return -1 * order;
        if (valA > valB) return 1 * order;
        
        return 0;
      });
    }
    return sortableItems;
  }, [data, sortConfig]);

  const requestSort = (key: SortKey) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const SortableHeader = ({ headerKey, children }: { headerKey: SortKey; children: ReactNode }) => (
    <TableHead>
        <Button variant="ghost" onClick={() => requestSort(headerKey)} className="px-2 py-1 h-auto">
            {children}
            {sortConfig?.key === headerKey ? (
                sortConfig.direction === 'ascending' ? (
                    <ArrowUp className="ml-2 h-4 w-4" />
                ) : (
                    <ArrowDown className="ml-2 h-4 w-4" />
                )
            ) : (
                <ArrowUpDown className="ml-2 h-4 w-4 opacity-30" />
            )}
        </Button>
    </TableHead>
  );

  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm animate-fade-in">
      <Table>
        <TableHeader>
          <TableRow>
            <SortableHeader headerKey="uid">UID</SortableHeader>
            <SortableHeader headerKey="status">Status</SortableHeader>
            <SortableHeader headerKey="timeIn">Time In</SortableHeader>
            <SortableHeader headerKey="timeOut">Time Out</SortableHeader>
            <SortableHeader headerKey="timeTaken">Time Taken</SortableHeader>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedData.length > 0 ? (
            sortedData.map((item) => (
              <TableRow key={item.uid + item.timeIn.toISOString()}>
                <TableCell className="font-medium font-code">{item.uid}</TableCell>
                <TableCell>
                  <Badge variant={item.status === 'Checked In' ? 'default' : 'secondary'} className="bg-primary/80">
                    {item.status}
                  </Badge>
                </TableCell>
                <TableCell>{formatDate(item.timeIn)}</TableCell>
                <TableCell>{formatDate(item.timeOut)}</TableCell>
                <TableCell>{formatDuration(item.timeTaken)}</TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={5} className="h-24 text-center">
                No inventory logs found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
