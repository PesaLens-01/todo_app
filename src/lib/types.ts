export interface User {
  id: string;
  email: string;
}

export interface TodoList {
  id: string;
  name: string;
  open_count: number;
  created_at: string;
}

export interface TodoItem {
  id: string;
  list_id: string;
  text: string;
  done: boolean;
  due_date: string | null;
  created_at: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}
