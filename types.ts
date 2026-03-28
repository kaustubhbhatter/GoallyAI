export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export type Status = 'Pending' | 'In Progress' | 'Done';

export interface Initiative {
  id: string;
  title: string;
  dueDate: string;
  priority: number; // 1 (Low) to 5 (High)
  status: Status;
}

export interface KeyResult {
  id: string;
  title: string;
  weight: number; // e.g. 50 for 50%
  initiatives: Initiative[];
}

export interface Goal {
  id: string;
  title: string;
  keyResults: KeyResult[];
}
