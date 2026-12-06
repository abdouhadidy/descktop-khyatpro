export type PlanType = 'monthly' | 'yearly' | 'lifetime'
export type SubscriptionStatus = 'active' | 'expired' | 'trial' | 'pending_approval'
export type OrderStatus = 'pending' | 'processing' | 'ready' | 'delivered'
export type ServiceType = 'traditional' | 'modern' | 'embroidery' | 'alterations' | 'home_decor'
export type GarmentType = 'djellaba_caftan' | 'jabador_qandoura' | 'takchita' | 'modern'
export type WorkflowStage =
  | 'new'
  | 'cutting'
  | 'sewing'
  | 'embroidery'
  | 'fitting'
  | 'alterations'
  | 'ready'
  | 'delivered'
export type FabricSource = 'client' | 'tailor'

export interface TailoringMeasurements {
  [key: string]: string | undefined
}

export type PaymentMethod = 'cash_direct' | 'cash_plus' | 'wafacash' | 'bank_transfer'
export type PaymentStatus = 'pending' | 'approved' | 'rejected'

export interface CustomerRow {
  id: string
  shop_id: string
  name: string
  phone: string | null
  city: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CustomerMeasurementRow {
  id: string
  shop_id: string
  customer_id: string | null
  customer_name: string | null
  customer_phone: string | null
  garment_type: GarmentType | string
  label: string | null
  measurements: Record<string, string>
  notes: string | null
  measured_at: string
  created_at: string
}

export interface OrderPaymentRow {
  id: string
  shop_id: string
  order_id: string
  amount: number
  payment_method: 'cash' | 'bank_transfer' | 'cash_plus' | 'wafacash'
  note: string | null
  paid_at: string
  created_at: string
}

export interface Database {
  public: {
    Tables: {
      shops: {
        Row: {
          id: string
          name: string
          phone: string | null
          address: string | null
          theme_color: string
          created_at: string
          owner_id: string
          logo_url?: string | null
          paper_size?: '58mm' | '80mm'
          footer_text?: string | null
          show_logo?: boolean
          show_phone?: boolean
        }
        Insert: {
          id?: string
          name: string
          phone?: string | null
          address?: string | null
          theme_color?: string
          created_at?: string
          owner_id: string
          logo_url?: string | null
          paper_size?: '58mm' | '80mm'
          footer_text?: string | null
          show_logo?: boolean
          show_phone?: boolean
        }
        Update: Partial<Database['public']['Tables']['shops']['Insert']>
      }
      customers: {
        Row: CustomerRow
        Insert: {
          id?: string
          shop_id: string
          name: string
          phone?: string | null
          city?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['customers']['Insert']>
      }
      customer_measurements: {
        Row: CustomerMeasurementRow
        Insert: {
          id?: string
          shop_id: string
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          garment_type?: string
          label?: string | null
          measurements: Record<string, string>
          notes?: string | null
          measured_at?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['customer_measurements']['Insert']>
      }
      subscriptions: {
        Row: {
          id: string
          shop_id: string
          plan_type: PlanType | null
          status: SubscriptionStatus
          start_date: string | null
          end_date: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          plan_type?: PlanType | null
          status?: SubscriptionStatus
          start_date?: string | null
          end_date?: string | null
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['subscriptions']['Insert']>
      }
      payment_requests: {
        Row: {
          id: string
          shop_id: string
          plan_type: PlanType
          payment_method: PaymentMethod
          receipt_image_url: string | null
          status: PaymentStatus
          created_at: string
          approved_at: string | null
          admin_note: string | null
        }
        Insert: {
          id?: string
          shop_id: string
          plan_type: PlanType
          payment_method: PaymentMethod
          receipt_image_url?: string | null
          status?: PaymentStatus
          created_at?: string
          approved_at?: string | null
          admin_note?: string | null
        }
        Update: Partial<Database['public']['Tables']['payment_requests']['Insert']>
      }
      services: {
        Row: {
          id: string
          shop_id: string
          name: string
          service_type: ServiceType
          price: number
          created_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          name: string
          service_type: ServiceType
          price: number
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['services']['Insert']>
      }
      orders: {
        Row: {
          id: string
          shop_id: string
          order_number?: number
          customer_id?: string | null
          customer_name: string
          customer_phone: string | null
          total_amount: number
          amount_paid: number
          remaining_amount: number
          status: OrderStatus
          workflow_stage?: WorkflowStage
          garment_type?: GarmentType | string | null
          fabric_source?: FabricSource | null
          fabric_meters?: number | null
          fabric_color?: string | null
          model_photos?: string[] | null
          model_notes?: string | null
          fitting_date?: string | null
          delivery_date: string | null
          fabric_cost?: number
          sewing_cost?: number
          embroidery_cost?: number
          accessories_cost?: number
          profit_margin?: number
          measurements?: TailoringMeasurements | null
          notes?: string | null
          created_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          total_amount?: number
          amount_paid?: number
          status?: OrderStatus
          workflow_stage?: WorkflowStage
          garment_type?: string | null
          fabric_source?: FabricSource | null
          fabric_meters?: number | null
          fabric_color?: string | null
          model_photos?: string[] | null
          model_notes?: string | null
          fitting_date?: string | null
          delivery_date?: string | null
          fabric_cost?: number
          sewing_cost?: number
          embroidery_cost?: number
          accessories_cost?: number
          profit_margin?: number
          measurements?: TailoringMeasurements | null
          notes?: string | null
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['orders']['Insert']>
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          service_id: string | null
          service_name: string
          service_type?: string
          quantity: number
          price: number
          workshop_stage?: string
          artisan_name?: string | null
          is_delivered?: boolean
        }
        Insert: {
          id?: string
          order_id: string
          service_id?: string | null
          service_name: string
          service_type?: string
          quantity?: number
          price: number
          workshop_stage?: string
          artisan_name?: string | null
          is_delivered?: boolean
        }
        Update: Partial<Database['public']['Tables']['order_items']['Insert']>
      }
      order_payments: {
        Row: OrderPaymentRow
        Insert: {
          id?: string
          shop_id: string
          order_id: string
          amount: number
          payment_method?: 'cash' | 'bank_transfer' | 'cash_plus' | 'wafacash'
          note?: string | null
          paid_at?: string
        }
        Update: Partial<Database['public']['Tables']['order_payments']['Insert']>
      }
    }
  }
}