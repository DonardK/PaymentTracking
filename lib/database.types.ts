export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string;
          name: string;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          created_at?: string | null;
        };
        Relationships: [];
      };
      contracts: {
        Row: {
          id: string;
          project_id: string;
          client_name: string;
          contract_number: string | null;
          total_price: string | null;
          notes: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          project_id: string;
          client_name: string;
          contract_number?: string | null;
          total_price?: string | number | null;
          notes?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          project_id?: string;
          client_name?: string;
          contract_number?: string | null;
          total_price?: string | number | null;
          notes?: string | null;
          created_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "contracts_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          id: string;
          contract_id: string;
          amount: string;
          payment_method: string;
          payment_date: string | null;
          notes: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          contract_id: string;
          amount: string | number;
          payment_method: string;
          payment_date?: string | null;
          notes?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          contract_id?: string;
          amount?: string | number;
          payment_method?: string;
          payment_date?: string | null;
          notes?: string | null;
          created_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
        ];
      };
      installments: {
        Row: {
          id: string;
          contract_id: string;
          amount_expected: string;
          trigger_event: string | null;
          due_date: string | null;
          status: string;
          notes: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          contract_id: string;
          amount_expected: string | number;
          trigger_event?: string | null;
          due_date?: string | null;
          status?: string;
          notes?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          contract_id?: string;
          amount_expected?: string | number;
          trigger_event?: string | null;
          due_date?: string | null;
          status?: string;
          notes?: string | null;
          created_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "installments_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
