// ============================================================
// RoomSync TypeScript Types
// ============================================================

export type UserRole = 'admin' | 'member';
export type ExpenseType = 'equal' | 'consumption' | 'custom';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type JoinRequestStatus = 'pending' | 'accepted' | 'rejected';
export type MemberStatus = 'active' | 'removed';
export type SettlementStatus = 'pending' | 'completed';
export type NotificationType =
  | 'join_request_received'
  | 'join_request_accepted'
  | 'join_request_rejected'
  | 'expense_added'
  | 'task_assigned'
  | 'task_completed'
  | 'payment_pending'
  | 'payment_received'
  | 'settlement_completed'
  | 'member_removed';

// ============================================================
// DATABASE ROW TYPES
// ============================================================

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  created_at: string;
  updated_at: string;
}

export interface Room {
  id: string;
  name: string;
  description: string | null;
  room_code: string;
  max_members: number;
  admin_id: string;
  created_at: string;
  updated_at: string;
}

export interface RoomMember {
  id: string;
  room_id: string;
  user_id: string;
  status: MemberStatus;
  joined_at: string;
}

export interface JoinRequest {
  id: string;
  room_id: string;
  user_id: string;
  status: JoinRequestStatus;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  room_id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  expense_type: ExpenseType;
  paid_by: string;
  notes: string | null;
  settled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ExpenseMember {
  id: string;
  expense_id: string;
  member_id: string;
  share_amount: number;
}

export interface ConsumptionItem {
  id: string;
  expense_id: string;
  total_quantity: number;
  total_cost: number;
}

export interface ConsumptionRecord {
  id: string;
  consumption_item_id: string;
  member_id: string;
  quantity_consumed: number;
}

export interface ExpensePaymentStatus {
  id: string;
  expense_id: string;
  member_id: string;
  share_amount: number;
  is_paid: boolean;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExpensePaymentStatusWithUser extends ExpensePaymentStatus {
  user: User;
}

export interface Task {
  id: string;
  room_id: string;
  title: string;
  status: TaskStatus;
  due_date: string | null;
  notes: string | null;
  created_by: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskMember {
  id: string;
  task_id: string;
  member_id: string;
}

export interface Settlement {
  id: string;
  room_id: string;
  payer_id: string;
  receiver_id: string;
  amount: number;
  status: SettlementStatus;
  created_at: string;
  settled_at: string | null;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

// ============================================================
// ENRICHED / JOINED TYPES
// ============================================================

export interface RoomWithAdmin extends Room {
  admin: User;
}

export interface RoomWithMembers extends Room {
  admin: User;
  members: (RoomMember & { user: User })[];
  member_count: number;
}

export interface ExpenseWithDetails extends Expense {
  paid_by_user: User;
  expense_members: (ExpenseMember & { user: User })[];
  consumption_item?: ConsumptionItem & {
    consumption_records: (ConsumptionRecord & { user: User })[];
  };
}

export interface TaskWithMembers extends Task {
  task_members: (TaskMember & { user: User })[];
  created_by_user?: User;
}

export interface JoinRequestWithUser extends JoinRequest {
  user: User;
  room: Room;
}

export interface SettlementWithUsers extends Settlement {
  payer: User;
  receiver: User;
}

export interface NotificationWithMetadata extends Notification {
  metadata: {
    room_id?: string;
    room_name?: string;
    expense_id?: string;
    task_id?: string;
    request_id?: string;
    requester_name?: string;
    [key: string]: unknown;
  };
}

// ============================================================
// FORM TYPES
// ============================================================

export interface CreateRoomForm {
  name: string;
  description?: string;
  max_members: number;
}

export interface CreateExpenseForm {
  title: string;
  category: ExpenseCategory;
  amount: number;
  expense_type: ExpenseType;
  paid_by: string;
  notes?: string;
  // For equal split: all members
  member_ids?: string[];
  // For custom split: selected members
  selected_members?: string[];
  // For consumption split
  total_quantity?: number;
  consumption?: Record<string, number>; // member_id -> quantity
}

export interface CreateTaskForm {
  title: string;
  assigned_member_ids: string[];
  due_date?: string;
  notes?: string;
}

// ============================================================
// BALANCE TYPES
// ============================================================

export interface MemberBalance {
  user_id: string;
  user: User;
  total_paid: number;
  total_share: number;
  net_balance: number; // positive = should receive, negative = should pay
}

export interface SettlementSuggestion {
  payer_id: string;
  payer: User;
  receiver_id: string;
  receiver: User;
  amount: number;
}

// ============================================================
// CATEGORY TYPE
// ============================================================

export type ExpenseCategory =
  | 'eggs'
  | 'chicken'
  | 'vegetables'
  | 'milk'
  | 'fruits'
  | 'rice'
  | 'groceries'
  | 'electricity'
  | 'rent'
  | 'wifi'
  | 'gas'
  | 'other';

export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string; emoji: string }[] = [
  { value: 'eggs', label: 'Eggs', emoji: '🥚' },
  { value: 'chicken', label: 'Chicken', emoji: '🍗' },
  { value: 'vegetables', label: 'Vegetables', emoji: '🥦' },
  { value: 'milk', label: 'Milk', emoji: '🥛' },
  { value: 'fruits', label: 'Fruits', emoji: '🍎' },
  { value: 'rice', label: 'Rice', emoji: '🍚' },
  { value: 'groceries', label: 'Groceries', emoji: '🛒' },
  { value: 'electricity', label: 'Electricity', emoji: '⚡' },
  { value: 'rent', label: 'Rent', emoji: '🏠' },
  { value: 'wifi', label: 'WiFi', emoji: '📶' },
  { value: 'gas', label: 'Gas', emoji: '🔥' },
  { value: 'other', label: 'Other', emoji: '📦' },
];

export const TASK_TYPES = [
  { value: 'Cooking', emoji: '🍳' },
  { value: 'Cleaning', emoji: '🧹' },
  { value: 'Vegetable Shopping', emoji: '🛒' },
  { value: 'Dish Washing', emoji: '🍽️' },
  { value: 'Custom Task', emoji: '✏️' },
];

// ============================================================
// API RESPONSE TYPES
// ============================================================

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface RoomDashboardData {
  room: RoomWithMembers;
  your_balance: number;
  this_month_expenses: number;
  pending_settlements: number;
  recent_expenses: ExpenseWithDetails[];
  recent_tasks: TaskWithMembers[];
  is_admin: boolean;
}
