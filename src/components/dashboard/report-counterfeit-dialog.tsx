'use client';

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, CheckCircle } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

const DISTRICTS = [
  'Lira', 'Mbale', 'Mbarara', 'Gulu', 'Jinja', 'Wakiso',
  'Bukomansimbi', 'Kampala', 'Arua', 'Soroti', 'Tororo',
  'Iganga', 'Masaka', 'Fort Portal', 'Kotido',
];

const FAILURE_OPTIONS = [
  { value: 'no_germination', label: 'No Germination' },
  { value: 'crop_failure', label: 'Crop Failure' },
  { value: 'livestock_illness', label: 'Livestock Illness' },
  { value: 'ineffective_pesticide', label: 'Ineffective Pesticide' },
  { value: 'other', label: 'Other' },
];

function ReportForm({
  prefillProduct, prefillBatch,
}: { prefillProduct?: string; prefillBatch?: string }) {
  const [productName, setProductName] = useState(prefillProduct ?? '');
  const [batchCode, setBatchCode] = useState(prefillBatch ?? '');
  const [dealerName, setDealerName] = useState('');
  const [district, setDistrict] = useState('');
  const [failureType, setFailureType] = useState('');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const canSubmit = productName && batchCode && dealerName && district && failureType && description;

  const handleReset = () => {
    setProductName('');
    setBatchCode('');
    setDealerName('');
    setDistrict('');
    setFailureType('');
    setDescription('');
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col items-center justify-center py-8 text-center space-y-4"
      >
        <div className="rounded-full bg-emerald-100 dark:bg-emerald-900/40 p-4">
          <CheckCircle className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <p className="font-semibold text-lg">Report Submitted Successfully</p>
          <p className="text-sm text-muted-foreground mt-1">
            Our team will review it within 48 hours.
          </p>
        </div>
        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
          Under Review
        </Badge>
        <Button onClick={handleReset} variant="outline" className="mt-2">
          Submit Another
        </Button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="rpt-product">Product Name</Label>
        <Input id="rpt-product" value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. NASECO Hybrid Maize" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="rpt-batch">Batch Code</Label>
        <Input id="rpt-batch" value={batchCode} onChange={(e) => setBatchCode(e.target.value)} placeholder="e.g. NSE-MAIZE-2024-A1" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="rpt-dealer">Dealer Name</Label>
        <Input id="rpt-dealer" value={dealerName} onChange={(e) => setDealerName(e.target.value)} placeholder="e.g. Lira Farm & Vet Store" />
      </div>
      <div className="space-y-1.5">
        <Label>District</Label>
        <Select value={district} onValueChange={setDistrict}>
          <SelectTrigger><SelectValue placeholder="Select district" /></SelectTrigger>
          <SelectContent className="max-h-48 overflow-y-auto">
            {DISTRICTS.map((d) => (<SelectItem key={d} value={d}>{d}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Failure Type</Label>
        <Select value={failureType} onValueChange={setFailureType}>
          <SelectTrigger><SelectValue placeholder="Select failure type" /></SelectTrigger>
          <SelectContent>
            {FAILURE_OPTIONS.map((f) => (<SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="rpt-desc">Description</Label>
        <Textarea id="rpt-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue in detail..." />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={!canSubmit} className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white">
          <ShieldAlert className="h-4 w-4 mr-2" />
          Submit Report
        </Button>
      </DialogFooter>
    </form>
  );
}

interface ReportCounterfeitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefillProduct?: string;
  prefillBatch?: string;
}

export function ReportCounterfeitDialog({
  open, onOpenChange, prefillProduct, prefillBatch,
}: ReportCounterfeitDialogProps) {
  const [formKey, setFormKey] = useState(0);

  const handleOpenChange = useCallback((v: boolean) => {
    if (v) setFormKey((k) => k + 1);
    onOpenChange(v);
  }, [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-500" />
            Report Counterfeit Product
          </DialogTitle>
          <DialogDescription>
            Submit a report about a suspected counterfeit agricultural input
          </DialogDescription>
        </DialogHeader>
        {open && <ReportForm key={formKey} prefillProduct={prefillProduct} prefillBatch={prefillBatch} />}
      </DialogContent>
    </Dialog>
  );
}
