export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      form_fields: {
        Row: {
          created_at: string
          description: string | null
          field_type: string
          file_upload_settings: Json | null
          form_id: string
          id: string
          is_required: boolean | null
          label: string
          options: Json | null
          page_number: number | null
          position: number
          validation: Json | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          field_type: string
          file_upload_settings?: Json | null
          form_id: string
          id?: string
          is_required?: boolean | null
          label: string
          options?: Json | null
          page_number?: number | null
          position: number
          validation?: Json | null
        }
        Update: {
          created_at?: string
          description?: string | null
          field_type?: string
          file_upload_settings?: Json | null
          form_id?: string
          id?: string
          is_required?: boolean | null
          label?: string
          options?: Json | null
          page_number?: number | null
          position?: number
          validation?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "form_fields_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["id"]
          },
        ]
      }
      form_responses: {
  Row: {
    id: string;
    form_id: string;
    respondent_email: string | null;
    submitted_at: string | null;
    score: number | null;
    total_questions: number | null;
  };
  Insert: {
    id?: string;
    form_id: string;
    respondent_email?: string | null;
    submitted_at?: string | null;
    score?: number | null;
    total_questions?: number | null;
  };
  Update: {
    id?: string;
    form_id?: string;
    respondent_email?: string | null;
    submitted_at?: string | null;
    score?: number | null;
    total_questions?: number | null;
  };
  Relationships: [
    {
      foreignKeyName: "form_responses_form_id_fkey";
      columns: ["form_id"];
      isOneToOne: false;
      referencedRelation: "forms";
      referencedColumns: ["id"];
    },
  ];
};

      forms: {
        Row: {
          allow_multiple_submissions: boolean | null
          allowed_email_domains: string[] | null
          confirmation_message: string | null
          created_at: string
          description: string | null
          header_image: string | null
          id: string
          is_accepting_responses: boolean | null
          is_published: boolean | null
          last_submission_at: string | null
          submission_count: number | null
          theme_color: string | null
          title: string
          updated_at: string
          user_id: string
          is_quiz: boolean | null // ✅ added this line
        }
        Insert: {
          allow_multiple_submissions?: boolean | null
          allowed_email_domains?: string[] | null
          confirmation_message?: string | null
          created_at?: string
          description?: string | null
          header_image?: string | null
          id?: string
          is_accepting_responses?: boolean | null
          is_published?: boolean | null
          last_submission_at?: string | null
          submission_count?: number | null
          theme_color?: string | null
          title?: string
          updated_at?: string
          user_id: string
          is_quiz?: boolean | null // ✅ added this line
        }
        Update: {
          allow_multiple_submissions?: boolean | null
          allowed_email_domains?: string[] | null
          confirmation_message?: string | null
          created_at?: string
          description?: string | null
          header_image?: string | null
          id?: string
          is_accepting_responses?: boolean | null
          is_published?: boolean | null
          last_submission_at?: string | null
          submission_count?: number | null
          theme_color?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          is_quiz?: boolean | null // ✅ added this line
        }
        Relationships: [
          {
            foreignKeyName: "forms_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          date_of_birth: string | null
          email: string
          full_name: string | null
          id: string
          phone_number: string | null
          updated_at: string
          has_seen_onboarding: boolean | null

        }
        Insert: {
          created_at?: string
          date_of_birth?: string | null
          email: string
          full_name?: string | null
          id: string
          phone_number?: string | null
          updated_at?: string
          has_seen_onboarding: boolean | null

        }
        Update: {
          created_at?: string
          date_of_birth?: string | null
          email?: string
          full_name?: string | null
          id?: string
          phone_number?: string | null
          updated_at?: string
          has_seen_onboarding: boolean | null

        }
        Relationships: []
      }
      response_answers: {
        Row: {
          answer_file: string | null
          answer_text: string | null
          created_at: string
          field_id: string
          id: string
          response_id: string
        }
        Insert: {
          answer_file?: string | null
          answer_text?: string | null
          created_at?: string
          field_id: string
          id?: string
          response_id: string
        }
        Update: {
          answer_file?: string | null
          answer_text?: string | null
          created_at?: string
          field_id?: string
          id?: string
          response_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "response_answers_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "form_fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "response_answers_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "form_responses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
