// GENERATED from supabase/schema.sql - do not edit by hand.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name_en: string | null;
          name_fr: string | null;
          position: number;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name_en?: string | null;
          name_fr?: string | null;
          position?: number;
          slug: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name_en?: string | null;
          name_fr?: string | null;
          position?: number;
          slug?: string;
        };
        Relationships: [];
      };
      delivery_zones: {
        Row: {
          created_at: string;
          eta_en: string | null;
          eta_fr: string | null;
          fee: number;
          id: string;
          is_active: boolean;
          name_en: string | null;
          name_fr: string | null;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          eta_en?: string | null;
          eta_fr?: string | null;
          fee: number;
          id?: string;
          is_active?: boolean;
          name_en?: string | null;
          name_fr?: string | null;
          position?: number;
        };
        Update: {
          created_at?: string;
          eta_en?: string | null;
          eta_fr?: string | null;
          fee?: number;
          id?: string;
          is_active?: boolean;
          name_en?: string | null;
          name_fr?: string | null;
          position?: number;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          line_total: number | null;
          order_id: string;
          product_id: string | null;
          product_name_en: string | null;
          product_name_fr: string | null;
          quantity: number;
          size_label_en: string | null;
          color: string | null;
          size_label_fr: string | null;
          unit_price: number;
          variant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          line_total?: never;
          order_id: string;
          product_id?: string | null;
          product_name_en?: string | null;
          product_name_fr?: string | null;
          quantity: number;
          size_label_en?: string | null;
          color?: string | null;
          size_label_fr?: string | null;
          unit_price: number;
          variant_id?: string | null;
        };
        Update: {
          id?: string;
          line_total?: never;
          order_id?: string;
          product_id?: string | null;
          product_name_en?: string | null;
          product_name_fr?: string | null;
          quantity?: number;
          size_label_en?: string | null;
          color?: string | null;
          size_label_fr?: string | null;
          unit_price?: number;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          access_token: string;
          cancel_reason: string | null;
          cancelled_at: string | null;
          created_at: string;
          customer_email: string | null;
          customer_name: string;
          customer_phone: string;
          delivered_at: string | null;
          delivery_address: string;
          delivery_fee: number;
          delivery_zone_id: string | null;
          delivery_zone_name: string | null;
          expires_at: string;
          id: string;
          locale: string;
          note: string | null;
          order_number: number;
          paid_at: string | null;
          payment_claimed_at: string | null;
          returns_policy_accepted_at: string;
          shipped_at: string | null;
          status: string;
          subtotal: number;
          total: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          access_token?: string;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          customer_email?: string | null;
          customer_name: string;
          customer_phone: string;
          delivered_at?: string | null;
          delivery_address: string;
          delivery_fee: number;
          delivery_zone_id?: string | null;
          delivery_zone_name?: string | null;
          expires_at: string;
          id?: string;
          locale?: string;
          note?: string | null;
          order_number?: never;
          paid_at?: string | null;
          payment_claimed_at?: string | null;
          returns_policy_accepted_at: string;
          shipped_at?: string | null;
          status?: string;
          subtotal: number;
          total: number;
          updated_at?: string;
        };
        Update: {
          access_token?: string;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          customer_email?: string | null;
          customer_name?: string;
          customer_phone?: string;
          delivered_at?: string | null;
          delivery_address?: string;
          delivery_fee?: number;
          delivery_zone_id?: string | null;
          delivery_zone_name?: string | null;
          expires_at?: string;
          id?: string;
          locale?: string;
          note?: string | null;
          order_number?: never;
          paid_at?: string | null;
          payment_claimed_at?: string | null;
          returns_policy_accepted_at?: string;
          shipped_at?: string | null;
          status?: string;
          subtotal?: number;
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_delivery_zone_id_fkey";
            columns: ["delivery_zone_id"];
            isOneToOne: false;
            referencedRelation: "delivery_zones";
            referencedColumns: ["id"];
          },
        ];
      };
      product_images: {
        Row: {
          created_at: string;
          height: number | null;
          id: string;
          position: number;
          product_id: string;
          storage_path: string;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          height?: number | null;
          id?: string;
          position?: number;
          product_id: string;
          storage_path: string;
          width?: number | null;
        };
        Update: {
          created_at?: string;
          height?: number | null;
          id?: string;
          position?: number;
          product_id?: string;
          storage_path?: string;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          size_option_id: string;
          stock: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          product_id: string;
          size_option_id: string;
          stock?: number;
        };
        Update: {
          id?: string;
          product_id?: string;
          size_option_id?: string;
          stock?: number;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_variants_size_option_id_fkey";
            columns: ["size_option_id"];
            isOneToOne: false;
            referencedRelation: "size_options";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          audience: string | null;
          colors: string[];
          badge: string | null;
          care_en: string | null;
          care_fr: string | null;
          category_id: string | null;
          created_at: string;
          description_en: string | null;
          description_fr: string | null;
          fabric_en: string | null;
          fabric_fr: string | null;
          id: string;
          is_active: boolean;
          name_en: string | null;
          name_fr: string | null;
          price: number | null;
          size_group_id: string | null;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          audience?: string | null;
          colors?: string[];
          badge?: string | null;
          care_en?: string | null;
          care_fr?: string | null;
          category_id?: string | null;
          created_at?: string;
          description_en?: string | null;
          description_fr?: string | null;
          fabric_en?: string | null;
          fabric_fr?: string | null;
          id?: string;
          is_active?: boolean;
          name_en?: string | null;
          name_fr?: string | null;
          price?: number | null;
          size_group_id?: string | null;
          slug: string;
          updated_at?: string;
        };
        Update: {
          audience?: string | null;
          colors?: string[];
          badge?: string | null;
          care_en?: string | null;
          care_fr?: string | null;
          category_id?: string | null;
          created_at?: string;
          description_en?: string | null;
          description_fr?: string | null;
          fabric_en?: string | null;
          fabric_fr?: string | null;
          id?: string;
          is_active?: boolean;
          name_en?: string | null;
          name_fr?: string | null;
          price?: number | null;
          size_group_id?: string | null;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_size_group_id_fkey";
            columns: ["size_group_id"];
            isOneToOne: false;
            referencedRelation: "size_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      size_groups: {
        Row: {
          created_at: string;
          id: string;
          name_en: string | null;
          name_fr: string | null;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name_en?: string | null;
          name_fr?: string | null;
          position?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          name_en?: string | null;
          name_fr?: string | null;
          position?: number;
        };
        Relationships: [];
      };
      size_options: {
        Row: {
          chest_cm: number | null;
          created_at: string;
          height_max_cm: number | null;
          height_min_cm: number | null;
          id: string;
          label_en: string | null;
          label_fr: string | null;
          position: number;
          size_group_id: string;
          waist_cm: number | null;
        };
        ComputedFields: never;
        Insert: {
          chest_cm?: number | null;
          created_at?: string;
          height_max_cm?: number | null;
          height_min_cm?: number | null;
          id?: string;
          label_en?: string | null;
          label_fr?: string | null;
          position?: number;
          size_group_id: string;
          waist_cm?: number | null;
        };
        Update: {
          chest_cm?: number | null;
          created_at?: string;
          height_max_cm?: number | null;
          height_min_cm?: number | null;
          id?: string;
          label_en?: string | null;
          label_fr?: string | null;
          position?: number;
          size_group_id?: string;
          waist_cm?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "size_options_size_group_id_fkey";
            columns: ["size_group_id"];
            isOneToOne: false;
            referencedRelation: "size_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      store_settings: {
        Row: {
          address: string | null;
          city: string | null;
          contact_phones: string[];
          free_delivery_threshold: number | null;
          id: boolean;
          mtn_momo_number: string | null;
          mtn_payee_name: string | null;
          orange_money_number: string | null;
          orange_payee_name: string | null;
          order_expiry_minutes: number;
          shop_email: string | null;
          shop_name: string;
          updated_at: string;
          whatsapp_number: string | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          city?: string | null;
          contact_phones?: string[];
          free_delivery_threshold?: number | null;
          id?: boolean;
          mtn_momo_number?: string | null;
          mtn_payee_name?: string | null;
          orange_money_number?: string | null;
          orange_payee_name?: string | null;
          order_expiry_minutes?: number;
          shop_email?: string | null;
          shop_name?: string;
          updated_at?: string;
          whatsapp_number?: string | null;
        };
        Update: {
          address?: string | null;
          city?: string | null;
          contact_phones?: string[];
          free_delivery_threshold?: number | null;
          id?: boolean;
          mtn_momo_number?: string | null;
          mtn_payee_name?: string | null;
          orange_money_number?: string | null;
          orange_payee_name?: string | null;
          order_expiry_minutes?: number;
          shop_email?: string | null;
          shop_name?: string;
          updated_at?: string;
          whatsapp_number?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_order: {
        Args: {
          p_customer_email: string;
          p_customer_name: string;
          p_customer_phone: string;
          p_delivery_address: string;
          p_delivery_zone_id: string;
          p_items: Json;
          p_locale: string;
          p_note: string;
          p_returns_policy_accepted: boolean;
        };
        Returns: Json;
      };
      expire_unpaid_orders: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      save_product: { Args: { p: Json }; Returns: Json };
      set_positions: {
        Args: { p_ids: string[]; p_table: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
