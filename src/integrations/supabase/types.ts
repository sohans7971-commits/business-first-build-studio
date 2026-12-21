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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      issued_certificates: {
        Row: {
          apaar_id: string
          class_name: string
          created_at: string
          dob: string | null
          full_name: string
          gr_no: number
          id: string
          issue_date: string | null
          kind: string
          school_name: string
          student_id: string | null
        }
        ComputedFields: never
        Insert: {
          apaar_id?: string
          class_name?: string
          created_at?: string
          dob?: string | null
          full_name: string
          gr_no: number
          id?: string
          issue_date?: string | null
          kind: string
          school_name?: string
          student_id?: string | null
        }
        Update: {
          apaar_id?: string
          class_name?: string
          created_at?: string
          dob?: string | null
          full_name?: string
          gr_no?: number
          id?: string
          issue_date?: string | null
          kind?: string
          school_name?: string
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "issued_certificates_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      school_settings: {
        Row: {
          address: string
          board: string
          district: string
          email: string
          established_year: string
          id: number
          logo_data: string
          medium: string
          name: string
          phone: string
          recognition_no: string
          taluka: string
          trust_name: string
          udise_no: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          board?: string
          district?: string
          email?: string
          established_year?: string
          id?: number
          logo_data?: string
          medium?: string
          name?: string
          phone?: string
          recognition_no?: string
          taluka?: string
          trust_name?: string
          udise_no?: string
          updated_at?: string
        }
        Update: {
          address?: string
          board?: string
          district?: string
          email?: string
          established_year?: string
          id?: number
          logo_data?: string
          medium?: string
          name?: string
          phone?: string
          recognition_no?: string
          taluka?: string
          trust_name?: string
          udise_no?: string
          updated_at?: string
        }
        Relationships: []
      }
      students: {
        Row: {
          aadhaar_no: string
          admission_date: string | null
          admitted_class: string
          apaar_id: string
          birth_place: string
          caste: string
          created_at: string
          current_class: string
          dob: string | null
          dob_words: string
          full_name: string
          gender: string
          gr_no: number
          id: string
          leaving_class: string
          leaving_date: string | null
          leaving_reason: string
          mother_name: string
          mother_tongue: string
          photo_path: string
          previous_class: string
          previous_school: string
          religion: string
          remarks: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aadhaar_no?: string
          admission_date?: string | null
          admitted_class?: string
          apaar_id?: string
          birth_place?: string
          caste?: string
          created_at?: string
          current_class?: string
          dob?: string | null
          dob_words?: string
          full_name: string
          gender?: string
          gr_no: number
          id?: string
          leaving_class?: string
          leaving_date?: string | null
          leaving_reason?: string
          mother_name?: string
          mother_tongue?: string
          photo_path?: string
          previous_class?: string
          previous_school?: string
          religion?: string
          remarks?: string
          student_id?: string
          updated_at?: string
        }
        Update: {
          aadhaar_no?: string
          admission_date?: string | null
          admitted_class?: string
          apaar_id?: string
          birth_place?: string
          caste?: string
          created_at?: string
          current_class?: string
          dob?: string | null
          dob_words?: string
          full_name?: string
          gender?: string
          gr_no?: number
          id?: string
          leaving_class?: string
          leaving_date?: string | null
          leaving_reason?: string
          mother_name?: string
          mother_tongue?: string
          photo_path?: string
          previous_class?: string
          previous_school?: string
          religion?: string
          remarks?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      verify_certificate: {
        Args: { p_token: string }
        Returns: {
          apaar_id: string
          class_name: string
          dob: string
          full_name: string
          gr_no: number
          issue_date: string
          kind: string
          school_name: string
        }[]
      }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
