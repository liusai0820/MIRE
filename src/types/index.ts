export type ProjectStatus =
  | "draft"
  | "step_1"
  | "step_2"
  | "step_3"
  | "step_4"
  | "step_5"
  | "step_6"
  | "step_7"
  | "completed";

export type Project = {
  id: string;
  user_id: string;
  title: string;
  industry?: string | null;
  status: ProjectStatus;
  current_step: number;
  theme_id?: string | null;
  created_at: string;
  updated_at: string;
};

export type ProjectStep = {
  id: string;
  project_id: string;
  step_number: number;
  step_name: string;
  ai_conversation: unknown;
  output_data: unknown;
  completed_at?: string | null;
};

export type ProjectPage = {
  id: string;
  project_id: string;
  page_number: number;
  title: string;
  layout_type: string;
  chart_type: string;
  content_requirements: unknown;
  dependencies: string[];
  search_queries: string[];
  data_sources: string[];
  generated_content: unknown;
  status: "pending" | "generating" | "completed";
};

export type ReportShare = {
  id: string;
  project_id: string;
  slug: string;
  access: "public" | "internal" | "password";
  password_hash?: string | null;
  created_at: string;
};
