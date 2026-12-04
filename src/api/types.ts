export type Kind = 'income' | 'expense';
export type Currency = 'ARS' | 'USD';
export type PaymentMethod = 'cash' | 'debit_card' | 'credit_card' | 'transfer' | 'other';
export type CreditCard = 'visa' | 'amex' | 'mercado_pago' | 'other';

export type OffsetData = {
  target_type: 'movement' | 'event' | 'category';
  target_id: number;
  amount: string;
};

export type Movement = {
  id: number;
  kind: Kind;
  date: string;
  description: string;
  amount: string;
  currency: Currency;
  category_id: number | null;
  category: string | null;
  subcategory: string | null;
  event_id: number | null;
  payment_method: PaymentMethod | null;
  credit_card: CreditCard | null;
  beneficiary: string | null;
  notes: string | null;
  shared: boolean;
  offset_data: OffsetData | null;
  reimbursed_amount: string;
};

export type MovementInput = Partial<
  Omit<Movement, 'id' | 'category' | 'subcategory' | 'amount' | 'offset_data' | 'reimbursed_amount'>
> & {
  amount?: number;
};

export type ReimbursementInput = {
  amount: number;
  date?: string;
  description?: string;
  beneficiary?: string | null;
  payment_method?: PaymentMethod | null;
  credit_card?: CreditCard | null;
};

export type Category = {
  id: number;
  name: string;
  kind: Kind;
  parent_id: number | null;
};

export type User = { id: number; name: string; email: string };

export type Session = {
  access_token: string;
  access_token_expires_at: string;
  refresh_token: string;
  refresh_token_expires_at: string;
  user: User;
};
