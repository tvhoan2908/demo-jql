export interface JQLRequest {
  query: string;
  index?: string;
  size?: number;
}

export interface JQLResponse {
  total: number;
  hits: Issue[];
  query: string;
  esQuery: any;
  executionTime: number;
}

export interface Issue {
  id?: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  assignee: string;
  reporter: string;
  created: string;
  updated?: string;
}